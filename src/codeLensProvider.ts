import * as vscode from 'vscode';
import { parseDocument } from './parser';

export class DiscordCodeLensProvider implements vscode.CodeLensProvider {
  private readonly emitter = new vscode.EventEmitter<void>();
  public readonly onDidChangeCodeLenses = this.emitter.event;

  public refresh(): void {
    this.emitter.fire();
  }

  public provideCodeLenses(document: vscode.TextDocument): vscode.CodeLens[] {
    const parsed = parseDocument(document.getText(), document.languageId);
    if (!parsed.messages.length) {
      return [];
    }

    const lenses: vscode.CodeLens[] = [];
    const seenLines = new Set<number>();

    for (const block of parsed.messages) {
      const zeroLine = Math.max(0, Math.min(block.line - 1, document.lineCount - 1));
      if (seenLines.has(zeroLine)) {
        continue;
      }
      seenLines.add(zeroLine);

      const range = new vscode.Range(zeroLine, 0, zeroLine, 0);
      const shortLabel = block.label.length > 34 ? `${block.label.slice(0, 33)}…` : block.label;

      lenses.push(
        new vscode.CodeLens(range, {
          title: `$(open-preview) Preview individual • ${shortLabel}`,
          tooltip: `Abrir apenas "${block.label}" (linha ${block.line}) no Discord UI Preview`,
          command: 'discordPreview.openItem',
          arguments: [document.uri, block.id],
        })
      );
    }

    return lenses;
  }

  public dispose(): void {
    this.emitter.dispose();
  }
}