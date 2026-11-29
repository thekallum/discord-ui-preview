/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import * as vscode from 'vscode';
import * as path from 'path';
import { parseDocument } from './parser';
import { PreviewPanel, WebviewActionMessage } from './previewPanel';
import { DiscordCodeLensProvider } from './codeLensProvider';
import { FilePreviewItem } from './types';

const SUPPORTED_LANGUAGES = new Set([
  'typescript',
  'typescriptreact',
  'javascript',
  'javascriptreact',
  'json',
  'jsonc',
  'python',
  'go',
  'csharp',
  'java',
]);

interface TrackedFile {
  uri: vscode.Uri;
  pinned: boolean;
}

export function activate(context: vscode.ExtensionContext): void {
  let debounceTimer: NodeJS.Timeout | undefined;
  const trackedFiles = new Map<string, TrackedFile>();
  let activeUri: string | null = null;
  let focusedBlockId: string | null = null;

  const isSupportedDoc = (doc: vscode.TextDocument): boolean => {
    return (
      SUPPORTED_LANGUAGES.has(doc.languageId) &&
      (doc.uri.scheme === 'file' || doc.uri.scheme === 'untitled')
    );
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
    if (!PreviewPanel.currentPanel) {
      return;
    }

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

        const preview = parseDocument(doc.getText(), doc.languageId);
        items.push({
          uri: key,
          fileName: path.basename(doc.fileName),
          relativePath: vscode.workspace.asRelativePath(doc.uri, false),
          pinned: entry.pinned,
          preview,
        });
      } catch {
        trackedFiles.delete(key);
      }
    }

    if (activeUri && !trackedFiles.has(activeUri)) {
      activeUri = items[0]?.uri ?? null;
      focusedBlockId = null;
    }

    if (focusedBlockId && activeUri) {
      const activeItem = items.find((i) => i.uri === activeUri);
      const exists = activeItem?.preview.messages.some((m) => m.id === focusedBlockId);
      if (!exists) {
        focusedBlockId = null;
      }
    }

    PreviewPanel.currentPanel.updateWorkspace({
      activeUri,
      focusedBlockId,
      files: items,
    });
  };

  const revealLineInEditor = async (uriString: string, lineNumber: number) => {
    const entry = trackedFiles.get(uriString);
    const targetUri = entry?.uri ?? vscode.Uri.parse(uriString);

    try {
      const doc = await vscode.workspace.openTextDocument(targetUri);
      const editor = await vscode.window.showTextDocument(doc, {
        viewColumn: vscode.ViewColumn.One,
        preserveFocus: false,
      });

      const zeroLine = Math.max(0, Math.min(lineNumber - 1, doc.lineCount - 1));
      const lineText = doc.lineAt(zeroLine);
      const range = new vscode.Range(zeroLine, lineText.firstNonWhitespaceCharacterIndex, zeroLine, lineText.text.length);

      editor.selection = new vscode.Selection(range.start, range.end);
      editor.revealRange(range, vscode.TextEditorRevealType.InCenter);
    } catch {
      // Ignora se o arquivo não estiver mais acessível
    }
  };

  const handleWebviewMessage = async (msg: WebviewActionMessage) => {
    if (msg.type === 'selectFile') {
      activeUri = msg.uri;
      focusedBlockId = null;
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
      await revealLineInEditor(msg.uri, msg.line);
      return;
    }

    if (msg.type === 'focusBlock') {
      if (msg.uri) {
        activeUri = msg.uri;
      }
      focusedBlockId = msg.blockId;
      await syncPanel();
      return;
    }

    if (msg.type === 'removeFile') {
      trackedFiles.delete(msg.uri);
      if (activeUri === msg.uri) {
        activeUri = trackedFiles.keys().next().value ?? null;
        focusedBlockId = null;
      }
      await syncPanel();
      return;
    }

    if (msg.type === 'addFiles') {
      const uris = await vscode.workspace.findFiles(
        '**/*.{ts,tsx,js,jsx,json,jsonc,py,go,cs,java}',
        '{**/node_modules/**,**/out/**,**/dist/**,**/.git/**,**/venv/**,**/.venv/**,**/bin/**,**/obj/**}',
        100
      );

      const candidates = uris
        .filter((u) => !trackedFiles.has(u.toString()))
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

      if (!picked?.length) {
        return;
      }

      for (const item of picked) {
        trackedFiles.set(item.uri.toString(), { uri: item.uri, pinned: true });
      }
      activeUri = picked[0].uri.toString();
      focusedBlockId = null;
      await syncPanel();
    }
  };

  // CodeLens: botão "Preview individual" diretamente acima de cada Embed/Component no código
  const codeLensProvider = new DiscordCodeLensProvider();
  const codeLensSelector: vscode.DocumentSelector = [...SUPPORTED_LANGUAGES].map((language) => ({
    language,
  }));
  const codeLensReg = vscode.languages.registerCodeLensProvider(codeLensSelector, codeLensProvider);

  // Abrir lista completa do arquivo
  const openCommand = vscode.commands.registerCommand('discordPreview.open', async () => {
    focusedBlockId = null;
    PreviewPanel.createOrShow(handleWebviewMessage);
    seedOpenDocuments();
    await syncPanel();
  });

  // Abrir preview focado em um único embed/componente (chamado pelo CodeLens)
  const openItemCommand = vscode.commands.registerCommand(
    'discordPreview.openItem',
    async (uri?: vscode.Uri, blockId?: string) => {
      const targetUri = uri ?? vscode.window.activeTextEditor?.document.uri;
      if (!targetUri) return;

      const key = targetUri.toString();
      if (!trackedFiles.has(key)) {
        trackedFiles.set(key, { uri: targetUri, pinned: false });
      }

      activeUri = key;
      focusedBlockId = blockId ?? null;

      PreviewPanel.createOrShow(handleWebviewMessage);
      await syncPanel();
    }
  );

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
    if (activeUri !== key) {
      activeUri = key;
      focusedBlockId = null;
    }
    void syncPanel();
  });

  context.subscriptions.push(
    codeLensProvider,
    codeLensReg,
    openCommand,
    openItemCommand,
    onChangeDoc,
    onChangeEditor
  );
}

export function deactivate(): void {}