// src/codeLensProvider.ts
import * as vscode from 'vscode';
import { parseDocument } from './parser';
import { resolveLocale } from './i18n';

export class DiscordPreviewCodeLensProvider implements vscode.CodeLensProvider {
  private readonly _onDidChangeCodeLenses = new vscode.EventEmitter<void>();
  public readonly onDidChangeCodeLenses = this._onDidChangeCodeLenses.event;

  public refresh(): void {
    this._onDidChangeCodeLenses.fire();
  }

  public provideCodeLenses(document: vscode.TextDocument): vscode.CodeLens[] {
    const enabled = vscode.workspace
      .getConfiguration('discordPreview')
      .get<boolean>('enableCodeLens', true);

    if (!enabled) {
      return [];
    }

    const locale = resolveLocale(vscode.env.language);
    const title = locale === 'en' ? '$(open-preview) Open Preview' : '$(open-preview) Abrir Preview';
    const tooltipPrefix = locale === 'en' ? 'Open Individual Preview' : 'Abrir Preview Individual';

    const parsed = parseDocument(document.getText(), document.languageId);
    const lenses: vscode.CodeLens[] = [];

    for (const msg of parsed.messages) {
      const zeroLine = Math.max(0, Math.min(msg.line - 1, document.lineCount - 1));
      const range = new vscode.Range(zeroLine, 0, zeroLine, 0);

      lenses.push(
        new vscode.CodeLens(range, {
          title,
          tooltip: `${tooltipPrefix} • ${msg.label}`,
          command: 'discordPreview.openItem',
          arguments: [document.uri, msg.id],
        })
      );
    }

    return lenses;
  }
}