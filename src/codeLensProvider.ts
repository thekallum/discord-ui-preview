// src/codeLensProvider.ts
import * as vscode from 'vscode';
import { parseDocument } from './parser';

export class DiscordPreviewCodeLensProvider implements vscode.CodeLensProvider {
  private readonly _onDidChangeCodeLenses = new vscode.EventEmitter<void>();
  public readonly onDidChangeCodeLenses = this._onDidChangeCodeLenses.event;

  public refresh(): void {
    this._onDidChangeCodeLenses.fire();
  }

  public provideCodeLenses(document: vscode.TextDocument): vscode.CodeLens[] {
    const parsed = parseDocument(document.getText(), document.languageId);
    const lenses: vscode.CodeLens[] = [];

    for (const msg of parsed.messages) {
      const zeroLine = Math.max(0, Math.min(msg.line - 1, document.lineCount - 1));
      const range = new vscode.Range(zeroLine, 0, zeroLine, 0);

      lenses.push(
        new vscode.CodeLens(range, {
          title: `$(open-preview) Preview individual • ${msg.label}`,
          tooltip: 'Clique aqui para abrir a pré-visualização do item',
          command: 'discordPreview.openItem',
          arguments: [document.uri, msg.id],
        })
      );
    }

    return lenses;
  }
}