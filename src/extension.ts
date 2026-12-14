// src/extension.ts
import * as vscode from 'vscode';
import * as path from 'path';
import { parseDocument } from './parser';
import { applyVariablesToPreview } from './parsers/shared';
import { PreviewPanel, WebviewActionMessage } from './previewPanel';
import { DiscordPreviewCodeLensProvider } from './codeLensProvider';
import { buildContextSnippet, fillVariablesWithVsCodeLm } from './aiVariableFiller';
import { resolveLocale, UI_DICTIONARIES } from './i18n';
import {
  DiscordMessageBlock,
  FilePreviewItem,
  PreviewSettings,
  PreviewThemeSetting,
  VariableMap,
} from './types';

const SUPPORTED_LANGUAGES = new Set([
  'typescript',
  'typescriptreact',
  'javascript',
  'javascriptreact',
  'json',
  'jsonc',
  'yaml',
  'python',
  'go',
  'csharp',
  'java',
  'rust',
  'lua',
  'php',
  'kotlin',
  'cpp',
]);

const VARIABLES_STATE_KEY = 'discordPreview.variables';
const PRESET_FILENAME = '.discord-preview.json';

interface TrackedFile {
  uri: vscode.Uri;
  pinned: boolean;
}

function readPreviewSettings(): PreviewSettings {
  const cfg = vscode.workspace.getConfiguration('discordPreview');
  const rawTheme = cfg.get<string>('defaultTheme', 'auto');
  const defaultTheme: PreviewThemeSetting =
    rawTheme === 'dark' || rawTheme === 'light' ? rawTheme : 'auto';

  return {
    botName: cfg.get<string>('botName', 'Discord UI Bot').trim() || 'Discord UI Bot',
    botAvatarUrl: cfg.get<string>('botAvatarUrl', '').trim(),
    enableCodeLens: cfg.get<boolean>('enableCodeLens', true),
    defaultTheme,
  };
}

