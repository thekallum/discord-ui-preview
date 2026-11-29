/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import * as vscode from 'vscode';
import * as crypto from 'crypto';
import { PreviewWorkspacePayload } from './types';

export type WebviewActionMessage =
  | { type: 'selectFile'; uri: string }
  | { type: 'openFile'; uri: string }
  | { type: 'removeFile'; uri: string }
  | { type: 'addFiles' }
  | { type: 'focusBlock'; uri: string; blockId: string | null }
  | { type: 'revealLine'; uri: string; line: number };

export class PreviewPanel {
  public static currentPanel: PreviewPanel | undefined;
  private readonly panel: vscode.WebviewPanel;
  private disposables: vscode.Disposable[] = [];
  private messageHandler?: (msg: WebviewActionMessage) => void;

  private constructor(panel: vscode.WebviewPanel) {
    this.panel = panel;
    this.panel.webview.html = this.getHtml();

    this.panel.webview.onDidReceiveMessage(
      (msg: WebviewActionMessage) => {
        this.messageHandler?.(msg);
      },
      null,
      this.disposables
    );

    this.panel.onDidDispose(() => this.dispose(), null, this.disposables);
  }

  public static createOrShow(onMessage?: (msg: WebviewActionMessage) => void): PreviewPanel {
    const column = vscode.ViewColumn.Beside;

    if (PreviewPanel.currentPanel) {
      if (onMessage) {
        PreviewPanel.currentPanel.messageHandler = onMessage;
      }
      PreviewPanel.currentPanel.panel.reveal(column, true);
      return PreviewPanel.currentPanel;
    }

    const panel = vscode.window.createWebviewPanel(
      'discordUiPreview',
      'Discord UI Preview',
      { viewColumn: column, preserveFocus: true },
      { enableScripts: true, retainContextWhenHidden: true }
    );

    PreviewPanel.currentPanel = new PreviewPanel(panel);
    PreviewPanel.currentPanel.messageHandler = onMessage;
    return PreviewPanel.currentPanel;
  }

  public updateWorkspace(payload: PreviewWorkspacePayload): void {
    this.panel.webview.postMessage({
      type: 'updateWorkspace',
      payload,
    });
  }

  public dispose(): void {
    PreviewPanel.currentPanel = undefined;
    this.panel.dispose();
    while (this.disposables.length) {
      this.disposables.pop()?.dispose();
    }
  }

