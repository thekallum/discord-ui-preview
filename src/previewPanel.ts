// src/previewPanel.ts
import * as vscode from 'vscode';
import * as crypto from 'crypto';
import { UI_DICTIONARIES } from './i18n';
import { PreviewWorkspacePayload, VariableMap } from './types';

export type WebviewActionMessage =
  | { type: 'selectFile'; uri: string }
  | { type: 'openFile'; uri: string }
  | { type: 'revealLine'; uri: string; line: number }
  | { type: 'focusMessage'; messageId: string | null }
  | { type: 'removeFile'; uri: string }
  | { type: 'addFiles' }
  | { type: 'updateVariables'; variables: VariableMap }
  | { type: 'aiFillVariables'; keys: string[]; viewMode: 'single' | 'all' }
  | { type: 'savePreset' }
  | { type: 'loadPreset' }
  | { type: 'copyJson'; json: string };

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

  public notifyAiFillState(loading: boolean): void {
    this.panel.webview.postMessage({
      type: 'aiFillState',
      loading,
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
    const serializedI18n = JSON.stringify(UI_DICTIONARIES).replace(/</g, '\\u003c');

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
      --bg-tabs: #24252a;
      --bg-panel: #202126;
      --bg-card: #33353b;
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
      --accent-purple: #8b5cf6;
      --accent-purple-soft: rgba(139, 92, 246, 0.2);
      --accent-purple-border: rgba(139, 92, 246, 0.45);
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
      --btn-premium: #5865f2;
      --btn-premium-hover: #4752c4;
      --drawer-height: 240px;
      --drawer-width: 260px;
    }

    html[data-theme="light"] {
      --bg-chat: #ffffff;
      --bg-header: #ffffff;
      --bg-tabs: #f2f3f5;
      --bg-panel: #f7f8fa;
      --bg-card: #f2f3f5;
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
      --accent-purple: #7c3aed;
      --accent-purple-soft: rgba(124, 58, 237, 0.12);
      --accent-purple-border: rgba(124, 58, 237, 0.35);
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
      overflow: hidden;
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

    body.resizing-v {
      user-select: none;
      cursor: ns-resize !important;
    }

    body.resizing-h {
      user-select: none;
      cursor: ew-resize !important;
    }

    @keyframes spin {
      to { transform: rotate(360deg); }
    }

    .spin {
      animation: spin 0.8s linear infinite;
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
      position: relative;
      width: 30px;
      height: 30px;
      padding: 0;
      border-radius: 6px;
      border: 1px solid transparent;
      background: transparent;
      color: var(--text-muted);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: background-color 0.12s ease, color 0.12s ease, border-color 0.12s ease;
    }

    .icon-btn:hover {
      background: rgba(128, 132, 142, 0.16);
      color: var(--text-strong);
    }

    .icon-btn.active {
      background: rgba(240, 178, 50, 0.18);
      border-color: rgba(240, 178, 50, 0.4);
      color: #f0b232;
    }

    .icon-btn.var-active {
      background: var(--accent-purple-soft);
      border-color: var(--accent-purple-border);
      color: var(--text-strong);
    }

    .var-indicator {
      position: absolute;
      top: 4px;
      right: 4px;
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: var(--accent-purple);
      display: none;
    }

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
      font-family: inherit;
      font-size: 12.5px;
      font-weight: 500;
      cursor: pointer;
      white-space: nowrap;
      flex-shrink: 0;
    }

    .file-tab svg { flex-shrink: 0; }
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
      padding: 0;
      border: none;
      border-radius: 4px;
      background: transparent;
      color: inherit;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      opacity: 0.65;
    }

    .tab-close:hover { background: rgba(218, 55, 60, 0.25); color: #ff7b7f; opacity: 1; }

    .add-file-btn {
      height: 26px;
      padding: 0 9px;
      border-radius: 6px;
      border: 1px dashed var(--border-card);
      background: transparent;
      color: var(--text-muted);
      font-family: inherit;
      font-size: 12px;
      font-weight: 600;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 5px;
      cursor: pointer;
      flex-shrink: 0;
      white-space: nowrap;
    }

    .add-file-btn:hover { color: var(--text-strong); border-color: var(--text-muted); }

    /* Workspace Split Container (Top / Left / Right Dock) */
    .workspace-body {
      flex: 1;
      min-height: 0;
      display: flex;
      overflow: hidden;
    }

    .workspace-body.dock-top { flex-direction: column; }
    .workspace-body.dock-left { flex-direction: row; }
    .workspace-body.dock-right { flex-direction: row-reverse; }

    .preview-pane {
      flex: 1;
      min-width: 0;
      min-height: 0;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    /* Variable Simulator Drawer */
    .var-drawer {
      flex-shrink: 0;
      background: var(--bg-panel);
      padding: 10px 12px;
      display: none;
      flex-direction: column;
      gap: 9px;
      overflow-y: auto;
    }

    .var-drawer.open { display: flex; }

    .workspace-body.dock-top .var-drawer {
      width: 100%;
      height: var(--drawer-height);
      min-height: 110px;
      max-height: 78%;
    }

    .workspace-body.dock-left .var-drawer,
    .workspace-body.dock-right .var-drawer {
      height: 100%;
      width: var(--drawer-width);
      min-width: 190px;
      max-width: 65%;
    }

    /* Drag Resizer Handle */
    .var-resizer {
      display: none;
      flex-shrink: 0;
      background: var(--bg-tabs);
      align-items: center;
      justify-content: center;
      position: relative;
      z-index: 5;
      transition: background-color 0.12s ease;
    }

    .var-drawer.open + .var-resizer {
      display: flex;
    }

    .var-resizer::after {
      content: '';
      border-radius: 99px;
      background: var(--border-card);
      transition: background-color 0.12s ease, transform 0.12s ease;
    }

    .var-resizer:hover,
    .var-resizer.dragging {
      background: var(--accent-purple-soft);
    }

    .var-resizer:hover::after,
    .var-resizer.dragging::after {
      background: var(--accent-purple);
    }

    .workspace-body.dock-top .var-resizer {
      height: 8px;
      width: 100%;
      cursor: ns-resize;
      border-top: 1px solid var(--border-header);
      border-bottom: 1px solid var(--border-header);
    }

    .workspace-body.dock-top .var-resizer::after {
      width: 40px;
      height: 3px;
    }

    .workspace-body.dock-left .var-resizer,
    .workspace-body.dock-right .var-resizer {
      width: 8px;
      height: 100%;
      cursor: ew-resize;
      border-left: 1px solid var(--border-header);
      border-right: 1px solid var(--border-header);
    }

    .workspace-body.dock-left .var-resizer::after,
    .workspace-body.dock-right .var-resizer::after {
      width: 3px;
      height: 40px;
    }

    .var-drawer-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
      flex-shrink: 0;
    }

    .var-drawer-title {
      font-size: 12.5px;
      font-weight: 700;
      color: var(--text-strong);
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }

    .var-drawer-sub {
      font-size: 11px;
      font-weight: 500;
      color: var(--text-muted);
    }

    .dock-switch {
      display: inline-flex;
      align-items: center;
      background: var(--bg-tabs);
      border: 1px solid var(--border-header);
      border-radius: 6px;
      padding: 2px;
      gap: 2px;
      flex-shrink: 0;
    }

    .dock-btn {
      height: 24px;
      padding: 0 8px;
      border: none;
      border-radius: 4px;
      background: transparent;
      color: var(--text-muted);
      font-family: inherit;
      font-size: 11px;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 5px;
      transition: background-color 0.12s ease, color 0.12s ease;
    }

    .dock-btn svg,
    .mini-btn svg,
    .line-badge svg {
      flex-shrink: 0;
    }

    .dock-btn:hover { color: var(--text-strong); }

    .dock-btn.active {
      background: var(--accent-purple);
      color: #ffffff;
    }

    .var-actions {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
      flex-shrink: 0;
    }

    .mini-btn {
      height: 28px;
      padding: 0 9px;
      border-radius: 5px;
      border: 1px solid var(--border-card);
      background: var(--bg-card);
      color: var(--text-normal);
      font-family: inherit;
      font-size: 11.5px;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      white-space: nowrap;
    }

    .mini-btn:hover:not(:disabled) { border-color: var(--text-muted); color: var(--text-strong); }

    .mini-btn.primary {
      background: var(--accent-purple);
      border-color: var(--accent-purple);
      color: #ffffff;
    }

    .mini-btn.primary:hover:not(:disabled) { filter: brightness(1.08); }

    .mini-btn:disabled {
      opacity: 0.55;
      cursor: not-allowed;
    }

    .mini-btn.loading:disabled {
      cursor: wait;
    }

    .workspace-body.dock-left .dock-btn .btn-label,
    .workspace-body.dock-right .dock-btn .btn-label,
    .workspace-body.dock-left .var-actions .btn-label,
    .workspace-body.dock-right .var-actions .btn-label {
      display: none;
    }

    .workspace-body.dock-left .dock-btn,
    .workspace-body.dock-right .dock-btn {
      width: 26px;
      padding: 0;
    }

    .workspace-body.dock-left .var-actions .mini-btn,
    .workspace-body.dock-right .var-actions .mini-btn {
      width: 30px;
      padding: 0;
    }

    .var-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
      gap: 8px;
      flex-shrink: 0;
    }

    .workspace-body.dock-left .var-grid,
    .workspace-body.dock-right .var-grid {
      grid-template-columns: 1fr;
    }

    .var-field {
      display: flex;
      flex-direction: column;
      gap: 4px;
      background: var(--bg-tabs);
      border: 1px solid var(--border-header);
      border-radius: 6px;
      padding: 7px 8px;
      min-width: 0;
    }

    .var-field-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
    }

    .var-key {
      font-family: Consolas, "Cascadia Code", monospace;
      font-size: 11.5px;
      color: var(--mention-text);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .var-del {
      width: 18px;
      height: 18px;
      border: none;
      border-radius: 4px;
      background: transparent;
      color: var(--text-muted);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      padding: 0;
    }

    .var-del:hover { background: rgba(218, 55, 60, 0.2); color: #ff7b7f; }

    .var-input {
      width: 100%;
      height: 28px;
      padding: 0 8px;
      border-radius: 5px;
      border: 1px solid var(--border-input);
      background: var(--bg-input);
      color: var(--text-strong);
      font-family: inherit;
      font-size: 12.5px;
      outline: none;
      min-width: 0;
    }

    .var-input:focus { border-color: var(--accent-purple); }

    .var-add-row {
      display: flex;
      gap: 6px;
      padding-top: 6px;
      border-top: 1px solid var(--border-header);
      flex-shrink: 0;
    }

    .var-add-row .var-input { flex: 1; }

    .workspace-body.dock-left .var-add-row,
    .workspace-body.dock-right .var-add-row {
      flex-direction: column;
    }

    .var-empty {
      font-size: 12px;
      color: var(--text-muted);
      padding: 4px 0;
    }

    .var-pill {
      display: inline-block;
      padding: 0 5px;
      border-radius: 4px;
      background: var(--accent-purple-soft);
      border: 1px dashed var(--accent-purple-border);
      color: var(--text-strong);
      font-family: Consolas, "Cascadia Code", monospace;
      font-size: 12px;
      cursor: pointer;
      vertical-align: baseline;
    }

    .var-pill:hover {
      background: var(--accent-purple);
      border-style: solid;
      color: #ffffff;
    }

    /* Focus & Filter Sub-bar */
    .sub-bar {
      flex-shrink: 0;
      display: none;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 8px 14px;
      background: var(--bg-tabs);
      border-bottom: 1px solid var(--border-header);
    }

    .sub-bar.visible { display: flex; }

    .focus-info {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 12.5px;
      color: var(--text-normal);
      min-width: 0;
    }

    .focus-tag {
      width: 24px;
      height: 24px;
      padding: 0;
      border-radius: 5px;
      background: var(--accent-purple-soft);
      border: 1px solid var(--accent-purple-border);
      color: var(--text-strong);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .focus-title {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-weight: 600;
    }

    .filter-input {
      width: 100%;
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

    .filter-input:focus { border-color: var(--accent-purple); }

    /* Validation Notices */
    .issues {
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding: 0 16px;
      flex-shrink: 0;
    }

    .issues:not(:empty) { padding-top: 10px; }

    .issue {
      padding: 8px 12px;
      border-radius: 6px;
      font-size: 12.5px;
      font-weight: 500;
    }

    .issue.error {
      background: rgba(218, 55, 60, 0.15);
      border: 1px solid rgba(218, 55, 60, 0.35);
      border-left: 3px solid #da373c;
    }

    .issue.warning {
      background: rgba(240, 178, 50, 0.14);
      border: 1px solid rgba(240, 178, 50, 0.3);
      border-left: 3px solid #f0b232;
    }

    /* Chat Scroll Area */
    .chat-scroll {
      flex: 1;
      min-height: 0;
      overflow-y: auto;
      padding: 12px 0 24px;
    }

    .block-card { margin: 0 0 12px; }

    .block-meta {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 6px 14px;
      margin: 6px 14px 4px;
      border-radius: 6px;
      background: var(--bg-tabs);
      border: 1px solid var(--border-header);
      font-size: 12px;
      user-select: none;
    }

    .block-meta-left {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
    }

    .block-index {
      font-weight: 700;
      color: var(--text-muted);
      font-family: Consolas, monospace;
    }

    .block-label {
      font-weight: 600;
      color: var(--text-strong);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .block-meta-right {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-shrink: 0;
    }

    .line-badge {
      height: 28px;
      padding: 0 8px;
      border-radius: 5px;
      border: 1px solid var(--border-card);
      background: var(--bg-card);
      color: var(--text-muted);
      font-family: Consolas, monospace;
      font-size: 11px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 5px;
      cursor: pointer;
    }

    .line-badge:hover {
      color: var(--text-strong);
      border-color: var(--accent-purple);
    }

    .file-divider {
      display: flex;
      align-items: center;
      gap: 10px;
      margin: 14px 16px 8px;
      color: var(--text-muted);
      font-size: 11.5px;
      font-weight: 600;
      user-select: none;
    }

    .file-divider::before,
    .file-divider::after {
      content: '';
      flex: 1;
      height: 1px;
      background: var(--border-header);
    }

    .file-divider-link {
      cursor: pointer;
      padding: 3px 9px;
      border-radius: 10px;
      background: var(--bg-tabs);
      border: 1px solid var(--border-header);
      display: inline-flex;
      align-items: center;
      gap: 5px;
    }

    .file-divider-link:hover { color: var(--text-strong); border-color: var(--text-muted); }

    /* Message Row */
    .message {
      position: relative;
      padding: 4px 16px 8px 68px;
      min-height: 48px;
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
      top: 4px;
      width: 40px;
      height: 40px;
      border-radius: 50%;
      background: #1e2129;
      border: 1px solid rgba(255, 255, 255, 0.1);
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      user-select: none;
    }

    .avatar img {
      width: 100%;
      height: 100%;
      border-radius: 50%;
      object-fit: cover;
    }

    .msg-header {
      display: flex;
      align-items: center;
      gap: 6px;
      line-height: 1.375;
      margin-bottom: 4px;
      flex-wrap: wrap;
    }

    .username { font-size: 15px; font-weight: 500; color: var(--text-bot); }

    .app-badge {
      display: inline-flex;
      align-items: center;
      height: 15px;
      padding: 0 4.5px;
      border-radius: 4px;
      background: #5865f2;
      color: #ffffff;
      font-size: 10px;
      font-weight: 600;
      text-transform: uppercase;
    }

    .timestamp { font-size: 12px; color: var(--text-muted); margin-left: 2px; }

    .msg-content {
      margin-bottom: 6px;
      font-size: 15px;
      line-height: 1.4;
      color: var(--text-normal);
      word-break: break-word;
    }

    .msg-stack {
      display: flex;
      flex-direction: column;
      gap: 6px;
      align-items: flex-start;
      max-width: 100%;
    }

    /* Embed */
    .embed {
      width: fit-content;
      min-width: min(240px, 100%);
      max-width: min(520px, 100%);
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
    .embed-thumb.size-0, .embed-thumb.size-1 { width: 88px; height: 88px; }
    .embed-thumb.size-2, .embed-thumb.size-3 { width: 68px; height: 68px; }
    .embed-thumb.size-4 { width: 48px; height: 48px; border-radius: 4px; }
    .embed-thumb.spoiler { filter: blur(18px); cursor: pointer; transition: filter 0.15s ease; }
    .embed-thumb.spoiler.revealed { filter: none; }

    .embed-author {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 13.5px;
      font-weight: 600;
      color: var(--text-strong);
    }

    .embed-author img { width: 20px; height: 20px; border-radius: 50%; object-fit: cover; }
    .embed-title { font-size: 16px; font-weight: 700; color: var(--text-strong); line-height: 1.3; word-break: break-word; }
    .embed-title a { color: var(--text-link); text-decoration: none; }
    .embed-title a:hover { text-decoration: underline; }
    .embed-desc { font-size: 14px; line-height: 1.42; color: var(--text-normal); word-break: break-word; }

    .embed-fields {
      display: grid;
      grid-template-columns: repeat(12, 1fr);
      gap: 10px 12px;
      margin-top: 2px;
    }

    .field { grid-column: span 12; min-width: 0; }
    .field.inline { grid-column: span 4; }
    .field-name { font-size: 13.5px; font-weight: 700; color: var(--text-strong); margin-bottom: 2px; word-break: break-word; }
    .field-value { font-size: 13.5px; line-height: 1.4; word-break: break-word; }
    .embed-img { max-width: 100%; max-height: 300px; border-radius: 6px; margin-top: 4px; object-fit: contain; }

    .embed-footer {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 12px;
      color: var(--text-muted);
      margin-top: 2px;
    }

    .embed-footer img { width: 18px; height: 18px; border-radius: 50%; object-fit: cover; }

    /* Attachments */
    .attachment-list { display: flex; flex-wrap: wrap; gap: 8px; max-width: 100%; }

    .attachment-card {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      min-width: min(220px, 100%);
      max-width: min(420px, 100%);
      padding: 10px 14px;
      border-radius: 8px;
      background: var(--bg-card);
      border: 1px solid var(--border-card);
    }

    .attachment-icon { color: #5865f2; flex-shrink: 0; }
    .attachment-info { display: flex; flex-direction: column; min-width: 0; }
    .attachment-name { font-size: 13.5px; font-weight: 600; color: var(--text-link); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .attachment-meta { font-size: 11.5px; color: var(--text-muted); }
    .attachment-img { max-width: min(380px, 100%); max-height: 260px; border-radius: 8px; border: 1px solid var(--border-card); object-fit: cover; }

    /* Components V2 & Markdown */
    .v2-container {
      width: fit-content;
      min-width: min(260px, 100%);
      max-width: min(560px, 100%);
      background: var(--bg-card);
      border: 1px solid var(--border-card);
      border-left: 4px solid var(--accent-default);
      border-radius: 8px;
      padding: 14px 16px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .v2-text { font-size: 14px; line-height: 1.42; word-break: break-word; }
    .md-h1 { font-size: 20px; font-weight: 700; color: var(--text-strong); margin: 2px 0 4px; }
    .md-h2 { font-size: 17px; font-weight: 700; color: var(--text-strong); margin: 2px 0 4px; }
    .md-h3 { font-size: 15px; font-weight: 700; color: var(--text-strong); margin: 2px 0 2px; }
    .md-subtext { font-size: 12px; color: var(--text-muted); margin-top: 2px; }
    .md-line { min-height: 1.35em; }
    .md-list-item { padding-left: 16px; text-indent: -12px; }

    .md-code {
      background: var(--bg-code);
      border: 1px solid var(--border-code);
      border-radius: 4px;
      padding: 1px 5px;
      font-family: Consolas, "Cascadia Code", monospace;
      font-size: 12.5px;
      color: var(--text-normal);
    }

    .md-pre {
      margin: 6px 0;
      padding: 10px 12px;
      border-radius: 6px;
      background: var(--bg-code);
      border: 1px solid var(--border-code);
      overflow-x: auto;
      font-family: Consolas, "Cascadia Code", monospace;
      font-size: 12.5px;
      line-height: 1.45;
      color: var(--text-normal);
    }

    .md-pre-lang {
      display: block;
      font-size: 10.5px;
      font-weight: 600;
      text-transform: uppercase;
      color: var(--text-muted);
      margin-bottom: 4px;
      user-select: none;
    }

    .md-quote {
      display: flex;
      gap: 8px;
      margin: 2px 0;
    }

    .md-quote::before {
      content: '';
      width: 3px;
      border-radius: 2px;
      background: var(--text-muted);
      opacity: 0.55;
      flex-shrink: 0;
    }

    .md-spoiler {
      background: #1a1b1e;
      color: transparent;
      border-radius: 3px;
      padding: 0 4px;
      cursor: pointer;
      user-select: none;
      transition: background-color 0.12s ease, color 0.12s ease;
    }

    .md-spoiler.revealed {
      background: rgba(128, 132, 142, 0.22);
      color: inherit;
      user-select: text;
    }

    .md-timestamp {
      background: rgba(128, 132, 142, 0.2);
      border-radius: 3px;
      padding: 0 4px;
      font-size: 13px;
    }

    .md-emoji {
      width: 1.25em;
      height: 1.25em;
      vertical-align: -0.25em;
      object-fit: contain;
    }

    .md-mention {
      background: var(--mention-bg);
      color: var(--mention-text);
      border-radius: 3px;
      padding: 0 3px;
      font-weight: 500;
    }

    .md-link { color: var(--text-link); text-decoration: none; }
    .md-link:hover { text-decoration: underline; }

    .v2-sep { width: 100%; border: none; border-top: 1px solid var(--border-card); margin: 2px 0; }
    .v2-sep.large { margin: 8px 0; }
    .v2-sep.invisible { border-top-color: transparent; }

    .v2-section { width: 100%; display: flex; justify-content: space-between; align-items: center; gap: 16px; }
    .v2-section-content { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; }

    /* Collapsible (type 24) */
    .v2-collapsible {
      width: 100%;
      max-width: 520px;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .v2-collapsible-item {
      border-radius: 6px;
      border: 1px solid var(--border-card);
      background: var(--bg-tabs);
      overflow: hidden;
    }

    .v2-collapsible-header {
      width: 100%;
      padding: 10px 12px;
      border: none;
      background: transparent;
      color: var(--text-strong);
      font-family: inherit;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      cursor: pointer;
      text-align: left;
    }

    .v2-collapsible-header:hover {
      background: rgba(128, 132, 142, 0.1);
    }

    .v2-collapsible-title-wrap {
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-width: 0;
    }

    .v2-collapsible-title {
      font-size: 14px;
      font-weight: 600;
      color: var(--text-strong);
      word-break: break-word;
    }

    .v2-collapsible-desc {
      font-size: 12px;
      color: var(--text-muted);
      word-break: break-word;
    }

    .v2-collapsible-chevron {
      flex-shrink: 0;
      color: var(--text-muted);
      transition: transform 0.15s ease;
    }

    .v2-collapsible-item.open .v2-collapsible-chevron {
      transform: rotate(180deg);
    }

    .v2-collapsible-body {
      display: none;
      padding: 10px 12px 12px;
      border-top: 1px solid var(--border-header);
      flex-direction: column;
      gap: 8px;
    }

    .v2-collapsible-item.open .v2-collapsible-body {
      display: flex;
    }

    /* OverflowMenu (type 25) & MenuActionItem (type 26) */
    .v2-overflow-wrap {
      position: relative;
      display: inline-flex;
    }

    .v2-overflow-trigger {
      min-width: 38px;
      padding: 0 10px;
    }

    .v2-overflow-popover {
      display: none;
      position: absolute;
      top: calc(100% + 6px);
      left: 0;
      min-width: 220px;
      max-width: 300px;
      z-index: 30;
      border-radius: 8px;
      border: 1px solid var(--border-card);
      background: var(--bg-panel);
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.32);
      padding: 6px;
      flex-direction: column;
      gap: 4px;
    }

    .v2-section .v2-overflow-popover {
      left: auto;
      right: 0;
    }

    .v2-overflow-wrap.open .v2-overflow-popover {
      display: flex;
    }

    .v2-overflow-group {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .v2-overflow-group-label {
      padding: 4px 8px 2px;
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--text-muted);
    }

    .v2-overflow-sep {
      height: 1px;
      background: var(--border-header);
      margin: 4px 4px;
    }

    .v2-overflow-item {
      width: 100%;
      padding: 7px 8px;
      border: none;
      border-radius: 5px;
      background: transparent;
      color: var(--text-normal);
      font-family: inherit;
      font-size: 13.5px;
      text-decoration: none;
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 8px;
      cursor: pointer;
      text-align: left;
    }

    .v2-overflow-item:hover:not(:disabled) {
      background: rgba(88, 101, 242, 0.2);
      color: var(--text-strong);
    }

    .v2-overflow-item.style-2 {
      color: #f27c7f;
    }

    html[data-theme="light"] .v2-overflow-item.style-2 {
      color: #da373c;
    }

    .v2-overflow-item.style-2:hover:not(:disabled) {
      background: rgba(218, 55, 60, 0.18);
      color: #ff9a9d;
    }

    html[data-theme="light"] .v2-overflow-item.style-2:hover:not(:disabled) {
      color: #a12023;
    }

    .v2-overflow-item:disabled {
      opacity: 0.45;
      cursor: not-allowed;
    }

    .v2-overflow-item-main {
      display: flex;
      align-items: flex-start;
      gap: 7px;
      min-width: 0;
    }

    .v2-overflow-item-label {
      font-weight: 500;
      word-break: break-word;
    }

    .v2-overflow-item-desc {
      font-size: 11.5px;
      color: var(--text-muted);
      word-break: break-word;
    }

    /* Select Menus (types 3, 5, 6, 7, 8) */
    .dc-select-wrap {
      position: relative;
      width: min(400px, 100%);
    }

    .dc-select-trigger {
      width: 100%;
      min-height: 40px;
      padding: 8px 12px;
      border-radius: 6px;
      border: 1px solid var(--border-input);
      background: var(--bg-input);
      color: var(--text-normal);
      font-family: inherit;
      font-size: 14px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      cursor: pointer;
      text-align: left;
    }

    .dc-select-trigger:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }

    .dc-select-placeholder {
      color: var(--text-muted);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .dc-select-menu {
      display: none;
      margin-top: 4px;
      border-radius: 6px;
      border: 1px solid var(--border-card);
      background: var(--bg-panel);
      padding: 4px;
      flex-direction: column;
      gap: 2px;
    }

    .dc-select-wrap.open .dc-select-menu {
      display: flex;
    }

    .dc-select-option {
      padding: 7px 10px;
      border-radius: 4px;
      display: flex;
      align-items: flex-start;
      gap: 8px;
      cursor: pointer;
    }

    .dc-select-option:hover {
      background: rgba(128, 132, 142, 0.16);
    }

    .dc-select-opt-label {
      font-size: 13.5px;
      font-weight: 600;
      color: var(--text-strong);
    }

    .dc-select-opt-desc {
      font-size: 12px;
      color: var(--text-muted);
    }

    /* MediaGallery (type 12) */
    .v2-gallery {
      display: grid;
      gap: 6px;
      width: 100%;
      max-width: 520px;
    }

    .v2-gallery.cols-1 { grid-template-columns: 1fr; }
    .v2-gallery.cols-2 { grid-template-columns: repeat(2, 1fr); }
    .v2-gallery.cols-3 { grid-template-columns: repeat(3, 1fr); }

    .v2-gallery-item {
      position: relative;
      border-radius: 6px;
      overflow: hidden;
      border: 1px solid var(--border-card);
      background: var(--bg-code);
      aspect-ratio: 16 / 10;
    }

    .v2-gallery-item img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }

    .v2-gallery-item.spoiler img {
      filter: blur(22px);
      cursor: pointer;
      transition: filter 0.15s ease;
    }

    .v2-gallery-item.spoiler.revealed img {
      filter: none;
    }

    .v2-gallery-caption {
      position: absolute;
      left: 0;
      right: 0;
      bottom: 0;
      padding: 4px 8px;
      font-size: 11.5px;
      background: rgba(0, 0, 0, 0.65);
      color: #ffffff;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    /* Discord Modal Preview & Label (type 18) & ColorPicker (type 28) */
    .dc-modal {
      width: min(440px, 100%);
      border-radius: 8px;
      background: var(--bg-card);
      border: 1px solid var(--border-card);
      overflow: hidden;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.24);
    }

    .dc-modal-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 14px 16px;
      border-bottom: 1px solid var(--border-header);
    }

    .dc-modal-title {
      font-size: 16px;
      font-weight: 700;
      color: var(--text-strong);
      word-break: break-word;
    }

    .dc-modal-badge {
      font-size: 10px;
      font-weight: 700;
      padding: 2px 6px;
      border-radius: 4px;
      background: rgba(88, 101, 242, 0.24);
      color: var(--mention-text);
      letter-spacing: 0.04em;
      flex-shrink: 0;
    }

    .dc-modal-body {
      padding: 14px 16px;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .dc-text-input-field,
    .dc-label-field {
      display: flex;
      flex-direction: column;
      gap: 6px;
      width: 100%;
    }

    .dc-text-input-label,
    .dc-label-title {
      font-size: 12px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.03em;
      color: var(--text-muted);
    }

    .dc-label-desc {
      font-size: 12px;
      color: var(--text-muted);
      margin-top: -2px;
    }

    .dc-text-input-req {
      color: #da373c;
      margin-left: 3px;
    }

    .dc-text-input,
    .dc-textarea {
      width: 100%;
      border-radius: 5px;
      border: 1px solid var(--border-input);
      background: var(--bg-input);
      color: var(--text-strong);
      font-family: inherit;
      font-size: 14px;
      padding: 9px 10px;
      outline: none;
    }

    .dc-text-input:focus,
    .dc-textarea:focus {
      border-color: var(--accent-default);
    }

    .dc-textarea {
      min-height: 88px;
      resize: vertical;
    }

    .dc-color-picker {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      padding: 7px 10px;
      border-radius: 6px;
      border: 1px solid var(--border-input);
      background: var(--bg-input);
      width: fit-content;
      min-width: 180px;
    }

    .dc-color-swatch {
      width: 30px;
      height: 30px;
      padding: 0;
      border: none;
      border-radius: 5px;
      background: transparent;
      cursor: pointer;
    }

    .dc-color-hex {
      font-family: Consolas, "Cascadia Code", monospace;
      font-size: 13px;
      font-weight: 600;
      color: var(--text-strong);
      text-transform: uppercase;
    }

    .dc-modal-footer {
      display: flex;
      justify-content: flex-end;
      align-items: center;
      gap: 10px;
      padding: 12px 16px;
      background: var(--bg-tabs);
      border-top: 1px solid var(--border-header);
    }

    .action-row { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 2px; width: 100%; }

    .dc-btn {
      height: 36px;
      padding: 0 16px;
      border-radius: 8px;
      border: 1px solid transparent;
      font-family: inherit;
      font-size: 14px;
      font-weight: 500;
      color: #ffffff;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 7px;
      transition: background-color 0.12s ease;
    }

    .dc-btn.style-1 { background: var(--btn-primary); }
    .dc-btn.style-1:hover:not(:disabled) { background: var(--btn-primary-hover); }
    .dc-btn.style-2, .dc-btn.style-5 { background: var(--btn-secondary); border-color: var(--btn-secondary-border); }
    .dc-btn.style-2:hover:not(:disabled), .dc-btn.style-5:hover:not(:disabled) { background: var(--btn-secondary-hover); }
    .dc-btn.style-3 { background: var(--btn-success); }
    .dc-btn.style-3:hover:not(:disabled) { background: var(--btn-success-hover); }
    .dc-btn.style-4 { background: var(--btn-danger); }
    .dc-btn.style-4:hover:not(:disabled) { background: var(--btn-danger-hover); }
    .dc-btn.style-6 { background: var(--btn-premium); border-color: rgba(255, 255, 255, 0.16); }
    .dc-btn.style-6:hover:not(:disabled) { background: var(--btn-premium-hover); }
    .dc-btn:disabled { opacity: 0.45; cursor: not-allowed; }
    .link-icon { opacity: 0.85; margin-left: 2px; }

    .empty {
      margin: 20px 16px;
      padding: 24px 18px;
      text-align: center;
      color: var(--text-muted);
      background: var(--bg-card);
      border: 1px dashed var(--border-card);
      border-radius: 8px;
      font-size: 13.5px;
    }

    .input-wrap { flex-shrink: 0; padding: 0 16px 16px; background: var(--bg-chat); }

    .input-box {
      height: 44px;
      border-radius: 8px;
      background: var(--bg-input);
      border: 1px solid var(--border-input);
      padding: 0 14px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      color: var(--text-muted);
      font-size: 14px;
      user-select: none;
    }

    .input-left { display: flex; align-items: center; gap: 12px; min-width: 0; }
    .input-placeholder { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; opacity: 0.75; }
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
      <button class="icon-btn" id="varToggle" title="Simulador de Variáveis e Placeholders" aria-label="Simulador de Variáveis">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M8 3H7a2 2 0 0 0-2 2v5a2 2 0 0 1-2 2 2 2 0 0 1 2 2v5c0 1.1.9 2 2 2h1"/>
          <path d="M16 21h1a2 2 0 0 0 2-2v-5c0-1.1.9-2 2-2a2 2 0 0 1-2-2V5a2 2 0 0 0-2-2h-1"/>
        </svg>
        <span class="var-indicator" id="varIndicator"></span>
      </button>
      <button class="icon-btn" id="mentionToggle" title="Alternar destaque de menção" aria-label="Alternar destaque de menção">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="4"/>
          <path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8"/>
        </svg>
      </button>
      <button class="icon-btn" id="themeToggle" title="Mudar para modo claro" aria-label="Alternar modo claro e escuro"></button>
    </div>
  </header>

  <nav class="file-tabs" id="fileTabs" aria-label="Arquivos monitorados"></nav>

  <div class="workspace-body dock-top" id="workspaceBody">
    <section class="var-drawer" id="varDrawer" aria-label="Simulador de Variáveis">
      <div class="var-drawer-head">
        <div class="var-drawer-title">
          <span id="varDrawerTitleText">Simulador de Variáveis</span>
          <span class="var-drawer-sub" id="varDrawerSub">0 detectadas</span>
        </div>
        <div class="dock-switch" id="dockSwitch" role="group" aria-label="Posição do simulador">
          <button class="dock-btn" data-dock="left" title="Exibir na lateral esquerda (vertical)" aria-label="Esquerda">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
              <rect x="1.75" y="1.75" width="12.5" height="12.5" rx="2" stroke="currentColor" stroke-width="1.5"/>
              <path d="M2 3.5C2 2.67 2.67 2 3.5 2H6.5V14H3.5C2.67 14 2 13.33 2 12.5V3.5Z" fill="currentColor"/>
            </svg>
            <span class="btn-label">Esquerda</span>
          </button>
          <button class="dock-btn" data-dock="right" title="Exibir na lateral direita (vertical)" aria-label="Direita">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
              <rect x="1.75" y="1.75" width="12.5" height="12.5" rx="2" stroke="currentColor" stroke-width="1.5"/>
              <path d="M9.5 2H12.5C13.33 2 14 2.67 14 3.5V12.5C14 13.33 13.33 14 12.5 14H9.5V2Z" fill="currentColor"/>
            </svg>
            <span class="btn-label">Direita</span>
          </button>
          <button class="dock-btn active" data-dock="top" title="Exibir no topo (horizontal)" aria-label="Topo">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
              <rect x="1.75" y="1.75" width="12.5" height="12.5" rx="2" stroke="currentColor" stroke-width="1.5"/>
              <path d="M2 3.5C2 2.67 2.67 2 3.5 2H12.5C13.33 2 14 2.67 14 3.5V6.5H2V3.5Z" fill="currentColor"/>
            </svg>
            <span class="btn-label">Topo</span>
          </button>
        </div>
      </div>

      <div class="var-actions">
        <button class="mini-btn primary" id="aiFillBtn" title="Preenche as variáveis com IA usando o modelo nativo do VS Code (vscode.lm)" aria-label="Preencher com IA"></button>
        <button class="mini-btn" id="autoFillBtn" title="Preenche instantaneamente com exemplos locais (offline)" aria-label="Preencher exemplos">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
          </svg>
          <span class="btn-label" id="autoFillLabel">Preencher exemplos</span>
        </button>
        <button class="mini-btn" id="clearVarsBtn" title="Limpa todos os valores simulados" aria-label="Limpar">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M3 6h18"/>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/>
            <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
          </svg>
          <span class="btn-label" id="clearVarsLabel">Limpar</span>
        </button>
        <button class="mini-btn" id="loadPresetBtn" style="display:none" title="Carrega .discord-preview.json do workspace" aria-label="Carregar .json">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
          </svg>
          <span class="btn-label" id="loadPresetLabel">Carregar .json</span>
        </button>
        <button class="mini-btn" id="savePresetBtn" title="Salva os valores atuais em .discord-preview.json" aria-label="Salvar .json">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/>
            <polyline points="17 21 17 13 7 13 7 21"/>
            <polyline points="7 3 7 8 15 8"/>
          </svg>
          <span class="btn-label" id="savePresetLabel">Salvar .json</span>
        </button>
      </div>

      <div class="var-grid" id="varGrid"></div>

      <div class="var-add-row" id="varAddRow">
        <input class="var-input" id="newVarKey" type="text" placeholder="Nova variável (ex.: user.name)" />
        <input class="var-input" id="newVarVal" type="text" placeholder="Valor simulado (ex.: Kallum)" />
        <button class="mini-btn" id="addCustomVarBtn" title="Adicionar variável personalizada">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <line x1="12" y1="5" x2="12" y2="19"/>
            <line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          <span id="addCustomVarLabel">Adicionar</span>
        </button>
      </div>
    </section>

    <div class="var-resizer" id="varResizer" title="Arraste para redimensionar (duplo clique para restaurar)"></div>

    <div class="preview-pane" id="previewPane">
      <div class="sub-bar" id="subBar"></div>
      <div class="issues" id="issues"></div>

      <main class="chat-scroll" id="stage">
        <div class="empty">Abra um arquivo suportado (.ts, .js, .py, .go, .cs, .java, .rs, .lua, .php, .kt, .cpp, .json, .yaml) para visualizar aqui.</div>
      </main>

      <footer class="input-wrap">
        <div class="input-box">
          <div class="input-left">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm5 11h-4v4h-2v-4H7v-2h4V7h2v4h4v2z"/>
            </svg>
            <span class="input-placeholder" id="inputPlaceholder">Conversar em #preview-ui</span>
          </div>
        </div>
      </footer>
    </div>
  </div>

  <script nonce="${nonce}">
    const vscode = acquireVsCodeApi();
    const I18N = ${serializedI18n};

    const workspaceBodyEl = document.getElementById('workspaceBody');
    const stageEl = document.getElementById('stage');
    const issuesEl = document.getElementById('issues');
    const fileTabsEl = document.getElementById('fileTabs');
    const subBarEl = document.getElementById('subBar');
    const channelNameEl = document.getElementById('channelName');
    const inputPlaceholderEl = document.getElementById('inputPlaceholder');
    const mentionBtn = document.getElementById('mentionToggle');
    const themeBtn = document.getElementById('themeToggle');
    const varToggleBtn = document.getElementById('varToggle');
    const varIndicatorEl = document.getElementById('varIndicator');
    const varDrawerEl = document.getElementById('varDrawer');
    const varResizerEl = document.getElementById('varResizer');
    const dockSwitchEl = document.getElementById('dockSwitch');
    const varDrawerTitleTextEl = document.getElementById('varDrawerTitleText');
    const varDrawerSubEl = document.getElementById('varDrawerSub');
    const varGridEl = document.getElementById('varGrid');
    const varAddRowEl = document.getElementById('varAddRow');
    const aiFillBtn = document.getElementById('aiFillBtn');
    const autoFillBtn = document.getElementById('autoFillBtn');
    const autoFillLabelEl = document.getElementById('autoFillLabel');
    const clearVarsBtn = document.getElementById('clearVarsBtn');
    const clearVarsLabelEl = document.getElementById('clearVarsLabel');
    const savePresetBtn = document.getElementById('savePresetBtn');
    const savePresetLabelEl = document.getElementById('savePresetLabel');
    const loadPresetBtn = document.getElementById('loadPresetBtn');
    const loadPresetLabelEl = document.getElementById('loadPresetLabel');
    const newVarKeyEl = document.getElementById('newVarKey');
    const newVarValEl = document.getElementById('newVarVal');
    const addCustomVarBtn = document.getElementById('addCustomVarBtn');
    const addCustomVarLabelEl = document.getElementById('addCustomVarLabel');

    const SPARKLES_SVG =
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/>' +
        '<path d="M20 3v4M22 5h-4"/>' +
      '</svg>';

    const SPINNER_SVG =
      '<svg class="spin" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">' +
        '<path d="M21 12a9 9 0 1 1-6.219-8.56"/>' +
      '</svg>';

    const SUN_SVG =
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
        '<circle cx="12" cy="12" r="4"/>' +
        '<path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>' +
      '</svg>';

    const MOON_SVG =
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>' +
      '</svg>';

    const LAYERS_SVG =
      '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
        '<polygon points="12 2 2 7 12 12 22 7 12 2"/>' +
        '<polyline points="2 17 12 22 22 17"/>' +
        '<polyline points="2 12 12 17 22 12"/>' +
      '</svg>';

    const FILE_TAB_SVG =
      '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/>' +
        '<polyline points="14 2 14 8 20 8"/>' +
      '</svg>';

    const PLUS_SVG =
      '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' +
        '<line x1="12" y1="5" x2="12" y2="19"/>' +
        '<line x1="5" y1="12" x2="19" y2="12"/>' +
      '</svg>';

    const CLOSE_SVG =
      '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' +
        '<line x1="18" y1="6" x2="6" y2="18"/>' +
        '<line x1="6" y1="6" x2="18" y2="18"/>' +
      '</svg>';

    const CODE_LINE_SVG =
      '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
        '<polyline points="16 18 22 12 16 6"/>' +
        '<polyline points="8 6 2 12 8 18"/>' +
      '</svg>';

    const COPY_SVG =
      '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
        '<rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>' +
        '<path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>' +
      '</svg>';

    const FOCUS_SVG =
      '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
        '<circle cx="12" cy="12" r="3"/>' +
        '<path d="M3 7V5a2 2 0 0 1 2-2h2"/>' +
        '<path d="M17 3h2a2 2 0 0 1 2 2v2"/>' +
        '<path d="M21 17v2a2 2 0 0 1-2 2h-2"/>' +
        '<path d="M7 21H5a2 2 0 0 1-2-2v-2"/>' +
      '</svg>';

    const OPEN_PREVIEW_SVG =
      '<svg width="14" height="14" viewBox="0 0 16 16" fill="none">' +
        '<rect x="8.5" y="2" width="5.5" height="12" rx="1" stroke="currentColor" stroke-width="1.35"/>' +
        '<path d="M8.5 2H3C2.45 2 2 2.45 2 3V6.5" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/>' +
        '<circle cx="4.5" cy="10" r="2.2" stroke="currentColor" stroke-width="1.35"/>' +
        '<path d="M6.1 11.6L7.5 13" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/>' +
      '</svg>';

    const LIST_ALL_SVG =
      '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
        '<rect x="3" y="3" width="7" height="7" rx="1"/>' +
        '<rect x="14" y="3" width="7" height="7" rx="1"/>' +
        '<rect x="14" y="14" width="7" height="7" rx="1"/>' +
        '<rect x="3" y="14" width="7" height="7" rx="1"/>' +
      '</svg>';

    const OVERFLOW_DOTS_SVG =
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">' +
        '<circle cx="5" cy="12" r="2"/>' +
        '<circle cx="12" cy="12" r="2"/>' +
        '<circle cx="19" cy="12" r="2"/>' +
      '</svg>';

    const PREMIUM_SHOP_SVG =
      '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/>' +
        '<line x1="3" y1="6" x2="21" y2="6"/>' +
        '<path d="M16 10a4 4 0 0 1-8 0"/>' +
      '</svg>';

    const CHEVRON_SVG =
      '<svg class="v2-collapsible-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
        '<polyline points="6 9 12 15 18 9"/>' +
      '</svg>';

    const LINK_EXT_SVG =
      '<svg class="link-icon" width="14" height="14" viewBox="0 0 24 24" fill="currentColor">' +
        '<path d="M19 19H5V5h7V3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14c1.1 0 2-.9 2-2v-7h-2v7zM14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3h-7z"/>' +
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

    const DEFAULT_DRAWER_HEIGHT = 240;
    const DEFAULT_DRAWER_WIDTH = 260;

    const savedUi = vscode.getState() || {};
    let uiPrefs = {
      theme: savedUi.theme === 'light' || savedUi.theme === 'dark' ? savedUi.theme : null,
      dockMode: ['top', 'left', 'right'].includes(savedUi.dockMode) ? savedUi.dockMode : 'top',
      drawerHeight: typeof savedUi.drawerHeight === 'number' ? savedUi.drawerHeight : DEFAULT_DRAWER_HEIGHT,
      drawerWidth: typeof savedUi.drawerWidth === 'number' ? savedUi.drawerWidth : DEFAULT_DRAWER_WIDTH,
    };

    let isMentionHighlighted = false;
    let isVarDrawerOpen = false;
    let isAiFilling = false;
    let viewMode = 'single';
    let filterQuery = '';
    let lastVarSignature = '';
    let lastDefaultThemeSetting = null;
    let syncTimer = null;
    let localVariables = {};
    let workspaceState = {
      activeUri: null,
      focusedMessageId: null,
      variables: {},
      hasPresetFile: false,
      files: [],
      settings: {
        botName: 'Discord UI Bot',
        botAvatarUrl: '',
        defaultTheme: 'auto',
        enableCodeLens: true,
      },
      locale: 'pt-br',
    };

    function t(key) {
      const loc = workspaceState.locale === 'en' ? 'en' : 'pt-br';
      return (I18N[loc] && I18N[loc][key]) || I18N['pt-br'][key] || key;
    }

    function getDateLocale() {
      return workspaceState.locale === 'en' ? 'en-US' : 'pt-BR';
    }

    function resolveActiveTheme() {
      if (uiPrefs.theme === 'light' || uiPrefs.theme === 'dark') {
        return uiPrefs.theme;
      }
      const setting = workspaceState.settings?.defaultTheme || 'auto';
      if (setting === 'light' || setting === 'dark') return setting;
      return document.body.classList.contains('vscode-light') ? 'light' : 'dark';
    }

    function persistUiPrefs() {
      vscode.setState(uiPrefs);
    }

    function applyLayoutPrefs() {
      document.documentElement.dataset.theme = resolveActiveTheme();
      document.documentElement.style.setProperty('--drawer-height', uiPrefs.drawerHeight + 'px');
      document.documentElement.style.setProperty('--drawer-width', uiPrefs.drawerWidth + 'px');

      workspaceBodyEl.classList.remove('dock-top', 'dock-left', 'dock-right');
      workspaceBodyEl.classList.add('dock-' + uiPrefs.dockMode);

      dockSwitchEl.querySelectorAll('.dock-btn').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.dock === uiPrefs.dockMode);
      });
    }

    function applyStaticLocaleTexts() {
      varDrawerTitleTextEl.textContent = t('varSimulator');
      autoFillLabelEl.textContent = t('autoFill');
      clearVarsLabelEl.textContent = t('clear');
      loadPresetLabelEl.textContent = t('loadPreset');
      savePresetLabelEl.textContent = t('savePreset');
      addCustomVarLabelEl.textContent = t('addTab');
      renderAiButton();
    }

    function renderAiButton() {
      aiFillBtn.classList.toggle('loading', isAiFilling);
      if (isAiFilling) {
        aiFillBtn.innerHTML = SPINNER_SVG + '<span class="btn-label">' + escapeHtml(t('aiGenerating')) + '</span>';
        aiFillBtn.title = t('aiGenerating');
      } else {
        aiFillBtn.innerHTML = SPARKLES_SVG + '<span class="btn-label">' + escapeHtml(t('aiFill')) + '</span>';
        aiFillBtn.title = t('aiFill');
      }
    }

    function setAiLoading(loading) {
      isAiFilling = Boolean(loading);
      renderAiButton();
      updateVarToggleStyle();
    }

    function updateThemeButton() {
      const isDark = document.documentElement.dataset.theme === 'dark';
      themeBtn.innerHTML = isDark ? SUN_SVG : MOON_SVG;
      themeBtn.title = isDark ? 'Mudar para modo claro' : 'Mudar para modo escuro';
    }

    applyLayoutPrefs();
    updateThemeButton();
    applyStaticLocaleTexts();

    themeBtn.addEventListener('click', () => {
      const current = resolveActiveTheme();
      uiPrefs.theme = current === 'dark' ? 'light' : 'dark';
      applyLayoutPrefs();
      updateThemeButton();
      persistUiPrefs();
    });

    dockSwitchEl.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-dock]');
      if (!btn) return;
      uiPrefs.dockMode = btn.dataset.dock;
      applyLayoutPrefs();
      persistUiPrefs();
    });

    let dragState = null;

    varResizerEl.addEventListener('pointerdown', (event) => {
      if (event.button !== 0) return;
      event.preventDefault();
      varResizerEl.setPointerCapture(event.pointerId);
      varResizerEl.classList.add('dragging');

      const rect = varDrawerEl.getBoundingClientRect();
      const isTop = uiPrefs.dockMode === 'top';
      document.body.classList.add(isTop ? 'resizing-v' : 'resizing-h');

      dragState = {
        pointerId: event.pointerId,
        mode: uiPrefs.dockMode,
        startX: event.clientX,
        startY: event.clientY,
        startSize: isTop ? rect.height : rect.width,
      };
    });

    varResizerEl.addEventListener('pointermove', (event) => {
      if (!dragState || event.pointerId !== dragState.pointerId) return;

      if (dragState.mode === 'top') {
        const maxH = Math.max(150, workspaceBodyEl.clientHeight - 120);
        const nextH = Math.round(Math.max(110, Math.min(maxH, dragState.startSize + (event.clientY - dragState.startY))));
        uiPrefs.drawerHeight = nextH;
        document.documentElement.style.setProperty('--drawer-height', nextH + 'px');
      } else {
        const deltaX = dragState.mode === 'left'
          ? event.clientX - dragState.startX
          : dragState.startX - event.clientX;
        const maxW = Math.max(220, workspaceBodyEl.clientWidth - 200);
        const nextW = Math.round(Math.max(190, Math.min(maxW, dragState.startSize + deltaX)));
        uiPrefs.drawerWidth = nextW;
        document.documentElement.style.setProperty('--drawer-width', nextW + 'px');
      }
    });

    function finishResize(event) {
      if (!dragState || event.pointerId !== dragState.pointerId) return;
      try { varResizerEl.releasePointerCapture(event.pointerId); } catch {}
      varResizerEl.classList.remove('dragging');
      document.body.classList.remove('resizing-v', 'resizing-h');
      dragState = null;
      persistUiPrefs();
    }

    varResizerEl.addEventListener('pointerup', finishResize);
    varResizerEl.addEventListener('pointercancel', finishResize);

    varResizerEl.addEventListener('dblclick', () => {
      if (uiPrefs.dockMode === 'top') {
        uiPrefs.drawerHeight = DEFAULT_DRAWER_HEIGHT;
      } else {
        uiPrefs.drawerWidth = DEFAULT_DRAWER_WIDTH;
      }
      applyLayoutPrefs();
      persistUiPrefs();
    });

    mentionBtn.addEventListener('click', () => {
      isMentionHighlighted = !isMentionHighlighted;
      mentionBtn.classList.toggle('active', isMentionHighlighted);
      stageEl.querySelectorAll('.message').forEach((el) => {
        el.classList.toggle('mentioned', isMentionHighlighted);
      });
    });

    varToggleBtn.addEventListener('click', () => {
      isVarDrawerOpen = !isVarDrawerOpen;
      varDrawerEl.classList.toggle('open', isVarDrawerOpen);
      updateVarToggleStyle();
    });

    function escapeHtml(str) {
      return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    function decodeEntities(str) {
      return String(str ?? '')
        .replace(/&quot;/g, '"')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&amp;/g, '&');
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

    function smartMockValue(key) {
      const k = String(key || '').toLowerCase();
      if (k.includes('mention')) return '@Kallum';
      if (k.includes('avatar') || k.includes('icon') || k.includes('thumb') || k.includes('image') || k.includes('img')) {
        return 'https://cdn.discordapp.com/embed/avatars/0.png';
      }
      if (k.includes('url') || k.includes('link') || k.includes('href')) {
        return 'https://discord.com/channels/123456789/987654321/111222333';
      }
      if (k.includes('cor') || k.includes('color') || k.includes('colour')) return '#5865f2';
      if (k.includes('nota') || k.includes('star') || k.includes('estrel') || k.includes('rating') || k.includes('⭐')) {
        return '⭐⭐⭐⭐⭐ (5/5)';
      }
      if (/(user|usuario|author|member|guild|channel|server|role|sku)\\.?id/.test(k)) return '847291038472910384';
      if (k.includes('ticket') || k.includes('pedido') || k.includes('t_id') || k.includes('item_id') || k.endsWith('_id') || k === 'id') {
        return '1042';
      }
      if (k.includes('alert') || k.includes('warn') || k.includes('count') || k.includes('qtd') || k.includes('max')) {
        return '2';
      }
      if (k.includes('data') || k.includes('date') || k.includes('hora') || k.includes('time') || k.includes('_em') || k.includes('atualizado') || k.includes('fechado')) {
        return formatNow();
      }
      if (k.includes('price') || k.includes('preco') || k.includes('valor') || k.includes('total')) return 'R$ 49,90';
      if (k.includes('status') || k.includes('estado')) return '🟢 Ativo';
      if (k.includes('motivo') || k.includes('reason') || k.includes('context')) return 'Atendimento concluído com sucesso';
      if (k.includes('topico') || k.includes('topic') || k.includes('titulo') || k.includes('title') || k.includes('assunto')) {
        return 'Configuração do Servidor';
      }
      if (k.includes('key') || k.includes('chave') || k.includes('code') || k.includes('codigo')) return 'PRO-2026-9999';
      if (k.includes('staff') || k.includes('admin') || k.includes('mod') || k.includes('autor') || k.includes('author') || k.includes('user') || k.includes('usuario') || k.includes('nome') || k.includes('name') || k.includes('tag')) {
        return 'Kallum';
      }
      return 'Exemplo';
    }

    function pushVariablesToHost(immediate) {
      clearTimeout(syncTimer);
      const send = () => {
        vscode.postMessage({ type: 'updateVariables', variables: { ...localVariables } });
      };
      if (immediate) send();
      else syncTimer = setTimeout(send, 120);
    }

    function getTargetFiles() {
      const files = workspaceState.files || [];
      if (!files.length) return [];
      if (viewMode === 'all') return files;
      return [files.find((f) => f.uri === workspaceState.activeUri) || files[0]];
    }

    function getFocusedMessage(targetFiles) {
      if (viewMode !== 'single' || targetFiles.length !== 1 || !workspaceState.focusedMessageId) {
        return null;
      }
      return (targetFiles[0].preview.messages || []).find(
        (m) => m.id === workspaceState.focusedMessageId
      ) || null;
    }

    function getVisiblePlaceholderKeys() {
      const targetFiles = getTargetFiles();
      const focusedMsg = getFocusedMessage(targetFiles);

      if (focusedMsg) {
        const detected = Array.isArray(focusedMsg.placeholders) ? focusedMsg.placeholders : [];
        return {
          isFocused: true,
          detected,
          all: detected,
        };
      }

      const detected = new Set();
      for (const file of targetFiles) {
        for (const p of file.preview.placeholders || []) detected.add(p);
      }
      const custom = Object.keys(localVariables).filter(
        (k) => !detected.has(k) && localVariables[k] !== undefined
      );
      return {
        isFocused: false,
        detected: Array.from(detected),
        all: [...Array.from(detected), ...custom],
      };
    }

    function updateVarToggleStyle() {
      const { isFocused, detected, all } = getVisiblePlaceholderKeys();
      const filledCount = all.filter((k) => localVariables[k] && localVariables[k].trim() !== '').length;

      varIndicatorEl.style.display = all.length > 0 ? 'block' : 'none';
      varToggleBtn.classList.toggle('var-active', isVarDrawerOpen || filledCount > 0);
      varToggleBtn.title = all.length > 0
        ? t('varSimulator') + ' (' + filledCount + '/' + all.length + (isFocused ? ' neste bloco)' : ' preenchidas)')
        : (isFocused ? 'Este embed não utiliza variáveis dinâmicas' : t('varSimulator'));
      varDrawerSubEl.textContent =
        detected.length + (isFocused ? ' neste bloco' : ' detectada(s)') + ' • ' + filledCount + ' preenchida(s)';
      clearVarsBtn.title = isFocused
        ? 'Limpa os valores das variáveis deste bloco'
        : 'Limpa todos os valores simulados';
      aiFillBtn.disabled = isAiFilling || all.length === 0;
      autoFillBtn.disabled = all.length === 0;
      loadPresetBtn.style.display = workspaceState.hasPresetFile ? 'inline-flex' : 'none';
      varAddRowEl.style.display = isFocused ? 'none' : 'flex';
    }

    function renderVarDrawer(force) {
      const { isFocused, detected, all } = getVisiblePlaceholderKeys();
      updateVarToggleStyle();

      const signature = (isFocused ? 'focused:' : 'all:') + all.join('||');
      if (!force && signature === lastVarSignature) {
        varGridEl.querySelectorAll('.var-input').forEach((inp) => {
          if (document.activeElement === inp) return;
          const k = inp.dataset.varKey;
          if (k !== undefined) inp.value = localVariables[k] || '';
        });
        return;
      }

      lastVarSignature = signature;
      if (!all.length) {
        varGridEl.innerHTML = isFocused
          ? '<div class="var-empty">Este embed não utiliza variáveis dinâmicas.</div>'
          : '<div class="var-empty">Nenhum placeholder detectado neste arquivo. Você pode adicionar variáveis personalizadas abaixo.</div>';
        return;
      }

      const detectedSet = new Set(detected);
      varGridEl.innerHTML = all.map((key) => {
        const isCustom = !detectedSet.has(key);
        const val = localVariables[key] || '';
        return (
          '<div class="var-field">' +
            '<div class="var-field-top">' +
              '<span class="var-key" title="{' + escapeHtml(key) + '}">{' + escapeHtml(key) + '}</span>' +
              (isCustom
                ? '<button class="var-del" data-del-var="' + escapeHtml(key) + '" title="Remover variável" aria-label="Remover variável">' + CLOSE_SVG + '</button>'
                : '') +
            '</div>' +
            '<input class="var-input" type="text" data-var-key="' + escapeHtml(key) + '" value="' + escapeHtml(val) + '" placeholder="' + escapeHtml(smartMockValue(key)) + '" />' +
          '</div>'
        );
      }).join('');
    }

    varGridEl.addEventListener('input', (event) => {
      const input = event.target.closest('.var-input');
      if (!input) return;
      const key = decodeEntities(input.dataset.varKey || '');
      if (!key) return;
      if (input.value === '') delete localVariables[key];
      else localVariables[key] = input.value;
      updateVarToggleStyle();
      pushVariablesToHost(false);
    });

    varGridEl.addEventListener('click', (event) => {
      const del = event.target.closest('[data-del-var]');
      if (!del) return;
      const key = decodeEntities(del.dataset.delVar || '');
      delete localVariables[key];
      renderVarDrawer(true);
      pushVariablesToHost(true);
    });

    aiFillBtn.addEventListener('click', () => {
      if (isAiFilling) return;
      const { all } = getVisiblePlaceholderKeys();
      if (!all.length) return;
      setAiLoading(true);
      vscode.postMessage({
        type: 'aiFillVariables',
        keys: all,
        viewMode,
      });
    });

    autoFillBtn.addEventListener('click', () => {
      const { all } = getVisiblePlaceholderKeys();
      for (const key of all) {
        if (!localVariables[key]) {
          localVariables[key] = smartMockValue(key);
        }
      }
      renderVarDrawer(true);
      pushVariablesToHost(true);
    });

    clearVarsBtn.addEventListener('click', () => {
      const { isFocused, all } = getVisiblePlaceholderKeys();
      if (isFocused) {
        for (const key of all) {
          delete localVariables[key];
        }
      } else {
        localVariables = {};
      }
      renderVarDrawer(true);
      pushVariablesToHost(true);
    });

    savePresetBtn.addEventListener('click', () => {
      vscode.postMessage({ type: 'savePreset' });
    });

    loadPresetBtn.addEventListener('click', () => {
      vscode.postMessage({ type: 'loadPreset' });
    });

    function addCustomVariable() {
      const rawKey = newVarKeyEl.value.trim().replace(/^\\{|\\}$/g, '');
      const val = newVarValEl.value;
      if (!rawKey) return;
      localVariables[rawKey] = val || smartMockValue(rawKey);
      newVarKeyEl.value = '';
      newVarValEl.value = '';
      renderVarDrawer(true);
      pushVariablesToHost(true);
    }

    addCustomVarBtn.addEventListener('click', addCustomVariable);
    newVarValEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') addCustomVariable();
    });

    function openSimulatorForVar(varKey) {
      isVarDrawerOpen = true;
      varDrawerEl.classList.add('open');
      renderVarDrawer(true);
      const inputs = Array.from(varGridEl.querySelectorAll('.var-input'));
      const target = inputs.find((i) => decodeEntities(i.dataset.varKey || '') === varKey);
      if (target) {
        target.focus();
        target.select();
      } else if (varAddRowEl.style.display !== 'none') {
        newVarKeyEl.value = varKey;
        newVarValEl.focus();
      }
    }

    function formatColor(color) {
      if (typeof color === 'number') return '#' + color.toString(16).padStart(6, '0');
      if (typeof color === 'string' && /^#[0-9a-fA-F]{6}$/.test(color)) return color;
      return '#5865f2';
    }

    function formatDiscordTimestamp(unixSec, style) {
      const date = new Date(Number(unixSec) * 1000);
      if (Number.isNaN(date.getTime())) return '<t:' + unixSec + (style ? ':' + style : '') + '>';
      const loc = getDateLocale();

      if (style === 'R') {
        const diffSec = Math.round((date.getTime() - Date.now()) / 1000);
        const abs = Math.abs(diffSec);
        const rtf = new Intl.RelativeTimeFormat(loc, { numeric: 'auto' });
        if (abs < 60) return rtf.format(diffSec, 'second');
        if (abs < 3600) return rtf.format(Math.round(diffSec / 60), 'minute');
        if (abs < 86400) return rtf.format(Math.round(diffSec / 3600), 'hour');
        return rtf.format(Math.round(diffSec / 86400), 'day');
      }

      const optsMap = {
        t: { hour: '2-digit', minute: '2-digit' },
        T: { hour: '2-digit', minute: '2-digit', second: '2-digit' },
        d: { day: '2-digit', month: '2-digit', year: 'numeric' },
        D: { day: 'numeric', month: 'long', year: 'numeric' },
        f: { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' },
        F: { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' },
      };
      return new Intl.DateTimeFormat(loc, optsMap[style || 'f'] || optsMap.f).format(date);
    }

    function formatInlineMarkdown(escaped) {
      return escaped
        .replace(/&lt;(a?):([a-zA-Z0-9_]+):(\\d{15,22})&gt;/g, (_, anim, name, id) => {
          const ext = anim ? 'gif' : 'webp';
          return '<img class="md-emoji" src="https://cdn.discordapp.com/emojis/' + id + '.' + ext + '?size=48" alt=":' + name + ':" title=":' + name + ':" />';
        })
        .replace(/&lt;t:(\\d{1,13})(?::([tTdDfFR]))?&gt;/g, (_, ts, style) => {
          const formatted = formatDiscordTimestamp(ts, style);
          return '<span class="md-timestamp" title="Unix: ' + ts + '">' + escapeHtml(formatted) + '</span>';
        })
        .replace(/&lt;@!?(\\d{15,22})&gt;/g, '<span class="md-mention">@usuário</span>')
        .replace(/&lt;#(\\d{15,22})&gt;/g, '<span class="md-mention">#canal</span>')
        .replace(/&lt;@&amp;(\\d{15,22})&gt;/g, '<span class="md-mention">@cargo</span>')
        .replace(/\\[([^\\]]+)\\]\\((https?:\\/\\/[^)]+)\\)/g, '<a class="md-link" href="$2" target="_blank" rel="noreferrer">$1</a>')
        .replace(/\`([^\`]+)\`/g, '<code class="md-code">$1</code>')
        .replace(/\\|\\|(.+?)\\|\\|/g, '<span class="md-spoiler" data-action="toggleSpoiler" title="Clique para revelar spoiler">$1</span>')
        .replace(/\\*\\*(.+?)\\*\\*/g, '<strong>$1</strong>')
        .replace(/__(.+?)__/g, '<u>$1</u>')
        .replace(/~~(.+?)~~/g, '<s>$1</s>')
        .replace(/\\*([^*]+)\\*/g, '<em>$1</em>')
        .replace(/(^|\\s)(@[a-zA-Z0-9_.-]+)/g, '$1<span class="md-mention">$2</span>')
        .replace(/\\{([^{}\\n]{1,80})\\}/g, '<span class="var-pill" data-action="editVar" data-var="$1" title="Clique para preencher esta variável">{$1}</span>');
    }

    function renderMarkdown(raw) {
      const str = String(raw ?? '');
      const parts = str.split(/(\`\`\`[a-zA-Z0-9_-]*\\n[\\s\\S]*?\`\`\`)/g);

      return parts.map((part) => {
        const codeMatch = part.match(/^\`\`\`([a-zA-Z0-9_-]*)\\n([\\s\\S]*?)\`\`\`$/);
        if (codeMatch) {
          const lang = codeMatch[1];
          const code = codeMatch[2].replace(/\\n$/, '');
          return (
            '<pre class="md-pre">' +
              (lang ? '<span class="md-pre-lang">' + escapeHtml(lang) + '</span>' : '') +
              '<code>' + escapeHtml(code) + '</code>' +
            '</pre>'
          );
        }

        const lines = escapeHtml(part).split('\\n');
        let inMultiQuote = false;

        return lines.map((line) => {
          if (line.startsWith('&gt;&gt;&gt; ')) {
            inMultiQuote = true;
            return '<div class="md-quote"><div>' + formatInlineMarkdown(line.slice(13)) + '</div></div>';
          }
          if (inMultiQuote) {
            return '<div class="md-quote"><div>' + (formatInlineMarkdown(line) || '&nbsp;') + '</div></div>';
          }
          if (line.startsWith('&gt; ')) {
            return '<div class="md-quote"><div>' + formatInlineMarkdown(line.slice(5)) + '</div></div>';
          }
          if (line.startsWith('### ')) return '<div class="md-h3">' + formatInlineMarkdown(line.slice(4)) + '</div>';
          if (line.startsWith('## ')) return '<div class="md-h2">' + formatInlineMarkdown(line.slice(3)) + '</div>';
          if (line.startsWith('# ')) return '<div class="md-h1">' + formatInlineMarkdown(line.slice(2)) + '</div>';
          if (line.startsWith('-# ')) return '<div class="md-subtext">' + formatInlineMarkdown(line.slice(3)) + '</div>';
          if (/^(\\d+\\.|[-*])\\s+/.test(line)) {
            return '<div class="md-list-item">' + formatInlineMarkdown(line) + '</div>';
          }
          return '<div class="md-line">' + (formatInlineMarkdown(line) || '&nbsp;') + '</div>';
        }).join('');
      }).join('');
    }

    function renderAttachment(file) {
      const isImage = file.url && /^https?:\\/\\//i.test(file.url) && /\\.(png|jpe?g|gif|webp)(\\?.*)?$/i.test(file.url);
      if (isImage) {
        return '<img class="attachment-img" src="' + escapeHtml(file.url) + '" alt="' + escapeHtml(file.name) + '" />';
      }
      const meta = [file.size || 'Anexo', file.spoiler ? 'SPOILER' : ''].filter(Boolean).join(' • ');
      return (
        '<div class="attachment-card">' +
          FILE_SVG +
          '<div class="attachment-info">' +
            '<span class="attachment-name">' + formatInlineMarkdown(escapeHtml(file.name)) + '</span>' +
            '<span class="attachment-meta">' + escapeHtml(meta) + '</span>' +
          '</div>' +
        '</div>'
      );
    }

    function renderEmbed(embed) {
      const color = formatColor(embed.color);

      const author = embed.author?.name
        ? '<div class="embed-author">' +
            (embed.author.icon_url && /^https?:\\/\\//i.test(embed.author.icon_url)
              ? '<img src="' + escapeHtml(embed.author.icon_url) + '" alt="" />'
              : '') +
            '<span>' + formatInlineMarkdown(escapeHtml(embed.author.name)) + '</span>' +
          '</div>'
        : '';

      const titleHtml = embed.title ? formatInlineMarkdown(escapeHtml(embed.title)) : '';
      const hasValidUrl = embed.url && /^https?:\\/\\//i.test(embed.url);
      const title = titleHtml
        ? '<div class="embed-title">' +
            (hasValidUrl ? '<a href="' + escapeHtml(embed.url) + '" target="_blank" rel="noreferrer">' + titleHtml + '</a>' : titleHtml) +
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

      const thumb = embed.thumbnail?.url && /^https?:\\/\\//i.test(embed.thumbnail.url)
        ? '<img class="embed-thumb" src="' + escapeHtml(embed.thumbnail.url) + '" alt="" />'
        : '';

      const image = embed.image?.url && /^https?:\\/\\//i.test(embed.image.url)
        ? '<img class="embed-img" src="' + escapeHtml(embed.image.url) + '" alt="Embed image" />'
        : '';

      const footerParts = [];
      if (embed.footer?.text) footerParts.push(formatInlineMarkdown(escapeHtml(embed.footer.text)));
      if (embed.timestamp) footerParts.push(formatNow());
      const footer = footerParts.length
        ? '<div class="embed-footer">' +
            (embed.footer?.icon_url && /^https?:\\/\\//i.test(embed.footer.icon_url)
              ? '<img src="' + escapeHtml(embed.footer.icon_url) + '" alt="" />'
              : '') +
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

    function renderTextInput(comp) {
      const isParagraph = comp.style === 2;
      const req = comp.required !== false ? '<span class="dc-text-input-req">*</span>' : '';
      const placeholder = escapeHtml(comp.placeholder || '');
      const value = escapeHtml(comp.value || '');
      const label = formatInlineMarkdown(escapeHtml(comp.label || 'Campo'));

      return (
        '<div class="dc-text-input-field">' +
          '<label class="dc-text-input-label">' + label + req + '</label>' +
          (isParagraph
            ? '<textarea class="dc-textarea" placeholder="' + placeholder + '">' + value + '</textarea>'
            : '<input class="dc-text-input" type="text" placeholder="' + placeholder + '" value="' + value + '" />') +
        '</div>'
      );
    }

    function renderColorPicker(comp) {
      const hex = formatColor(comp.default);
      return (
        '<div class="dc-color-picker">' +
          '<input class="dc-color-swatch" type="color" value="' + escapeHtml(hex) + '" data-action="pickColor" />' +
          '<span class="dc-color-hex">' + escapeHtml(hex.toUpperCase()) + '</span>' +
        '</div>'
      );
    }

    function renderModal(modal) {
      const inputsHtml = (modal.components || []).map((row) => {
        if (row.type === 4) return renderTextInput(row);
        if (row.type === 28) return renderColorPicker(row);
        if (row.type === 1) {
          return (row.components || []).map((c) => (c.type === 4 ? renderTextInput(c) : renderComponent(c))).join('');
        }
        return renderComponent(row);
      }).join('');

      return (
        '<div class="dc-modal">' +
          '<div class="dc-modal-header">' +
            '<span class="dc-modal-title">' + formatInlineMarkdown(escapeHtml(modal.title || 'Modal')) + '</span>' +
            '<span class="dc-modal-badge">' + escapeHtml(t('modalTag')) + '</span>' +
          '</div>' +
          '<div class="dc-modal-body">' + inputsHtml + '</div>' +
          '<div class="dc-modal-footer">' +
            '<button class="dc-btn style-2" type="button">' + escapeHtml(t('modalCancel')) + '</button>' +
            '<button class="dc-btn style-1" type="button">' + escapeHtml(t('modalSubmit')) + '</button>' +
          '</div>' +
        '</div>'
      );
    }

    function renderMenuActionItem(item) {
      const style = item.style || 1;
      const emoji = typeof item.emoji === 'string' ? item.emoji : (item.emoji?.name || '');
      const label = formatInlineMarkdown(escapeHtml(item.label || 'Ação'));
      const desc = item.description
        ? '<div class="v2-overflow-item-desc">' + formatInlineMarkdown(escapeHtml(item.description)) + '</div>'
        : '';
      const content =
        '<div class="v2-overflow-item-main">' +
          (emoji ? '<span>' + escapeHtml(emoji) + '</span>' : '') +
          '<div>' +
            '<div class="v2-overflow-item-label">' + label + '</div>' +
            desc +
          '</div>' +
        '</div>' +
        (style === 3 ? LINK_EXT_SVG : '');

      if (style === 3 && item.url && /^https?:\\/\\//i.test(item.url) && !item.disabled) {
        return (
          '<a class="v2-overflow-item style-3" href="' + escapeHtml(item.url) + '" target="_blank" rel="noreferrer" data-action="overflowItemClick">' +
            content +
          '</a>'
        );
      }

      return (
        '<button class="v2-overflow-item style-' + style + '" type="button" data-action="overflowItemClick"' + (item.disabled ? ' disabled' : '') + '>' +
          content +
        '</button>'
      );
    }

    function renderComponent(comp) {
      if (!comp || typeof comp.type !== 'number') return '';

      if (comp.type === 1) {
        return '<div class="action-row">' + (comp.components || []).map(renderComponent).join('') + '</div>';
      }

      if (comp.type === 2) {
        const style = comp.style || 1;
        const disabled = comp.disabled ? 'disabled' : '';
        if (style === 6) {
          const skuText = comp.sku_id ? 'SKU ' + escapeHtml(comp.sku_id) : 'Premium';
          return (
            '<button class="dc-btn style-6" type="button" ' + disabled + ' title="Botão Premium (SKU)">' +
              PREMIUM_SHOP_SVG +
              '<span>' + skuText + '</span>' +
            '</button>'
          );
        }
        const emoji = typeof comp.emoji === 'string' ? comp.emoji : (comp.emoji?.name || '');
        const label = formatInlineMarkdown(escapeHtml(comp.label || ''));
        const linkSvg = style === 5 ? LINK_EXT_SVG : '';
        return (
          '<button class="dc-btn style-' + style + '" type="button" ' + disabled + '>' +
            (emoji ? '<span>' + escapeHtml(emoji) + '</span>' : '') +
            '<span>' + label + '</span>' +
            linkSvg +
          '</button>'
        );
      }

      if ([3, 5, 6, 7, 8].includes(comp.type)) {
        const defaultPlaceholders = {
          3: 'Selecione uma opção...',
          5: 'Selecione um usuário...',
          6: 'Selecione um cargo...',
          7: 'Selecione um usuário ou cargo...',
          8: 'Selecione um canal...',
        };
        const placeholder = comp.placeholder || defaultPlaceholders[comp.type];
        const options = Array.isArray(comp.options) ? comp.options : [];
        const disabled = comp.disabled ? 'disabled' : '';
        const chevronSvg = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"/></svg>';

        const optionsHtml = options.length
          ? options.map((opt) => {
              const emoji = typeof opt.emoji === 'string' ? opt.emoji : (opt.emoji?.name || '');
              return (
                '<div class="dc-select-option" data-action="pickSelectOption" data-label="' + escapeHtml(opt.label || '') + '">' +
                  (emoji ? '<span>' + escapeHtml(emoji) + '</span>' : '') +
                  '<div>' +
                    '<div class="dc-select-opt-label">' + formatInlineMarkdown(escapeHtml(opt.label || '')) + '</div>' +
                    (opt.description ? '<div class="dc-select-opt-desc">' + formatInlineMarkdown(escapeHtml(opt.description)) + '</div>' : '') +
                  '</div>' +
                '</div>'
              );
            }).join('')
          : '<div class="dc-select-option"><div class="dc-select-opt-desc">Opções carregadas dinamicamente pelo Discord</div></div>';

        return (
          '<div class="dc-select-wrap">' +
            '<button class="dc-select-trigger" type="button" data-action="toggleSelect" ' + disabled + '>' +
              '<span class="dc-select-placeholder">' + formatInlineMarkdown(escapeHtml(placeholder)) + '</span>' +
              chevronSvg +
            '</button>' +
            '<div class="dc-select-menu">' + optionsHtml + '</div>' +
          '</div>'
        );
      }

      if (comp.type === 4) {
        return renderTextInput(comp);
      }

      if (comp.type === 9) {
        const left = (comp.components || []).map(renderComponent).join('');
        const right = comp.accessory ? renderComponent(comp.accessory) : '';
        return '<div class="v2-section"><div class="v2-section-content">' + left + '</div><div>' + right + '</div></div>';
      }

      if (comp.type === 10) {
        return '<div class="v2-text">' + renderMarkdown(comp.content || '') + '</div>';
      }

      if (comp.type === 11 && comp.media?.url && /^https?:\\/\\//i.test(comp.media.url)) {
        const sizeCls = typeof comp.size === 'number' && comp.size >= 0 && comp.size <= 4 ? ' size-' + comp.size : '';
        const spoilerCls = comp.spoiler ? ' spoiler' : '';
        const spoilerAttr = comp.spoiler ? ' data-action="toggleSpoiler" title="Clique para revelar thumbnail"' : '';
        return '<img class="embed-thumb' + sizeCls + spoilerCls + '" src="' + escapeHtml(comp.media.url) + '" alt="' + escapeHtml(comp.description || '') + '"' + spoilerAttr + ' />';
      }

      if (comp.type === 12 && Array.isArray(comp.items) && comp.items.length) {
        const cols = comp.items.length === 1 ? 'cols-1' : comp.items.length === 2 ? 'cols-2' : 'cols-3';
        const itemsHtml = comp.items.map((item) => {
          const url = item.media?.url || '';
          const isSpoiler = Boolean(item.spoiler);
          return (
            '<div class="v2-gallery-item' + (isSpoiler ? ' spoiler' : '') + '"' + (isSpoiler ? ' data-action="toggleSpoiler" title="Clique para revelar mídia"' : '') + '>' +
              (/^https?:\\/\\//i.test(url) ? '<img src="' + escapeHtml(url) + '" alt="' + escapeHtml(item.description || '') + '" />' : '') +
              (item.description ? '<div class="v2-gallery-caption">' + escapeHtml(item.description) + '</div>' : '') +
            '</div>'
          );
        }).join('');
        return '<div class="v2-gallery ' + cols + '">' + itemsHtml + '</div>';
      }

      if (comp.type === 13 && comp.file?.url) {
        const name = comp.file.url.replace(/^attachment:\\/\\//i, '').split(/[\\\\/]/).pop() || 'arquivo';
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

      if (comp.type === 18) {
        const inner = comp.component
          ? (comp.component.type === 4
              ? renderTextInput(comp.component)
              : comp.component.type === 28
                ? renderColorPicker(comp.component)
                : renderComponent(comp.component))
          : '';
        const isReq = comp.component && comp.component.required === true;
        return (
          '<div class="dc-label-field">' +
            (comp.label
              ? '<div class="dc-label-title">' + formatInlineMarkdown(escapeHtml(comp.label)) + (isReq ? '<span class="dc-text-input-req">*</span>' : '') + '</div>'
              : '') +
            (comp.description ? '<div class="dc-label-desc">' + formatInlineMarkdown(escapeHtml(comp.description)) + '</div>' : '') +
            inner +
          '</div>'
        );
      }

      if (comp.type === 24 && Array.isArray(comp.items)) {
        const itemsHtml = comp.items.map((item) => {
          const isOpen = Boolean(item.expanded);
          const bodyHtml = (item.components || []).map(renderComponent).join('');
          return (
            '<div class="v2-collapsible-item' + (isOpen ? ' open' : '') + '">' +
              '<button class="v2-collapsible-header" type="button" data-action="toggleCollapsible">' +
                '<div class="v2-collapsible-title-wrap">' +
                  '<span class="v2-collapsible-title">' + formatInlineMarkdown(escapeHtml(item.label || 'Detalhes')) + '</span>' +
                  (item.description ? '<span class="v2-collapsible-desc">' + formatInlineMarkdown(escapeHtml(item.description)) + '</span>' : '') +
                '</div>' +
                CHEVRON_SVG +
              '</button>' +
              '<div class="v2-collapsible-body">' + bodyHtml + '</div>' +
            '</div>'
          );
        }).join('');
        return '<div class="v2-collapsible">' + itemsHtml + '</div>';
      }

      if (comp.type === 25) {
        const groups = Array.isArray(comp.groups) ? comp.groups : [];
        const groupsHtml = groups
          .map((group, idx) => {
            const labelHtml = group.label
              ? '<div class="v2-overflow-group-label">' + formatInlineMarkdown(escapeHtml(group.label)) + '</div>'
              : '';
            const itemsHtml = (group.components || []).map(renderMenuActionItem).join('');
            return (
              (idx > 0 ? '<div class="v2-overflow-sep"></div>' : '') +
              '<div class="v2-overflow-group">' + labelHtml + itemsHtml + '</div>'
            );
          })
          .join('');

        return (
          '<div class="v2-overflow-wrap">' +
            '<button class="dc-btn style-2 v2-overflow-trigger" type="button" data-action="toggleOverflow" title="Mais ações"' + (comp.disabled ? ' disabled' : '') + '>' +
              OVERFLOW_DOTS_SVG +
            '</button>' +
            '<div class="v2-overflow-popover">' +
              (groupsHtml || '<div class="v2-overflow-item-desc" style="padding:6px 8px;">Sem ações configuradas</div>') +
            '</div>' +
          '</div>'
        );
      }

      if (comp.type === 26) {
        return renderMenuActionItem(comp);
      }

      if (comp.type === 28) {
        return renderColorPicker(comp);
      }

      return '';
    }

    function buildDiscordJsonPayload(msg) {
      if (
        msg.modals &&
        msg.modals.length === 1 &&
        !(msg.embeds && msg.embeds.length) &&
        !(msg.components && msg.components.length) &&
        !msg.content
      ) {
        return JSON.stringify(msg.modals[0], null, 2);
      }
      const out = {};
      if (msg.content) out.content = msg.content;
      const hasV2 = (msg.components || []).some((c) => [9, 10, 11, 12, 13, 14, 17, 24, 25, 26].includes(c.type));
      if (hasV2) out.flags = 32768;
      if (msg.embeds && msg.embeds.length) out.embeds = msg.embeds;
      if (msg.components && msg.components.length) out.components = msg.components;
      if (msg.modals && msg.modals.length) out.modals = msg.modals;
      return JSON.stringify(out, null, 2);
    }

    function renderMessageCard(file, msg, index, showMetaHeader, showFocusButton) {
      const mentionClass = isMentionHighlighted ? ' mentioned' : '';
      const botName = workspaceState.settings?.botName || 'Discord UI Bot';
      const avatarUrl = workspaceState.settings?.botAvatarUrl || '';
      const avatarHtml = /^https?:\\/\\//i.test(avatarUrl)
        ? '<img src="' + escapeHtml(avatarUrl) + '" alt="" />'
        : BOT_AVATAR_SVG;

      const metaHtml = showMetaHeader
        ? '<div class="block-meta">' +
            '<div class="block-meta-left">' +
              '<span class="block-index">#' + (index + 1) + '</span>' +
              '<span class="block-label" title="' + escapeHtml(msg.label) + '">' + escapeHtml(msg.label) + '</span>' +
            '</div>' +
            '<div class="block-meta-right">' +
              '<button class="line-badge" data-action="revealLine" data-uri="' + escapeHtml(file.uri) + '" data-line="' + msg.line + '" title="Ir para a linha ' + msg.line + ' no editor">' +
                CODE_LINE_SVG +
                '<span>' + escapeHtml(file.fileName) + ':' + msg.line + '</span>' +
              '</button>' +
              '<button class="mini-btn" data-action="copyJson" data-uri="' + escapeHtml(file.uri) + '" data-id="' + escapeHtml(msg.id) + '" title="' + escapeHtml(t('copyJson')) + '">' +
                COPY_SVG +
                '<span>' + escapeHtml(t('copyJson')) + '</span>' +
              '</button>' +
              (showFocusButton
                ? '<button class="mini-btn" data-action="focus" data-id="' + escapeHtml(msg.id) + '" title="Ver apenas este bloco">' +
                    FOCUS_SVG +
                    '<span>' + escapeHtml(t('focus')) + '</span>' +
                  '</button>'
                : '') +
            '</div>' +
          '</div>'
        : '';

      const contentHtml = msg.content ? '<div class="msg-content">' + renderMarkdown(msg.content) + '</div>' : '';
      const attachmentsHtml = (msg.files || []).length
        ? '<div class="attachment-list">' + msg.files.map(renderAttachment).join('') + '</div>'
        : '';

      const stackHtml = [
        ...(msg.embeds || []).map(renderEmbed),
        ...(msg.components || []).map(renderComponent),
        ...(msg.modals || []).map(renderModal),
        attachmentsHtml,
      ].filter(Boolean).join('');

      return (
        '<div class="block-card">' +
          metaHtml +
          '<div class="message' + mentionClass + '">' +
            '<div class="avatar">' + avatarHtml + '</div>' +
            '<div class="msg-header">' +
              '<span class="username">' + escapeHtml(botName) + '</span>' +
              '<span class="app-badge">APP</span>' +
              '<span class="timestamp">' + formatNow() + '</span>' +
            '</div>' +
            contentHtml +
            (stackHtml ? '<div class="msg-stack">' + stackHtml + '</div>' : '') +
          '</div>' +
        '</div>'
      );
    }

    function renderSubBar(targetFiles) {
      const focusedId = workspaceState.focusedMessageId;

      if (viewMode === 'single' && targetFiles.length === 1) {
        const file = targetFiles[0];
        const msgs = file.preview.messages || [];

        if (focusedId) {
          const found = msgs.find((m) => m.id === focusedId);
          if (found) {
            subBarEl.classList.add('visible');
            subBarEl.innerHTML =
              '<div class="focus-info">' +
                '<span class="focus-tag" title="Visualização individual" aria-label="Visualização individual">' + OPEN_PREVIEW_SVG + '</span>' +
                '<span class="focus-title">' + escapeHtml(found.label) + '</span>' +
              '</div>' +
              '<div class="block-meta-right">' +
                '<button class="line-badge" data-action="revealLine" data-uri="' + escapeHtml(file.uri) + '" data-line="' + found.line + '" title="Ir para a linha ' + found.line + ' no editor">' +
                  CODE_LINE_SVG +
                  '<span>' + escapeHtml(t('line')) + ' ' + found.line + '</span>' +
                '</button>' +
                '<button class="mini-btn" data-action="copyJson" data-uri="' + escapeHtml(file.uri) + '" data-id="' + escapeHtml(found.id) + '" title="' + escapeHtml(t('copyJson')) + '">' +
                  COPY_SVG +
                  '<span>' + escapeHtml(t('copyJson')) + '</span>' +
                '</button>' +
                '<button class="mini-btn" data-action="clearFocus" title="Exibir todos os blocos do arquivo">' +
                  LIST_ALL_SVG +
                  '<span>' + escapeHtml(t('viewAll')) + ' (' + msgs.length + ')</span>' +
                '</button>' +
              '</div>';
            return;
          }
        }

        if (msgs.length > 1) {
          subBarEl.classList.add('visible');
          if (!subBarEl.querySelector('.filter-input')) {
            subBarEl.innerHTML =
              '<input class="filter-input" type="text" placeholder="Filtrar ' + msgs.length + ' blocos por título, variável ou linha..." value="' + escapeHtml(filterQuery) + '" />';
          } else {
            const inp = subBarEl.querySelector('.filter-input');
            inp.placeholder = 'Filtrar ' + msgs.length + ' blocos por título, variável ou linha...';
          }
          return;
        }
      }

      subBarEl.classList.remove('visible');
      subBarEl.innerHTML = '';
    }

    function renderWorkspace() {
      applyStaticLocaleTexts();

      const files = workspaceState.files || [];
      if (files.length <= 1 && viewMode === 'all') viewMode = 'single';

      const tabsHtml = [];
      if (files.length > 1) {
        tabsHtml.push(
          '<button class="file-tab ' + (viewMode === 'all' ? 'active' : '') + '" data-action="viewAll" title="Exibir todos os arquivos monitorados">' +
            LAYERS_SVG +
            '<span>' + escapeHtml(t('allTabs')) + '</span>' +
            '<span class="tab-count">' + files.length + '</span>' +
          '</button>'
        );
      }

      for (const file of files) {
        const isActive = viewMode === 'single' && file.uri === workspaceState.activeUri;
        const count = (file.preview.messages || []).length;
        tabsHtml.push(
          '<div class="file-tab ' + (isActive ? 'active' : '') + '" data-action="select" data-uri="' + escapeHtml(file.uri) + '" title="' + escapeHtml(file.relativePath) + ' (duplo clique para abrir)">' +
            FILE_TAB_SVG +
            '<span>' + escapeHtml(file.fileName) + '</span>' +
            (count > 0 ? '<span class="tab-count">' + count + '</span>' : '') +
            (files.length > 1
              ? '<button class="tab-close" data-action="remove" data-uri="' + escapeHtml(file.uri) + '" title="Remover arquivo" aria-label="Remover arquivo">' + CLOSE_SVG + '</button>'
              : '') +
          '</div>'
        );
      }

      tabsHtml.push(
        '<button class="add-file-btn" data-action="addFiles" title="Adicionar arquivos do workspace">' +
          PLUS_SVG +
          '<span>' + escapeHtml(t('addTab')) + '</span>' +
        '</button>'
      );
      fileTabsEl.innerHTML = tabsHtml.join('');

      if (!files.length) {
        channelNameEl.textContent = 'preview-ui';
        inputPlaceholderEl.textContent = t('chatPlaceholderPrefix') + 'preview-ui';
        issuesEl.innerHTML = '';
        subBarEl.classList.remove('visible');
        renderVarDrawer(false);
        stageEl.innerHTML = '<div class="empty">' + escapeHtml(t('emptyFile')) + '</div>';
        return;
      }

      const targetFiles = getTargetFiles();

      if (viewMode === 'all') {
        channelNameEl.textContent = 'todos-os-arquivos (' + files.length + ')';
        inputPlaceholderEl.textContent = t('viewingAllPrefix') + ' ' + files.length;
      } else {
        const slug = toChannelSlug(targetFiles[0].fileName);
        channelNameEl.textContent = slug;
        inputPlaceholderEl.textContent = t('chatPlaceholderPrefix') + slug;
      }

      renderVarDrawer(false);
      renderSubBar(targetFiles);

      const issueRows = [];
      for (const file of targetFiles) {
        for (const issue of file.preview.issues || []) {
          const prefix = viewMode === 'all' ? '[' + file.fileName + '] ' : '';
          issueRows.push('<div class="issue ' + issue.severity + '">' + escapeHtml(prefix + issue.message) + '</div>');
        }
      }
      issuesEl.innerHTML = issueRows.join('');

      const sections = [];
      const q = filterQuery.trim().toLowerCase();

      for (const file of targetFiles) {
        const allMsgs = file.preview.messages || [];

        if (viewMode === 'all') {
          sections.push(
            '<div class="file-divider">' +
              '<span class="file-divider-link" data-action="open" data-uri="' + escapeHtml(file.uri) + '" title="Abrir arquivo no editor">' +
                FILE_TAB_SVG +
                '<span>' + escapeHtml(file.relativePath) + '</span>' +
              '</span>' +
            '</div>'
          );
        }

        let msgs = allMsgs;
        if (viewMode === 'single' && workspaceState.focusedMessageId) {
          const focused = allMsgs.find((m) => m.id === workspaceState.focusedMessageId);
          if (focused) msgs = [focused];
        } else if (viewMode === 'single' && q) {
          msgs = allMsgs.filter(
            (m) =>
              (m.label || '').toLowerCase().includes(q) ||
              String(m.line).includes(q) ||
              (m.content || '').toLowerCase().includes(q)
          );
        }

        if (!msgs.length) {
          sections.push(
            '<div class="empty">' +
              (q
                ? 'Nenhum bloco encontrado para "' + escapeHtml(filterQuery) + '".'
                : escapeHtml(t('emptyNoBlocks')) + ' ' + escapeHtml(file.fileName) + '.') +
            '</div>'
          );
        } else {
          const isFocused = Boolean(viewMode === 'single' && workspaceState.focusedMessageId && msgs.length === 1);
          const showMeta = !isFocused;
          const showFocusBtn = viewMode === 'single' && allMsgs.length > 1;
          sections.push(
            msgs
              .map((msg) => {
                const origIndex = allMsgs.indexOf(msg);
                return renderMessageCard(file, msg, origIndex, showMeta, showFocusBtn);
              })
              .join('')
          );
        }
      }

      stageEl.innerHTML = sections.join('');
    }

    function dispatchCopyJson(uri, msgId) {
      const file = (workspaceState.files || []).find((f) => f.uri === uri);
      const msg = file?.preview?.messages?.find((m) => m.id === msgId);
      if (msg) {
        vscode.postMessage({ type: 'copyJson', json: buildDiscordJsonPayload(msg) });
      }
    }

    fileTabsEl.addEventListener('click', (event) => {
      const target = event.target.closest('[data-action]');
      if (!target) return;
      const action = target.dataset.action;
      const uri = target.dataset.uri;

      if (action === 'addFiles') {
        vscode.postMessage({ type: 'addFiles' });
      } else if (action === 'viewAll') {
        viewMode = 'all';
        renderWorkspace();
      } else if (action === 'remove' && uri) {
        event.stopPropagation();
        vscode.postMessage({ type: 'removeFile', uri });
      } else if (action === 'select' && uri) {
        viewMode = 'single';
        workspaceState.activeUri = uri;
        workspaceState.focusedMessageId = null;
        vscode.postMessage({ type: 'selectFile', uri });
        renderWorkspace();
      }
    });

    fileTabsEl.addEventListener('dblclick', (event) => {
      const target = event.target.closest('[data-action="select"]');
      if (target?.dataset.uri) vscode.postMessage({ type: 'openFile', uri: target.dataset.uri });
    });

    subBarEl.addEventListener('input', (event) => {
      const inp = event.target.closest('.filter-input');
      if (!inp) return;
      filterQuery = inp.value;
      renderWorkspace();
    });

    subBarEl.addEventListener('click', (event) => {
      const target = event.target.closest('[data-action]');
      if (!target) return;
      if (target.dataset.action === 'clearFocus') {
        workspaceState.focusedMessageId = null;
        vscode.postMessage({ type: 'focusMessage', messageId: null });
        renderWorkspace();
      } else if (target.dataset.action === 'revealLine') {
        vscode.postMessage({
          type: 'revealLine',
          uri: target.dataset.uri,
          line: Number(target.dataset.line),
        });
      } else if (target.dataset.action === 'copyJson') {
        dispatchCopyJson(target.dataset.uri, target.dataset.id);
      }
    });

    stageEl.addEventListener('input', (event) => {
      const target = event.target.closest('[data-action="pickColor"]');
      if (!target) return;
      const wrap = target.closest('.dc-color-picker');
      const hexEl = wrap?.querySelector('.dc-color-hex');
      if (hexEl) {
        hexEl.textContent = String(target.value || '').toUpperCase();
      }
    });

    stageEl.addEventListener('click', (event) => {
      const target = event.target.closest('[data-action]');
      if (!target) {
        stageEl.querySelectorAll('.v2-overflow-wrap.open').forEach((el) => el.classList.remove('open'));
        return;
      }
      const action = target.dataset.action;

      if (action === 'open' && target.dataset.uri) {
        vscode.postMessage({ type: 'openFile', uri: target.dataset.uri });
      } else if (action === 'revealLine' && target.dataset.uri) {
        vscode.postMessage({
          type: 'revealLine',
          uri: target.dataset.uri,
          line: Number(target.dataset.line),
        });
      } else if (action === 'copyJson' && target.dataset.uri && target.dataset.id) {
        dispatchCopyJson(target.dataset.uri, target.dataset.id);
      } else if (action === 'focus' && target.dataset.id) {
        workspaceState.focusedMessageId = target.dataset.id;
        vscode.postMessage({ type: 'focusMessage', messageId: target.dataset.id });
        renderWorkspace();
      } else if (action === 'editVar' && target.dataset.var) {
        openSimulatorForVar(decodeEntities(target.dataset.var));
      } else if (action === 'toggleSpoiler') {
        target.classList.toggle('revealed');
      } else if (action === 'toggleCollapsible') {
        const item = target.closest('.v2-collapsible-item');
        if (item) item.classList.toggle('open');
      } else if (action === 'toggleOverflow') {
        const wrap = target.closest('.v2-overflow-wrap');
        if (wrap) {
          const willOpen = !wrap.classList.contains('open');
          stageEl.querySelectorAll('.v2-overflow-wrap.open').forEach((el) => el.classList.remove('open'));
          if (willOpen) wrap.classList.add('open');
        }
      } else if (action === 'overflowItemClick') {
        const wrap = target.closest('.v2-overflow-wrap');
        if (wrap) wrap.classList.remove('open');
      } else if (action === 'toggleSelect') {
        const wrap = target.closest('.dc-select-wrap');
        if (wrap) wrap.classList.toggle('open');
      } else if (action === 'pickSelectOption') {
        const wrap = target.closest('.dc-select-wrap');
        if (wrap) {
          const labelEl = wrap.querySelector('.dc-select-placeholder');
          if (labelEl) {
            labelEl.textContent = target.dataset.label || '';
            labelEl.style.color = 'var(--text-strong)';
          }
          wrap.classList.remove('open');
        }
      }
    });

    window.addEventListener('message', (event) => {
      const msg = event.data;
      if (msg.type === 'updateWorkspace') {
        workspaceState = msg.payload;
        if (msg.payload.variables) {
          localVariables = { ...msg.payload.variables };
        }
        const incomingDefaultTheme = msg.payload.settings?.defaultTheme || 'auto';
        if (lastDefaultThemeSetting !== null && lastDefaultThemeSetting !== incomingDefaultTheme) {
          uiPrefs.theme = null;
          persistUiPrefs();
        }
        lastDefaultThemeSetting = incomingDefaultTheme;
        applyLayoutPrefs();
        updateThemeButton();
        if (workspaceState.focusedMessageId) {
          viewMode = 'single';
        }
        renderWorkspace();
      } else if (msg.type === 'aiFillState') {
        setAiLoading(msg.loading);
      }
    });
  </script>
</body>
</html>`;
  }
}