export function activate(context: vscode.ExtensionContext): void {
  let debounceTimer: NodeJS.Timeout | undefined;
  const trackedFiles = new Map<string, TrackedFile>();
  let activeUri: string | null = null;
  let focusedMessageId: string | null = null;
  let variables: VariableMap = context.workspaceState.get<VariableMap>(VARIABLES_STATE_KEY, {});
  let isAiFilling = false;

  const codeLensProvider = new DiscordPreviewCodeLensProvider();
  const languageSelector: vscode.DocumentSelector = Array.from(SUPPORTED_LANGUAGES).map((language) => ({
    language,
  }));

  const isSupportedDoc = (doc: vscode.TextDocument): boolean => {
    return (
      SUPPORTED_LANGUAGES.has(doc.languageId) &&
      (doc.uri.scheme === 'file' || doc.uri.scheme === 'untitled')
    );
  };

  const getPresetUri = (): vscode.Uri | undefined => {
    const folder = vscode.workspace.workspaceFolders?.[0];
    return folder ? vscode.Uri.joinPath(folder.uri, PRESET_FILENAME) : undefined;
  };

  const presetFileExists = async (): Promise<boolean> => {
    const presetUri = getPresetUri();
    if (!presetUri) return false;
    try {
      await vscode.workspace.fs.stat(presetUri);
      return true;
    } catch {
      return false;
    }
  };

  const loadPresetFromDisk = async (silent = false): Promise<boolean> => {
    const presetUri = getPresetUri();
    if (!presetUri) return false;
    try {
      const rawBytes = await vscode.workspace.fs.readFile(presetUri);
      const parsed = JSON.parse(Buffer.from(rawBytes).toString('utf8'));
      const source = parsed && typeof parsed.variables === 'object' ? parsed.variables : parsed;
      if (source && typeof source === 'object' && !Array.isArray(source)) {
        const cleaned: VariableMap = {};
        for (const [k, v] of Object.entries(source)) {
          if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
            cleaned[k] = String(v);
          }
        }
        variables = cleaned;
        await context.workspaceState.update(VARIABLES_STATE_KEY, variables);
        if (!silent) {
          vscode.window.showInformationMessage(`Variáveis carregadas de ${PRESET_FILENAME}.`);
        }
        return true;
      }
    } catch {
      if (!silent) {
        vscode.window.showErrorMessage(`Não foi possível ler ${PRESET_FILENAME}. Verifique se o JSON é válido.`);
      }
    }
    return false;
  };

  const savePresetToDisk = async (): Promise<void> => {
    const presetUri = getPresetUri();
    if (!presetUri) {
      vscode.window.showWarningMessage('Abra uma pasta/workspace no VS Code para salvar o arquivo .discord-preview.json.');
      return;
    }
    const content = JSON.stringify({ variables }, null, 2) + '\n';
    await vscode.workspace.fs.writeFile(presetUri, Buffer.from(content, 'utf8'));
    vscode.window.showInformationMessage(`Preset salvo em ${PRESET_FILENAME}.`);
  };

  const collectVisibleBlocksForAi = async (viewMode: 'single' | 'all'): Promise<DiscordMessageBlock[]> => {
    const entries =
      viewMode === 'all'
        ? [...trackedFiles.entries()]
        : activeUri && trackedFiles.has(activeUri)
          ? [[activeUri, trackedFiles.get(activeUri)!] as const]
          : [...trackedFiles.entries()].slice(0, 1);

    const blocks: DiscordMessageBlock[] = [];

    for (const [key, entry] of entries) {
      try {
        const doc =
          vscode.workspace.textDocuments.find((d) => d.uri.toString() === key) ??
          (await vscode.workspace.openTextDocument(entry.uri));

        if (!isSupportedDoc(doc)) continue;

        const rawPreview = parseDocument(doc.getText(), doc.languageId);
        if (viewMode === 'single' && focusedMessageId) {
          const focused = rawPreview.messages.find((m) => m.id === focusedMessageId);
          if (focused) {
            blocks.push(focused);
            continue;
          }
        }
        blocks.push(...rawPreview.messages);
      } catch {
        // Ignora arquivos inacessíveis ao montar contexto
      }
    }

    return blocks;
  };

  const seedOpenDocuments = () => {
    const activeDoc = vscode.window.activeTextEditor?.document;

    if (activeDoc && isSupportedDoc(activeDoc)) {
      const key = activeDoc.uri.toString();
      if (!trackedFiles.has(key)) {
        trackedFiles.set(key, { uri: activeDoc.uri, pinned: false });
      }
      activeUri = key;
    }

    for (const doc of vscode.workspace.textDocuments) {
      if (!isSupportedDoc(doc)) continue;
      const key = doc.uri.toString();
      if (trackedFiles.has(key)) continue;

      const parsed = parseDocument(doc.getText(), doc.languageId);
      if (parsed.messages.length > 0) {
        trackedFiles.set(key, { uri: doc.uri, pinned: false });
      }
    }
  };

  const syncPanel = async () => {
    if (!PreviewPanel.currentPanel) return;

    const items: FilePreviewItem[] = [];

    for (const [key, entry] of [...trackedFiles.entries()]) {
      try {
        const doc =
          vscode.workspace.textDocuments.find((d) => d.uri.toString() === key) ??
          (await vscode.workspace.openTextDocument(entry.uri));

        if (!isSupportedDoc(doc)) {
          trackedFiles.delete(key);
          continue;
        }

        const rawPreview = parseDocument(doc.getText(), doc.languageId);
        const simulatedPreview = applyVariablesToPreview(rawPreview, variables);

        items.push({
          uri: key,
          fileName: path.basename(doc.fileName),
          relativePath: vscode.workspace.asRelativePath(doc.uri, false),
          pinned: entry.pinned,
          preview: simulatedPreview,
        });
      } catch {
        trackedFiles.delete(key);
      }
    }

    if (activeUri && !trackedFiles.has(activeUri)) {
      activeUri = items[0]?.uri ?? null;
      focusedMessageId = null;
    }

    const hasPresetFile = await presetFileExists();

    PreviewPanel.currentPanel.updateWorkspace({
      activeUri,
      focusedMessageId,
      variables,
      hasPresetFile,
      files: items,
      settings: readPreviewSettings(),
      locale: resolveLocale(vscode.env.language),
    });
  };

  const handleWebviewMessage = async (msg: WebviewActionMessage) => {
    if (msg.type === 'selectFile') {
      activeUri = msg.uri;
      focusedMessageId = null;
      await syncPanel();
      return;
    }

    if (msg.type === 'focusMessage') {
      focusedMessageId = msg.messageId;
      await syncPanel();
      return;
    }

    if (msg.type === 'openFile') {
      const entry = trackedFiles.get(msg.uri);
      if (entry) {
        const doc = await vscode.workspace.openTextDocument(entry.uri);
        await vscode.window.showTextDocument(doc, vscode.ViewColumn.One);
      }
      return;
    }

    if (msg.type === 'revealLine') {
      const entry = trackedFiles.get(msg.uri);
      if (entry) {
        const doc = await vscode.workspace.openTextDocument(entry.uri);
        const editor = await vscode.window.showTextDocument(doc, vscode.ViewColumn.One);
        const targetLine = Math.max(0, Math.min(msg.line - 1, doc.lineCount - 1));
        const pos = new vscode.Position(targetLine, 0);
        editor.selection = new vscode.Selection(pos, pos);
        editor.revealRange(new vscode.Range(pos, pos), vscode.TextEditorRevealType.InCenter);
      }
      return;
    }

    if (msg.type === 'removeFile') {
      trackedFiles.delete(msg.uri);
      if (activeUri === msg.uri) {
        activeUri = trackedFiles.keys().next().value ?? null;
        focusedMessageId = null;
      }
      await syncPanel();
      return;
    }

    if (msg.type === 'updateVariables') {
      variables = msg.variables ?? {};
      await context.workspaceState.update(VARIABLES_STATE_KEY, variables);
      await syncPanel();
      return;
    }

    if (msg.type === 'copyJson') {
      await vscode.env.clipboard.writeText(msg.json);
      const loc = resolveLocale(vscode.env.language);
      vscode.window.setStatusBarMessage(`$(check) ${UI_DICTIONARIES[loc].copiedJson}`, 3000);
      return;
    }

    if (msg.type === 'aiFillVariables') {
      if (isAiFilling) return;
      const keys = Array.isArray(msg.keys) ? msg.keys.filter(Boolean) : [];
      if (!keys.length) {
        PreviewPanel.currentPanel?.notifyAiFillState(false);
        return;
      }

      isAiFilling = true;
      PreviewPanel.currentPanel?.notifyAiFillState(true);

      try {
        const blocks = await collectVisibleBlocksForAi(msg.viewMode);
        const contextSnippet = buildContextSnippet(blocks);

        const result = await vscode.window.withProgress(
          {
            location: vscode.ProgressLocation.Notification,
            title: 'Discord UI Preview: gerando valores com IA...',
            cancellable: true,
          },
          async (_progress, token) => fillVariablesWithVsCodeLm(keys, contextSnippet, token)
        );

        if (result.status === 'ok') {
          variables = { ...variables, ...result.variables };
          await context.workspaceState.update(VARIABLES_STATE_KEY, variables);
          await syncPanel();
          vscode.window.setStatusBarMessage(
            `$(sparkle) ${Object.keys(result.variables).length} variável(is) preenchida(s) via ${result.modelName}`,
            4000
          );
        } else if (result.status === 'no_model') {
          vscode.window.showWarningMessage(
            'Nenhum modelo de IA disponível no VS Code (ex.: GitHub Copilot). Use "Preencher exemplos" para o preenchimento local.'
          );
        } else if (result.status === 'error') {
          vscode.window.showErrorMessage(result.message);
        }
      } finally {
        isAiFilling = false;
        PreviewPanel.currentPanel?.notifyAiFillState(false);
      }
      return;
    }

    if (msg.type === 'savePreset') {
      await savePresetToDisk();
      await syncPanel();
      return;
    }

    if (msg.type === 'loadPreset') {
      if (await loadPresetFromDisk(false)) {
        await syncPanel();
      }
      return;
    }

    if (msg.type === 'addFiles') {
      const uris = await vscode.workspace.findFiles(
        '**/*.{ts,tsx,js,jsx,json,jsonc,yml,yaml,py,go,cs,java,rs,lua,php,kt,kts,cpp,cc,cxx,hpp}',
        '{**/node_modules/**,**/out/**,**/dist/**,**/.git/**,**/venv/**,**/.venv/**,**/bin/**,**/obj/**,**/target/**,**/vendor/**}',
        100
      );

      const candidates = uris
        .filter((u) => !trackedFiles.has(u.toString()) && path.basename(u.fsPath) !== PRESET_FILENAME)
        .map((u) => ({
          label: path.basename(u.fsPath),
          description: vscode.workspace.asRelativePath(u, false),
          uri: u,
        }));

      if (!candidates.length) {
        vscode.window.showInformationMessage('Todos os arquivos suportados do workspace já estão no preview.');
        return;
      }

      const picked = await vscode.window.showQuickPick(candidates, {
        canPickMany: true,
        placeHolder: 'Selecione um ou mais arquivos para adicionar ao Discord UI Preview',
      });

      if (!picked?.length) return;

      for (const item of picked) {
        trackedFiles.set(item.uri.toString(), { uri: item.uri, pinned: true });
      }
      activeUri = picked[0].uri.toString();
      focusedMessageId = null;
      await syncPanel();
    }
  };

  if (Object.keys(variables).length === 0) {
    void loadPresetFromDisk(true);
  }

  const openCommand = vscode.commands.registerCommand('discordPreview.open', async () => {
    PreviewPanel.createOrShow(handleWebviewMessage);
    focusedMessageId = null;
    seedOpenDocuments();
    await syncPanel();
  });

  const openItemCommand = vscode.commands.registerCommand(
    'discordPreview.openItem',
    async (uriOrStr: vscode.Uri | string, messageId: string) => {
      const uri = typeof uriOrStr === 'string' ? vscode.Uri.parse(uriOrStr) : uriOrStr;
      PreviewPanel.createOrShow(handleWebviewMessage);
      const key = uri.toString();
      if (!trackedFiles.has(key)) {
        trackedFiles.set(key, { uri, pinned: false });
      }
      activeUri = key;
      focusedMessageId = messageId;
      await syncPanel();
    }
  );

  const codeLensReg = vscode.languages.registerCodeLensProvider(languageSelector, codeLensProvider);

  const onChangeDoc = vscode.workspace.onDidChangeTextDocument((event) => {
    if (isSupportedDoc(event.document)) {
      codeLensProvider.refresh();
    }
    if (!PreviewPanel.currentPanel) return;
    const key = event.document.uri.toString();
    if (!trackedFiles.has(key)) return;

    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      void syncPanel();
    }, 180);
  });

  const onChangeEditor = vscode.window.onDidChangeActiveTextEditor((editor) => {
    if (!PreviewPanel.currentPanel || !editor) return;
    if (!isSupportedDoc(editor.document)) return;

    const key = editor.document.uri.toString();
    if (!trackedFiles.has(key)) {
      trackedFiles.set(key, { uri: editor.document.uri, pinned: false });
    }
    activeUri = key;
    focusedMessageId = null;
    void syncPanel();
  });

  const onChangeConfig = vscode.workspace.onDidChangeConfiguration((event) => {
    if (!event.affectsConfiguration('discordPreview')) return;
    codeLensProvider.refresh();
    void syncPanel();
  });

  const onChangeTheme = vscode.window.onDidChangeActiveColorTheme(() => {
    if (readPreviewSettings().defaultTheme === 'auto') {
      void syncPanel();
    }
  });

  context.subscriptions.push(
    openCommand,
    openItemCommand,
    codeLensReg,
    onChangeDoc,
    onChangeEditor,
    onChangeConfig,
    onChangeTheme
  );
}

export function deactivate(): void {}