  private getHtml(): string {
    const nonce = crypto.randomBytes(16).toString('base64');

    return `<!DOCTYPE html>
<html lang="pt-BR" data-theme="dark">
<head>
  <meta charset="UTF-8" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src https: data:; style-src 'unsafe-inline'; script-src 'nonce-${nonce}';" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Discord UI Preview</title>
  <style>
    :root {
      --bg-chat: #2c2d32;
      --bg-header: #2c2d32;
      --bg-tabs: #26272c;
      --bg-card: #33353b;
      --bg-block-bar: #26272c;
      --bg-input: #36383f;
      --bg-code: #232428;
      --bg-msg-hover: rgba(4, 4, 5, 0.08);
      --bg-mention-row: rgba(240, 178, 50, 0.1);
      --bg-mention-row-hover: rgba(240, 178, 50, 0.07);
      --border-header: #393b42;
      --border-card: #41434b;
      --border-code: #3f4147;
      --border-input: #43454e;
      --text-normal: #dbdee1;
      --text-strong: #f2f3f5;
      --text-muted: #949ba4;
      --text-bot: #43b581;
      --text-link: #00a8fc;
      --mention-bg: rgba(88, 101, 242, 0.3);
      --mention-text: #c9cdfb;
      --accent-default: #5865f2;
      --btn-primary: #5865f2;
      --btn-primary-hover: #4752c4;
      --btn-secondary: #3d3f47;
      --btn-secondary-hover: #494c55;
      --btn-secondary-border: #4f525c;
      --btn-success: #00863a;
      --btn-success-hover: #007231;
      --btn-danger: #da373c;
      --btn-danger-hover: #bc2c31;
    }

    html[data-theme="light"] {
      --bg-chat: #ffffff;
      --bg-header: #ffffff;
      --bg-tabs: #f2f3f5;
      --bg-card: #f2f3f5;
      --bg-block-bar: #f2f3f5;
      --bg-input: #ebedef;
      --bg-code: #e3e5e8;
      --bg-msg-hover: rgba(6, 6, 7, 0.03);
      --bg-mention-row: rgba(240, 178, 50, 0.12);
      --bg-mention-row-hover: rgba(240, 178, 50, 0.08);
      --border-header: #e3e5e8;
      --border-card: #d8dade;
      --border-code: #d2d5d9;
      --border-input: #d8dade;
      --text-normal: #313338;
      --text-strong: #060607;
      --text-muted: #5c5e66;
      --text-bot: #1a824a;
      --text-link: #006ce7;
      --mention-bg: rgba(88, 101, 242, 0.16);
      --mention-text: #4752c4;
      --btn-secondary: #6d6f78;
      --btn-secondary-hover: #5c5e66;
      --btn-secondary-border: transparent;
    }

    * { box-sizing: border-box; }

    html, body {
      height: 100%;
      margin: 0;
      padding: 0;
    }

    body {
      display: flex;
      flex-direction: column;
      font-family: "gg sans", "Noto Sans", "Segoe UI", system-ui, -apple-system, sans-serif;
      background: var(--bg-chat);
      color: var(--text-normal);
      font-size: 15px;
      line-height: 1.375;
      -webkit-font-smoothing: antialiased;
    }

    /* Channel Top Bar */
    .channel-bar {
      height: 48px;
      flex-shrink: 0;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 14px;
      background: var(--bg-header);
      border-bottom: 1px solid var(--border-header);
      user-select: none;
    }

    .channel-left {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
    }

    .channel-hash { color: var(--text-muted); flex-shrink: 0; }

    .channel-name {
      font-size: 15px;
      font-weight: 600;
      color: var(--text-strong);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .channel-actions {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-shrink: 0;
    }

    .icon-btn {
      width: 30px;
      height: 30px;
      padding: 0;
      border-radius: 6px;
      border: 1px solid transparent;
      background: transparent;
      color: var(--text-muted);
      font-size: 15px;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: background-color 0.12s ease, color 0.12s ease, border-color 0.12s ease;
    }

    .icon-btn:hover { background: rgba(128, 132, 142, 0.16); color: var(--text-strong); }
    .icon-btn.active { background: rgba(240, 178, 50, 0.18); border-color: rgba(240, 178, 50, 0.4); color: #f0b232; }

    /* Multi-file Channel Tabs */
    .file-tabs {
      flex-shrink: 0;
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 7px 14px;
      background: var(--bg-tabs);
      border-bottom: 1px solid var(--border-header);
      overflow-x: auto;
      user-select: none;
    }

    .file-tabs::-webkit-scrollbar { height: 4px; }
    .file-tabs::-webkit-scrollbar-thumb { background: var(--border-card); border-radius: 2px; }

    .file-tab {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      height: 26px;
      padding: 0 9px;
      border-radius: 6px;
      border: 1px solid transparent;
      background: transparent;
      color: var(--text-muted);
      font-size: 12.5px;
      font-weight: 500;
      cursor: pointer;
      white-space: nowrap;
      flex-shrink: 0;
    }

    .file-tab:hover { background: rgba(128, 132, 142, 0.14); color: var(--text-normal); }
    .file-tab.active { background: var(--bg-card); border-color: var(--border-card); color: var(--text-strong); }

    .tab-count {
      font-size: 10.5px;
      font-weight: 600;
      padding: 0 5px;
      border-radius: 10px;
      background: rgba(88, 101, 242, 0.24);
      color: var(--mention-text);
    }

    .tab-close {
      margin-left: 2px;
      width: 16px;
      height: 16px;
      border-radius: 4px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 13px;
      line-height: 1;
      opacity: 0.65;
    }

    .tab-close:hover { background: rgba(218, 55, 60, 0.25); color: #ff7b7f; opacity: 1; }

    .add-file-btn {
      width: 26px;
      height: 26px;
      padding: 0;
      border-radius: 6px;
      border: 1px dashed var(--border-card);
      background: transparent;
      color: var(--text-muted);
      font-size: 16px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      flex-shrink: 0;
    }

    .add-file-btn:hover { color: var(--text-strong); border-color: var(--text-muted); background: rgba(128, 132, 142, 0.12); }

    /* Focus Banner & Search Subbar */
    .subbar {
      flex-shrink: 0;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 8px 14px;
      background: var(--bg-tabs);
      border-bottom: 1px solid var(--border-header);
      font-size: 12.5px;
    }

    .subbar.hidden { display: none; }

    .subbar.focus-mode {
      background: rgba(88, 101, 242, 0.14);
      border-bottom-color: rgba(88, 101, 242, 0.35);
    }

    .subbar-left {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
      flex: 1;
    }

    .focus-pill {
      padding: 2px 7px;
      border-radius: 4px;
      background: #5865f2;
      color: #fff;
      font-size: 10.5px;
      font-weight: 700;
      letter-spacing: 0.02em;
      text-transform: uppercase;
      flex-shrink: 0;
    }

    .focus-title {
      color: var(--text-strong);
      font-weight: 600;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .filter-input {
      flex: 1;
      min-width: 140px;
      height: 28px;
      padding: 0 10px;
      border-radius: 6px;
      border: 1px solid var(--border-input);
      background: var(--bg-input);
      color: var(--text-strong);
      font-family: inherit;
      font-size: 12.5px;
      outline: none;
    }

    .filter-input:focus { border-color: #5865f2; }
    .filter-input::placeholder { color: var(--text-muted); }

    .filter-count {
      color: var(--text-muted);
      font-size: 12px;
      white-space: nowrap;
      flex-shrink: 0;
    }

    .mini-btn {
      height: 26px;
      padding: 0 9px;
      border-radius: 5px;
      border: 1px solid var(--border-card);
      background: var(--bg-card);
      color: var(--text-normal);
      font-family: inherit;
      font-size: 12px;
      font-weight: 500;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      cursor: pointer;
      white-space: nowrap;
      flex-shrink: 0;
    }

    .mini-btn:hover { background: var(--btn-secondary-hover); color: #fff; border-color: var(--text-muted); }
    .mini-btn.primary { background: #5865f2; border-color: transparent; color: #fff; }
    .mini-btn.primary:hover { background: #4752c4; }

    /* Validation Notices */
    .issues { display: flex; flex-direction: column; gap: 6px; padding: 0 16px; }
    .issues:not(:empty) { padding-top: 10px; }

    .issue { padding: 8px 12px; border-radius: 6px; font-size: 12.5px; font-weight: 500; }
    .issue.error { background: rgba(218, 55, 60, 0.15); border: 1px solid rgba(218, 55, 60, 0.35); border-left: 3px solid #da373c; }
    .issue.warning { background: rgba(240, 178, 50, 0.14); border: 1px solid rgba(240, 178, 50, 0.3); border-left: 3px solid #f0b232; }

    /* Chat Scroll Area */
    .chat-scroll { flex: 1; overflow-y: auto; padding: 14px 0 24px; }

    /* Separated Block Container */
    .preview-block {
      margin: 0 14px 16px;
      border: 1px solid var(--border-header);
      border-radius: 10px;
      background: var(--bg-chat);
      overflow: hidden;
    }

    .preview-block.isolated {
      border-color: rgba(88, 101, 242, 0.45);
    }

    .block-meta {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 7px 12px;
      background: var(--bg-block-bar);
      border-bottom: 1px solid var(--border-header);
      font-size: 12px;
      user-select: none;
    }

    .block-meta-left {
      display: flex;
      align-items: center;
      gap: 7px;
      min-width: 0;
    }

    .block-index {
      padding: 1px 6px;
      border-radius: 4px;
      background: rgba(88, 101, 242, 0.2);
      color: var(--mention-text);
      font-weight: 700;
      font-size: 11px;
      flex-shrink: 0;
    }

    .block-label {
      color: var(--text-strong);
      font-weight: 600;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .block-meta-actions {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-shrink: 0;
    }

    .loc-chip {
      height: 22px;
      padding: 0 7px;
      border-radius: 4px;
      border: 1px solid var(--border-card);
      background: var(--bg-code);
      color: var(--text-link);
      font-family: Consolas, "Cascadia Code", monospace;
      font-size: 11.5px;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      cursor: pointer;
    }

    .loc-chip:hover { border-color: var(--text-link); text-decoration: underline; }

    .focus-chip {
      height: 22px;
      padding: 0 8px;
      border-radius: 4px;
      border: 1px solid var(--border-card);
      background: transparent;
      color: var(--text-muted);
      font-family: inherit;
      font-size: 11.5px;
      font-weight: 600;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      cursor: pointer;
    }

    .focus-chip:hover { background: #5865f2; border-color: #5865f2; color: #fff; }

    /* File Divider (All-Files Mode) */
    .file-divider {
      display: flex;
      align-items: center;
      gap: 10px;
      margin: 14px 16px 10px;
      color: var(--text-muted);
      font-size: 11.5px;
      font-weight: 600;
      user-select: none;
    }

    .file-divider::before,
    .file-divider::after { content: ''; flex: 1; height: 1px; background: var(--border-header); }

    .file-divider-link {
      cursor: pointer;
      padding: 2px 8px;
      border-radius: 10px;
      background: var(--bg-tabs);
      border: 1px solid var(--border-header);
    }

    .file-divider-link:hover { color: var(--text-strong); border-color: var(--text-muted); }

    /* Message Row */
    .message {
      position: relative;
      padding: 12px 18px 14px 68px;
      min-height: 54px;
      transition: background-color 0.08s ease;
    }

    .message:hover { background: var(--bg-msg-hover); }
    .message.mentioned { background: var(--bg-mention-row); }
    .message.mentioned:hover { background: var(--bg-mention-row-hover); }

    .message.mentioned::before {
      content: '';
      position: absolute;
      left: 0;
      top: 0;
      bottom: 0;
      width: 2px;
      background: #f0b232;
    }

    .avatar {
      position: absolute;
      left: 14px;
      top: 12px;
      width: 40px;
      height: 40px;
      border-radius: 50%;
      background: radial-gradient(circle at 30% 30%, #4e5d94, #1e2129);
      border: 1px solid rgba(255, 255, 255, 0.08);
      display: flex;
      align-items: center;
      justify-content: center;
      color: #6ce5ff;
      user-select: none;
    }

    .msg-header { display: flex; align-items: center; gap: 6px; line-height: 1.375; margin-bottom: 4px; }
    .username { font-size: 15px; font-weight: 500; color: var(--text-bot); cursor: pointer; }
    .username:hover { text-decoration: underline; }

    .app-badge {
      display: inline-flex;
      align-items: center;
      gap: 2px;
      height: 15px;
      padding: 0 4.5px;
      border-radius: 4px;
      background: #5865f2;
      color: #ffffff;
      font-size: 10px;
      font-weight: 600;
      letter-spacing: 0.02em;
      text-transform: uppercase;
    }

    .timestamp { font-size: 12px; font-weight: 400; color: var(--text-muted); margin-left: 2px; }
    .msg-content { margin-bottom: 6px; font-size: 15px; line-height: 1.4; color: var(--text-normal); word-break: break-word; }
    .msg-stack { display: flex; flex-direction: column; gap: 6px; align-items: flex-start; }

    /* Embed */
    .embed {
      width: fit-content;
      min-width: 260px;
      max-width: 520px;
      background: var(--bg-card);
      border: 1px solid var(--border-card);
      border-left: 4px solid var(--accent-default);
      border-radius: 6px;
      padding: 12px 16px 14px 14px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .embed-body-row { display: flex; gap: 16px; align-items: flex-start; }
    .embed-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px; }
    .embed-thumb { width: 76px; height: 76px; border-radius: 6px; object-fit: cover; flex-shrink: 0; }
    .embed-author { display: flex; align-items: center; gap: 8px; font-size: 13.5px; font-weight: 600; color: var(--text-strong); }
    .embed-author img { width: 20px; height: 20px; border-radius: 50%; object-fit: cover; }
    .embed-title { font-size: 16px; font-weight: 700; color: var(--text-strong); line-height: 1.3; }
    .embed-title a { color: var(--text-link); text-decoration: none; }
    .embed-title a:hover { text-decoration: underline; }
    .embed-desc { font-size: 14px; line-height: 1.42; color: var(--text-normal); word-break: break-word; }

    .embed-fields { display: grid; grid-template-columns: repeat(12, 1fr); gap: 10px 12px; margin-top: 2px; }
    .field { grid-column: span 12; }
    .field.inline { grid-column: span 4; }
    .field-name { font-size: 13.5px; font-weight: 700; color: var(--text-strong); margin-bottom: 2px; }
    .field-value { font-size: 13.5px; line-height: 1.4; }
    .embed-img { max-width: 100%; max-height: 300px; border-radius: 6px; margin-top: 4px; object-fit: contain; }
    .embed-footer { display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--text-muted); margin-top: 2px; }
    .embed-footer img { width: 18px; height: 18px; border-radius: 50%; object-fit: cover; }

    /* File Attachments */
    .attachment-list { display: flex; flex-wrap: wrap; gap: 8px; }
    .attachment-card { display: inline-flex; align-items: center; gap: 10px; min-width: 240px; max-width: 420px; padding: 10px 14px; border-radius: 8px; background: var(--bg-card); border: 1px solid var(--border-card); }
    .attachment-icon { color: #5865f2; flex-shrink: 0; }
    .attachment-info { display: flex; flex-direction: column; min-width: 0; }
    .attachment-name { font-size: 13.5px; font-weight: 600; color: var(--text-link); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .attachment-meta { font-size: 11.5px; color: var(--text-muted); }
    .attachment-img { max-width: 380px; max-height: 260px; border-radius: 8px; border: 1px solid var(--border-card); object-fit: cover; }

    /* Components V2 */
    .v2-container { width: fit-content; min-width: 300px; max-width: 560px; background: var(--bg-card); border: 1px solid var(--border-card); border-left: 4px solid var(--accent-default); border-radius: 8px; padding: 14px 16px; display: flex; flex-direction: column; gap: 10px; }
    .v2-text { font-size: 14px; line-height: 1.42; word-break: break-word; }

    .md-h1 { font-size: 20px; font-weight: 700; color: var(--text-strong); margin: 2px 0 4px; }
    .md-h2 { font-size: 17px; font-weight: 700; color: var(--text-strong); margin: 2px 0 4px; }
    .md-h3 { font-size: 15px; font-weight: 700; color: var(--text-strong); margin: 2px 0 2px; }
    .md-subtext { font-size: 12px; color: var(--text-muted); margin-top: 2px; }
    .md-line { min-height: 1.35em; }
    .md-list-item { padding-left: 16px; text-indent: -12px; }
    .md-code { background: var(--bg-code); border: 1px solid var(--border-code); border-radius: 4px; padding: 1px 5px; font-family: Consolas, "Cascadia Code", monospace; font-size: 12.5px; color: var(--text-normal); }
    .md-mention { background: var(--mention-bg); color: var(--mention-text); border-radius: 3px; padding: 0 3px; font-weight: 500; cursor: pointer; }
    .md-link { color: var(--text-link); text-decoration: none; }
    .md-link:hover { text-decoration: underline; }

    .v2-sep { width: 100%; border: none; border-top: 1px solid var(--border-card); margin: 2px 0; }
    .v2-sep.large { margin: 8px 0; }
    .v2-sep.invisible { border-top-color: transparent; }
    .v2-section { width: 100%; display: flex; justify-content: space-between; align-items: center; gap: 16px; }
    .v2-section-content { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; }

    /* ActionRow & Buttons */
    .action-row { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 2px; }
    .dc-btn { height: 36px; padding: 0 16px; border-radius: 8px; border: 1px solid transparent; font-family: inherit; font-size: 14px; font-weight: 500; color: #ffffff; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 7px; box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08); }
    .dc-btn.style-1 { background: var(--btn-primary); }
    .dc-btn.style-1:hover:not(:disabled) { background: var(--btn-primary-hover); }
    .dc-btn.style-2, .dc-btn.style-5 { background: var(--btn-secondary); border-color: var(--btn-secondary-border); }
    .dc-btn.style-2:hover:not(:disabled), .dc-btn.style-5:hover:not(:disabled) { background: var(--btn-secondary-hover); }
    .dc-btn.style-3 { background: var(--btn-success); }
    .dc-btn.style-3:hover:not(:disabled) { background: var(--btn-success-hover); }
    .dc-btn.style-4 { background: var(--btn-danger); }
    .dc-btn.style-4:hover:not(:disabled) { background: var(--btn-danger-hover); }
    .dc-btn:disabled { opacity: 0.45; cursor: not-allowed; }
    .link-icon { opacity: 0.85; margin-left: 2px; }

    /* Empty State */
    .empty { margin: 20px 16px; padding: 26px 20px; text-align: center; color: var(--text-muted); background: var(--bg-card); border: 1px dashed var(--border-card); border-radius: 8px; font-size: 13.5px; }

    /* Mock Discord Input Bar */
    .input-wrap { flex-shrink: 0; padding: 0 16px 16px; background: var(--bg-chat); }
    .input-box { height: 42px; border-radius: 8px; background: var(--bg-input); border: 1px solid var(--border-input); padding: 0 14px; display: flex; align-items: center; justify-content: space-between; color: var(--text-muted); font-size: 14px; user-select: none; }
    .input-left { display: flex; align-items: center; gap: 12px; min-width: 0; }
    .input-placeholder { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; opacity: 0.75; }
    .input-icons { display: flex; align-items: center; gap: 12px; opacity: 0.75; }
  </style>
</head>
<body>
  <header class="channel-bar">
    <div class="channel-left">
      <svg class="channel-hash" width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
        <path d="M5.88657 21C5.57547 21 5.3399 20.7189 5.39427 20.4126L6.00001 17H2.59511C2.28449 17 2.04905 16.7198 2.10259 16.4138L2.27759 15.4138C2.31946 15.1746 2.52722 15 2.77011 15H6.35001L7.41001 9H4.00511C3.69449 9 3.45905 8.71977 3.51259 8.41381L3.68759 7.41381C3.72946 7.17456 3.93722 7 4.18011 7H7.76001L8.39677 3.41262C8.43914 3.17391 8.64664 3 8.88907 3H9.87344C10.1845 3 10.4201 3.28107 10.3657 3.58738L9.76001 7H15.76L16.3968 3.41262C16.4391 3.17391 16.6466 3 16.8891 3H17.8734C18.1845 3 18.4201 3.28107 18.3657 3.58738L17.76 7H21.1649C21.4755 7 21.711 7.28023 21.6574 7.58619L21.4824 8.58619C21.4406 8.82544 21.2328 9 20.9899 9H17.41L16.35 15H19.7549C20.0655 15 20.301 15.2802 20.2474 15.5862L20.0724 16.5862C20.0306 16.8254 19.8228 17 19.5799 17H16L15.3632 20.5874C15.3209 20.8261 15.1134 21 14.8709 21H13.8866C13.5755 21 13.3399 20.7189 13.3943 20.4126L14 17H8.00001L7.36325 20.5874C7.32088 20.8261 7.11337 21 6.87094 21H5.88657ZM9.41045 9L8.35045 15H14.3504L15.4104 9H9.41045Z"/>
      </svg>
      <span class="channel-name" id="channelName">preview-ui</span>
    </div>
    <div class="channel-actions">
      <button class="icon-btn" id="mentionToggle" title="Alternar destaque de menção" aria-label="Alternar destaque de menção">@</button>
      <button class="icon-btn" id="themeToggle" title="Mudar para modo claro" aria-label="Alternar modo claro e escuro"></button>
    </div>
  </header>

  <nav class="file-tabs" id="fileTabs" aria-label="Arquivos monitorados"></nav>

  <div class="subbar hidden" id="subbar"></div>

  <div class="issues" id="issues"></div>

  <main class="chat-scroll" id="stage">
    <div class="empty">Abra um arquivo suportado com Embeds ou Components V2 para visualizar aqui.</div>
  </main>

  <footer class="input-wrap">
    <div class="input-box">
      <div class="input-left">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm5 11h-4v4h-2v-4H7v-2h4V7h2v4h4v2z"/>
        </svg>
        <span class="input-placeholder" id="inputPlaceholder">Conversar em #preview-ui</span>
      </div>
      <div class="input-icons">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
          <path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm3.5-9c.83 0 1.5-.67 1.5-1.5S16.33 8 15.5 8 14 8.67 14 9.5s.67 1.5 1.5 1.5zm-7 0c.83 0 1.5-.67 1.5-1.5S9.33 8 8.5 8 7 8.67 7 9.5 7.67 11 8.5 11zm3.5 6.5c2.33 0 4.31-1.46 5.11-3.5H6.89c.8 2.04 2.78 3.5 5.11 3.5z"/>
        </svg>
      </div>
    </div>
  </footer>

  <script nonce="${nonce}">
    const vscode = acquireVsCodeApi();

    const stageEl = document.getElementById('stage');
    const issuesEl = document.getElementById('issues');
    const fileTabsEl = document.getElementById('fileTabs');
    const subbarEl = document.getElementById('subbar');
    const channelNameEl = document.getElementById('channelName');
    const inputPlaceholderEl = document.getElementById('inputPlaceholder');
    const mentionBtn = document.getElementById('mentionToggle');
    const themeBtn = document.getElementById('themeToggle');

    const SUN_SVG =
      '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
        '<circle cx="12" cy="12" r="4"/>' +
        '<path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>' +
      '</svg>';

    const MOON_SVG =
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>' +
      '</svg>';

    const FILE_SVG =
      '<svg class="attachment-icon" width="24" height="24" viewBox="0 0 24 24" fill="currentColor">' +
        '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6zm1 7V3.5L19.5 8H15z"/>' +
      '</svg>';

    const BOT_AVATAR_SVG =
      '<svg width="24" height="24" viewBox="0 0 24 24" fill="none">' +
        '<rect x="3" y="6" width="18" height="13" rx="6" fill="#2b2d31" stroke="#5865f2" stroke-width="2"/>' +
        '<circle cx="9" cy="12" r="1.8" fill="#57f287"/>' +
        '<circle cx="15" cy="12" r="1.8" fill="#57f287"/>' +
        '<path d="M9.5 15.5c1.5 1 3.5 1 5 0" stroke="#57f287" stroke-width="1.5" stroke-linecap="round"/>' +
      '</svg>';

    let isMentionHighlighted = false;
    let viewMode = 'single'; // 'single' | 'all'
    let filterQuery = '';
    let workspaceState = { activeUri: null, focusedBlockId: null, files: [] };

    function updateThemeButton() {
      const isDark = document.documentElement.dataset.theme === 'dark';
      themeBtn.innerHTML = isDark ? SUN_SVG : MOON_SVG;
      themeBtn.title = isDark ? 'Mudar para modo claro' : 'Mudar para modo escuro';
    }

    updateThemeButton();

    themeBtn.addEventListener('click', () => {
      const html = document.documentElement;
      html.dataset.theme = html.dataset.theme === 'dark' ? 'light' : 'dark';
      updateThemeButton();
    });

    mentionBtn.addEventListener('click', () => {
      isMentionHighlighted = !isMentionHighlighted;
      mentionBtn.classList.toggle('active', isMentionHighlighted);
      stageEl.querySelectorAll('.message').forEach((el) => {
        el.classList.toggle('mentioned', isMentionHighlighted);
      });
    });

    function escapeHtml(str) {
      return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    function toChannelSlug(fileName) {
      return String(fileName || 'preview-ui')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'preview-ui';
    }

    function formatNow() {
      const d = new Date();
      const pad = (n) => String(n).padStart(2, '0');
      return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
    }

    function formatColor(color) {
      if (typeof color === 'number') {
        return '#' + color.toString(16).padStart(6, '0');
      }
      if (typeof color === 'string' && color.startsWith('#')) {
        return color;
      }
      return '#5865f2';
    }

    function formatInlineMarkdown(escaped) {
      return escaped
        .replace(/\\[([^\\]]+)\\]\\((https?:\\/\\/[^)]+)\\)/g, '<a class="md-link" href="$2" target="_blank" rel="noreferrer">$1</a>')
        .replace(/\`([^\`]+)\`/g, '<code class="md-code">$1</code>')
        .replace(/\\*\\*(.+?)\\*\\*/g, '<strong>$1</strong>')
        .replace(/\\*([^*]+)\\*/g, '<em>$1</em>')
        .replace(/(^|\\s)(@[a-zA-Z0-9_.-]+)/g, '$1<span class="md-mention">$2</span>');
    }

    function renderMarkdown(raw) {
      const lines = escapeHtml(raw).split('\\n');
      return lines.map((line) => {
        if (line.startsWith('### ')) return '<div class="md-h3">' + formatInlineMarkdown(line.slice(4)) + '</div>';
        if (line.startsWith('## ')) return '<div class="md-h2">' + formatInlineMarkdown(line.slice(3)) + '</div>';
        if (line.startsWith('# ')) return '<div class="md-h1">' + formatInlineMarkdown(line.slice(2)) + '</div>';
        if (line.startsWith('-# ')) return '<div class="md-subtext">' + formatInlineMarkdown(line.slice(3)) + '</div>';
        if (/^(\\d+\\.|[-*])\\s+/.test(line)) {
          return '<div class="md-list-item">' + formatInlineMarkdown(line) + '</div>';
        }
        return '<div class="md-line">' + (formatInlineMarkdown(line) || '&nbsp;') + '</div>';
      }).join('');
    }

    function renderAttachment(file) {
      const isImage = file.url && /\\.(png|jpe?g|gif|webp)(\\?.*)?$/i.test(file.url);
      if (isImage) {
        return '<img class="attachment-img" src="' + escapeHtml(file.url) + '" alt="' + escapeHtml(file.name) + '" />';
      }
      const meta = [file.size || 'Anexo', file.spoiler ? 'SPOILER' : ''].filter(Boolean).join(' • ');
      return (
        '<div class="attachment-card">' +
          FILE_SVG +
          '<div class="attachment-info">' +
            '<span class="attachment-name">' + escapeHtml(file.name) + '</span>' +
            '<span class="attachment-meta">' + escapeHtml(meta) + '</span>' +
          '</div>' +
        '</div>'
      );
    }

    function renderEmbed(embed) {
      const color = formatColor(embed.color);

      const author = embed.author?.name
        ? '<div class="embed-author">' +
            (embed.author.icon_url ? '<img src="' + escapeHtml(embed.author.icon_url) + '" alt="" />' : '') +
            '<span>' + escapeHtml(embed.author.name) + '</span>' +
          '</div>'
        : '';

      const titleText = embed.title ? escapeHtml(embed.title) : '';
      const title = titleText
        ? '<div class="embed-title">' +
            (embed.url ? '<a href="' + escapeHtml(embed.url) + '" target="_blank" rel="noreferrer">' + titleText + '</a>' : titleText) +
          '</div>'
        : '';

      const desc = embed.description ? '<div class="embed-desc">' + renderMarkdown(embed.description) + '</div>' : '';

      const fields = Array.isArray(embed.fields) && embed.fields.length
        ? '<div class="embed-fields">' + embed.fields.map((f) =>
            '<div class="field ' + (f.inline ? 'inline' : '') + '">' +
              '<div class="field-name">' + formatInlineMarkdown(escapeHtml(f.name)) + '</div>' +
              '<div class="field-value">' + renderMarkdown(f.value) + '</div>' +
            '</div>'
          ).join('') + '</div>'
        : '';

      const thumb = embed.thumbnail?.url ? '<img class="embed-thumb" src="' + escapeHtml(embed.thumbnail.url) + '" alt="" />' : '';
      const image = embed.image?.url ? '<img class="embed-img" src="' + escapeHtml(embed.image.url) + '" alt="Embed image" />' : '';

      const footerParts = [];
      if (embed.footer?.text) footerParts.push(escapeHtml(embed.footer.text));
      if (embed.timestamp) footerParts.push(formatNow());
      const footer = footerParts.length
        ? '<div class="embed-footer">' +
            (embed.footer?.icon_url ? '<img src="' + escapeHtml(embed.footer.icon_url) + '" alt="" />' : '') +
            '<span>' + footerParts.join(' • ') + '</span>' +
          '</div>'
        : '';

      return (
        '<div class="embed" style="border-left-color:' + color + '">' +
          '<div class="embed-body-row">' +
            '<div class="embed-main">' + author + title + desc + fields + '</div>' +
            thumb +
          '</div>' +
          image +
          footer +
        '</div>'
      );
    }

    function renderComponent(comp) {
      if (!comp || typeof comp.type !== 'number') return '';

      if (comp.type === 1) {
        return '<div class="action-row">' + (comp.components || []).map(renderComponent).join('') + '</div>';
      }

      if (comp.type === 2) {
        const style = comp.style || 1;
        const emoji = typeof comp.emoji === 'string' ? comp.emoji : (comp.emoji?.name || '');
        const label = escapeHtml(comp.label || '');
        const disabled = comp.disabled ? 'disabled' : '';
        const linkSvg = style === 5
          ? '<svg class="link-icon" width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M19 19H5V5h7V3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14c1.1 0 2-.9 2-2v-7h-2v7zM14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3h-7z"/></svg>'
          : '';
        return (
          '<button class="dc-btn style-' + style + '" ' + disabled + '>' +
            (emoji ? '<span>' + escapeHtml(emoji) + '</span>' : '') +
            '<span>' + label + '</span>' +
            linkSvg +
          '</button>'
        );
      }

      if (comp.type === 9) {
        const left = (comp.components || []).map(renderComponent).join('');
        const right = comp.accessory ? renderComponent(comp.accessory) : '';
        return '<div class="v2-section"><div class="v2-section-content">' + left + '</div><div>' + right + '</div></div>';
      }

      if (comp.type === 10) {
        return '<div class="v2-text">' + renderMarkdown(comp.content || '') + '</div>';
      }

      if (comp.type === 11 && comp.media?.url) {
        return '<img class="embed-thumb" src="' + escapeHtml(comp.media.url) + '" alt="" />';
      }

      if (comp.type === 13 && comp.file?.url) {
        const name = comp.file.url.replace(/^attachment:\\/\\//i, '').split(/[\\/]/).pop() || 'arquivo';
        return renderAttachment({ name, url: /^https?:\\/\\//i.test(comp.file.url) ? comp.file.url : undefined, spoiler: comp.spoiler });
      }

      if (comp.type === 14) {
        const cls = ['v2-sep', comp.spacing === 2 ? 'large' : '', comp.divider === false ? 'invisible' : ''].join(' ');
        return '<hr class="' + cls + '" />';
      }

      if (comp.type === 17) {
        const accent = comp.accent_color ? formatColor(comp.accent_color) : 'var(--border-card)';
        const children = (comp.components || []).map(renderComponent).join('');
        return '<div class="v2-container" style="border-left-color:' + accent + '">' + children + '</div>';
      }

      return '';
    }

    function renderBlockCard(file, msg, displayIndex, isIsolated) {
      const mentionClass = isMentionHighlighted ? ' mentioned' : '';
      const lineText = msg.endLine && msg.endLine > msg.line
        ? file.fileName + ':' + msg.line + '-' + msg.endLine
        : file.fileName + ':' + msg.line;

      const contentHtml = msg.content ? '<div class="msg-content">' + renderMarkdown(msg.content) + '</div>' : '';
      const attachmentsHtml = (msg.files || []).length
        ? '<div class="attachment-list">' + msg.files.map(renderAttachment).join('') + '</div>'
        : '';

      const stackHtml = [
        ...(msg.embeds || []).map(renderEmbed),
        ...(msg.components || []).map(renderComponent),
        attachmentsHtml,
      ].filter(Boolean).join('');

      const focusBtnHtml = isIsolated
        ? ''
        : '<button class="focus-chip" data-action="focusBlock" data-uri="' + escapeHtml(file.uri) + '" data-block-id="' + escapeHtml(msg.id) + '" title="Isolar apenas este item">Focar</button>';

      return (
        '<section class="preview-block ' + (isIsolated ? 'isolated' : '') + '">' +
          '<div class="block-meta">' +
            '<div class="block-meta-left">' +
              '<span class="block-index">#' + (displayIndex + 1) + '</span>' +
              '<span class="block-label" title="' + escapeHtml(msg.label) + '">' + escapeHtml(msg.label) + '</span>' +
            '</div>' +
            '<div class="block-meta-actions">' +
              '<button class="loc-chip" data-action="revealLine" data-uri="' + escapeHtml(file.uri) + '" data-line="' + msg.line + '" title="Ir para a linha ' + msg.line + ' no editor">' +
                escapeHtml(lineText) +
              '</button>' +
              focusBtnHtml +
            '</div>' +
          '</div>' +
          '<div class="message' + mentionClass + '">' +
            '<div class="avatar">' + BOT_AVATAR_SVG + '</div>' +
            '<div class="msg-header">' +
              '<span class="username">Discord UI Bot</span>' +
              '<span class="app-badge">APP</span>' +
              '<span class="timestamp">' + formatNow() + '</span>' +
            '</div>' +
            contentHtml +
            (stackHtml ? '<div class="msg-stack">' + stackHtml + '</div>' : '') +
          '</div>' +
        '</section>'
      );
    }

    function matchesFilter(msg, query) {
      if (!query) return true;
      const q = query.toLowerCase();
      if (String(msg.line).includes(q)) return true;
      if ((msg.label || '').toLowerCase().includes(q)) return true;
      if ((msg.content || '').toLowerCase().includes(q)) return true;
      for (const e of msg.embeds || []) {
        if ((e.title || '').toLowerCase().includes(q)) return true;
        if ((e.description || '').toLowerCase().includes(q)) return true;
      }
      return false;
    }

    function renderWorkspace() {
      const files = workspaceState.files || [];
      const focusedBlockId = workspaceState.focusedBlockId || null;

      if (focusedBlockId) {
        viewMode = 'single';
      } else if (files.length <= 1 && viewMode === 'all') {
        viewMode = 'single';
      }

      // Tabs bar
      const tabsHtml = [];

      if (files.length > 1) {
        tabsHtml.push(
          '<button class="file-tab ' + (viewMode === 'all' ? 'active' : '') + '" data-action="viewAll">' +
            '<span>Todos</span>' +
            '<span class="tab-count">' + files.length + '</span>' +
          '</button>'
        );
      }

      for (const file of files) {
        const isActive = viewMode === 'single' && file.uri === workspaceState.activeUri;
        const count = (file.preview.messages || []).length;
        tabsHtml.push(
          '<div class="file-tab ' + (isActive ? 'active' : '') + '" data-action="select" data-uri="' + escapeHtml(file.uri) + '" title="' + escapeHtml(file.relativePath) + ' (duplo clique para abrir no editor)">' +
            '<span># ' + escapeHtml(file.fileName) + '</span>' +
            (count > 0 ? '<span class="tab-count">' + count + '</span>' : '') +
            (files.length > 1 ? '<span class="tab-close" data-action="remove" data-uri="' + escapeHtml(file.uri) + '" title="Remover do preview">×</span>' : '') +
          '</div>'
        );
      }

      tabsHtml.push('<button class="add-file-btn" data-action="addFiles" title="Adicionar arquivos do workspace ao preview">+</button>');
      fileTabsEl.innerHTML = tabsHtml.join('');

      if (!files.length) {
        channelNameEl.textContent = 'preview-ui';
        inputPlaceholderEl.textContent = 'Conversar em #preview-ui';
        subbarEl.className = 'subbar hidden';
        subbarEl.innerHTML = '';
        issuesEl.innerHTML = '';
        stageEl.innerHTML = '<div class="empty">Nenhum arquivo monitorado. Abra um arquivo suportado ou clique em "+" acima.</div>';
        return;
      }

      const activeFile = files.find((f) => f.uri === workspaceState.activeUri) || files[0];
      const targetFiles = viewMode === 'all' ? files : [activeFile];

      // Verifica se está em modo individual (focado em um único bloco)
      const focusedBlock =
        viewMode === 'single' && focusedBlockId
          ? (activeFile.preview.messages || []).find((m) => m.id === focusedBlockId) || null
          : null;

      if (viewMode === 'all') {
        channelNameEl.textContent = 'todos-os-arquivos (' + files.length + ')';
        inputPlaceholderEl.textContent = 'Visualizando ' + files.length + ' arquivos simultaneamente';
      } else {
        const slug = toChannelSlug(activeFile.fileName);
        channelNameEl.textContent = slug;
        inputPlaceholderEl.textContent = focusedBlock
          ? 'Preview individual • ' + activeFile.fileName + ':' + focusedBlock.line
          : 'Conversar em #' + slug;
      }

      // Subbar: modo foco individual OU busca rápida na lista
      const totalBlocks = targetFiles.reduce((acc, f) => acc + (f.preview.messages || []).length, 0);

      if (focusedBlock) {
        subbarEl.className = 'subbar focus-mode';
        subbarEl.innerHTML =
          '<div class="subbar-left">' +
            '<span class="focus-pill">Individual</span>' +
            '<span class="focus-title" title="' + escapeHtml(focusedBlock.label) + '">' + escapeHtml(focusedBlock.label) + '</span>' +
          '</div>' +
          '<button class="mini-btn" data-action="revealLine" data-uri="' + escapeHtml(activeFile.uri) + '" data-line="' + focusedBlock.line + '">Linha ' + focusedBlock.line + '</button>' +
          '<button class="mini-btn primary" data-action="clearFocus" data-uri="' + escapeHtml(activeFile.uri) + '">Ver todos (' + (activeFile.preview.messages || []).length + ')</button>';
      } else if (totalBlocks > 1) {
        subbarEl.className = 'subbar';
        // Evita perder o foco do input se já existir
        let inputEl = subbarEl.querySelector('#blockFilterInput');
        if (!inputEl) {
          subbarEl.innerHTML =
            '<input id="blockFilterInput" class="filter-input" type="text" placeholder="Filtrar por título, variável ou linha..." />' +
            '<span id="blockFilterCount" class="filter-count"></span>';
          inputEl = subbarEl.querySelector('#blockFilterInput');
          inputEl.value = filterQuery;
          inputEl.addEventListener('input', (e) => {
            filterQuery = e.target.value || '';
            renderStageOnly();
          });
        }
      } else {
        subbarEl.className = 'subbar hidden';
        subbarEl.innerHTML = '';
      }

      renderStageOnly();
    }

    function renderStageOnly() {
      const files = workspaceState.files || [];
      if (!files.length) return;

      const activeFile = files.find((f) => f.uri === workspaceState.activeUri) || files[0];
      const targetFiles = viewMode === 'all' ? files : [activeFile];
      const focusedBlockId = viewMode === 'single' ? workspaceState.focusedBlockId : null;
      const focusedBlock = focusedBlockId
        ? (activeFile.preview.messages || []).find((m) => m.id === focusedBlockId) || null
        : null;

      // Issues (se focado em 1 bloco, mostra apenas os alertas dele)
      const issueRows = [];
      for (const file of targetFiles) {
        for (const issue of file.preview.issues || []) {
          if (focusedBlock && issue.blockId && issue.blockId !== focusedBlock.id) continue;
          const prefix = viewMode === 'all' ? '[' + file.fileName + '] ' : '';
          issueRows.push('<div class="issue ' + issue.severity + '">' + escapeHtml(prefix + issue.message) + '</div>');
        }
      }
      issuesEl.innerHTML = issueRows.join('');

      if (focusedBlock) {
        const idx = (activeFile.preview.messages || []).findIndex((m) => m.id === focusedBlock.id);
        stageEl.innerHTML = renderBlockCard(activeFile, focusedBlock, Math.max(0, idx), true);
        return;
      }

      const sections = [];
      let matchedTotal = 0;
      let grandTotal = 0;

      for (const file of targetFiles) {
        const allMessages = file.preview.messages || [];
        grandTotal += allMessages.length;

        const filtered = allMessages
          .map((msg, originalIdx) => ({ msg, originalIdx }))
          .filter(({ msg }) => matchesFilter(msg, filterQuery));

        matchedTotal += filtered.length;

        if (viewMode === 'all') {
          sections.push(
            '<div class="file-divider">' +
              '<span class="file-divider-link" data-action="open" data-uri="' + escapeHtml(file.uri) + '" title="Abrir ' + escapeHtml(file.relativePath) + '">' +
                escapeHtml(file.relativePath) + ' (' + filtered.length + ')' +
              '</span>' +
            '</div>'
          );
        }

        if (!allMessages.length) {
          sections.push('<div class="empty">Nenhum Embed ou Component V2 detectado em ' + escapeHtml(file.fileName) + '.</div>');
        } else if (!filtered.length) {
          sections.push('<div class="empty">Nenhum item corresponde ao filtro "' + escapeHtml(filterQuery) + '".</div>');
        } else {
          sections.push(
            filtered.map(({ msg, originalIdx }) => renderBlockCard(file, msg, originalIdx, false)).join('')
          );
        }
      }

      const countEl = subbarEl.querySelector('#blockFilterCount');
      if (countEl) {
        countEl.textContent = filterQuery
          ? matchedTotal + ' de ' + grandTotal + ' itens'
          : grandTotal + ' itens';
      }

      stageEl.innerHTML = sections.join('');
    }

    fileTabsEl.addEventListener('click', (event) => {
      const target = event.target.closest('[data-action]');
      if (!target) return;

      const action = target.dataset.action;
      const uri = target.dataset.uri;

      if (action === 'addFiles') {
        vscode.postMessage({ type: 'addFiles' });
        return;
      }

      if (action === 'viewAll') {
        viewMode = 'all';
        workspaceState.focusedBlockId = null;
        vscode.postMessage({ type: 'focusBlock', uri: workspaceState.activeUri || '', blockId: null });
        renderWorkspace();
        return;
      }

      if (action === 'remove' && uri) {
        event.stopPropagation();
        vscode.postMessage({ type: 'removeFile', uri });
        return;
      }

      if (action === 'select' && uri) {
        viewMode = 'single';
        workspaceState.activeUri = uri;
        workspaceState.focusedBlockId = null;
        vscode.postMessage({ type: 'selectFile', uri });
        renderWorkspace();
      }
    });

    fileTabsEl.addEventListener('dblclick', (event) => {
      const target = event.target.closest('[data-action="select"]');
      if (target?.dataset.uri) {
        vscode.postMessage({ type: 'openFile', uri: target.dataset.uri });
      }
    });

    function handleActionClick(event) {
      const target = event.target.closest('[data-action]');
      if (!target) return;

      const action = target.dataset.action;
      const uri = target.dataset.uri;

      if (action === 'open' && uri) {
        vscode.postMessage({ type: 'openFile', uri });
      } else if (action === 'revealLine' && uri) {
        const line = Number(target.dataset.line || '1');
        vscode.postMessage({ type: 'revealLine', uri, line });
      } else if (action === 'focusBlock' && uri) {
        const blockId = target.dataset.blockId || null;
        viewMode = 'single';
        workspaceState.activeUri = uri;
        workspaceState.focusedBlockId = blockId;
        vscode.postMessage({ type: 'focusBlock', uri, blockId });
        renderWorkspace();
      } else if (action === 'clearFocus') {
        workspaceState.focusedBlockId = null;
        vscode.postMessage({ type: 'focusBlock', uri: uri || workspaceState.activeUri || '', blockId: null });
        renderWorkspace();
      }
    }

    stageEl.addEventListener('click', handleActionClick);
    subbarEl.addEventListener('click', handleActionClick);

    window.addEventListener('message', (event) => {
      const msg = event.data;
      if (msg.type === 'updateWorkspace') {
        workspaceState = msg.payload;
        renderWorkspace();
      }
    });
  </script>
</body>
</html>`;
  }
}