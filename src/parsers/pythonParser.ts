/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { DiscordAttachment, DiscordComponent, DiscordEmbed, ParsedPreview } from '../types';
import {
  DraftMessageBlock,
  finalizePreview,
  findMatchingDelimiter,
  isLikelyComponent,
  isLikelyEmbed,
  normalizeAttachment,
  offsetToLine,
  parseColorValue,
  ScanOptions,
  splitTopLevel,
  unquoteString,
} from './shared';

const PY_OPTS: ScanOptions = { hashComments: true, tripleQuotes: true };

const PY_BUTTON_STYLES: Record<string, number> = {
  primary: 1,
  blurple: 1,
  secondary: 2,
  grey: 2,
  gray: 2,
  success: 3,
  green: 3,
  danger: 4,
  red: 4,
  link: 5,
  url: 5,
};

interface PyArgs {
  positional: string[];
  named: Record<string, string>;
}

interface ScopedDecl<T> {
  varName?: string;
  startOffset: number;
  endOffset: number;
  line: number;
  endLine: number;
  value: T;
  used: boolean;
}

function findNearestDecl<T>(decls: ScopedDecl<T>[], varName: string, beforeOffset: number): ScopedDecl<T> | undefined {
  let best: ScopedDecl<T> | undefined;
  for (const d of decls) {
    if (d.varName === varName && d.startOffset < beforeOffset) {
      if (!best || d.startOffset > best.startOffset) {
        best = d;
      }
    }
  }
  return best;
}

function parsePyArgs(inner: string): PyArgs {
  const positional: string[] = [];
  const named: Record<string, string> = {};

  for (const part of splitTopLevel(inner, ',', PY_OPTS)) {
    const eqIdx = findTopLevelEquals(part);
    if (eqIdx !== -1) {
      const key = part.slice(0, eqIdx).trim();
      const val = part.slice(eqIdx + 1).trim();
      named[key] = val;
    } else {
      positional.push(part);
    }
  }
  return { positional, named };
}

function findTopLevelEquals(expr: string): number {
  let paren = 0;
  let brace = 0;
  let bracket = 0;
  for (let i = 0; i < expr.length; i++) {
    const ch = expr[i];
    if (ch === '"' || ch === "'") break;
    if (ch === '(') paren++;
    else if (ch === ')') paren--;
    else if (ch === '{') brace++;
    else if (ch === '}') brace--;
    else if (ch === '[') bracket++;
    else if (ch === ']') bracket--;
    else if (ch === '=' && expr[i + 1] !== '=' && expr[i - 1] !== '!' && paren === 0 && brace === 0 && bracket === 0) {
      return i;
    }
  }
  return -1;
}

function parsePyStringOrPlaceholder(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed || trimmed === 'None') return undefined;
  const unquoted = unquoteString(trimmed);
  if (unquoted !== undefined) return unquoted;
  const compact = trimmed.replace(/\s+/g, ' ');
  return `{${compact.length > 60 ? `${compact.slice(0, 57)}…` : compact}}`;
}

function parsePyBool(raw: string | undefined): boolean | undefined {
  if (!raw) return undefined;
  const s = raw.trim();
  if (s === 'True') return true;
  if (s === 'False') return false;
  return undefined;
}

function parsePyButtonStyle(raw: string | undefined): number {
  if (!raw) return 1;
  const s = raw.trim();
  if (/^\d+$/.test(s)) return Number(s);
  const match = s.match(/\.([a-zA-Z_]+)$/);
  const key = (match ? match[1] : s).toLowerCase();
  return PY_BUTTON_STYLES[key] ?? 1;
}

function parsePyComponent(expr: string, line?: number): DiscordComponent | null {
  const s = expr.trim();
  const ctorMatch = s.match(
    /^(?:[a-zA-Z_][\w.]*\.)?(Container|TextDisplay|Separator|Section|ActionRow|Button|Thumbnail|File)\s*\(/
  );
  if (!ctorMatch) return null;

  const name = ctorMatch[1];
  const openIdx = s.indexOf('(');
  const closeIdx = findMatchingDelimiter(s, openIdx, '(', ')', PY_OPTS);
  if (closeIdx === -1) return null;

  const args = parsePyArgs(s.slice(openIdx + 1, closeIdx));

  if (name === 'TextDisplay') {
    const rawContent = args.named.content ?? args.positional[0];
    return { type: 10, content: parsePyStringOrPlaceholder(rawContent) ?? '', line };
  }

  if (name === 'Separator') {
    const divider = parsePyBool(args.named.divider);
    const spacingRaw = args.named.spacing ?? '';
    const spacing = /large|2/i.test(spacingRaw) ? 2 : 1;
    return { type: 14, divider: divider ?? true, spacing, line };
  }

  if (name === 'Thumbnail') {
    const rawUrl = args.named.media ?? args.named.url ?? args.positional[0];
    const url = rawUrl ? unquoteString(rawUrl) : undefined;
    return url ? { type: 11, media: { url }, line } : { type: 11, line };
  }

  if (name === 'File') {
    const rawUrl = args.named.media ?? args.named.url ?? args.positional[0];
    const url = rawUrl ? unquoteString(rawUrl) : undefined;
    return {
      type: 13,
      file: url ? { url } : undefined,
      spoiler: parsePyBool(args.named.spoiler),
      line,
    };
  }

  if (name === 'Button') {
    const label = args.named.label ? parsePyStringOrPlaceholder(args.named.label) : undefined;
    const emoji = args.named.emoji ? unquoteString(args.named.emoji) : undefined;
    const url = args.named.url ? unquoteString(args.named.url) : undefined;
    const customId = args.named.custom_id ? unquoteString(args.named.custom_id) : undefined;
    const style = url ? 5 : parsePyButtonStyle(args.named.style);
    return {
      type: 2,
      style,
      label,
      emoji,
      url,
      custom_id: customId,
      disabled: parsePyBool(args.named.disabled),
      line,
    };
  }

  if (name === 'ActionRow') {
    const children = args.positional
      .map((c) => parsePyComponent(c))
      .filter((c): c is DiscordComponent => c !== null);
    return { type: 1, components: children, line };
  }

  if (name === 'Section') {
    const children = args.positional
      .map((c) => parsePyComponent(c))
      .filter((c): c is DiscordComponent => c !== null);
    const accessory = args.named.accessory ? parsePyComponent(args.named.accessory) ?? undefined : undefined;
    return { type: 9, components: children, accessory, line };
  }

  if (name === 'Container') {
    const accent = args.named.accent_colour ?? args.named.accent_color;
    const children = args.positional
      .map((c) => parsePyComponent(c))
      .filter((c): c is DiscordComponent => c !== null);
    return {
      type: 17,
      accent_color: accent ? parseColorValue(accent) : undefined,
      spoiler: parsePyBool(args.named.spoiler),
      components: children,
      line,
    };
  }

  return null;
}

function parsePyDict(expr: string): Record<string, unknown> | null {
  const s = expr.trim();
  if (!s.startsWith('{') || !s.endsWith('}')) return null;
  const obj: Record<string, unknown> = {};

  for (const entry of splitTopLevel(s.slice(1, -1), ',', PY_OPTS)) {
    const colonIdx = entry.indexOf(':');
    if (colonIdx === -1) continue;
    const key = unquoteString(entry.slice(0, colonIdx));
    if (!key) continue;
    const val = parsePyLiteral(entry.slice(colonIdx + 1));
    if (val !== undefined) obj[key] = val;
  }

  return obj;
}

function parsePyLiteral(raw: string): unknown {
  const s = raw.trim();
  const str = unquoteString(s);
  if (str !== undefined) return str;
  if (s === 'True') return true;
  if (s === 'False') return false;
  if (/^0[xX][0-9a-fA-F_]+$/.test(s)) return parseInt(s.slice(2).replace(/_/g, ''), 16);
  if (/^\d+$/.test(s)) return Number(s);
  if (s.startsWith('{') && s.endsWith('}')) return parsePyDict(s);
  if (s.startsWith('[') && s.endsWith(']')) {
    return splitTopLevel(s.slice(1, -1), ',', PY_OPTS)
      .map(parsePyLiteral)
      .filter((v) => v !== undefined);
  }
  const color = parseColorValue(s);
  if (color !== undefined) return color;
  return undefined;
}

export function parsePythonDocument(text: string): ParsedPreview {
  const embedDecls: ScopedDecl<DiscordEmbed>[] = [];
  const compDecls: ScopedDecl<DiscordComponent>[] = [];
  const fileDecls: ScopedDecl<DiscordAttachment>[] = [];
  const drafts: DraftMessageBlock[] = [];

  // 1. Coleta todas as declarações discord.Embed(...) mantendo posição exata (evita colisão entre variáveis de mesmo nome)
  const embedRegex = /(?:(\b[a-zA-Z_]\w*)\s*=\s*)?(?:[a-zA-Z_][\w.]*\.)?Embed\s*\(/g;
  let match: RegExpExecArray | null;

  while ((match = embedRegex.exec(text)) !== null) {
    const varName = match[1];
    const openIdx = match.index + match[0].length - 1;
    const closeIdx = findMatchingDelimiter(text, openIdx, '(', ')', PY_OPTS);
    if (closeIdx === -1) continue;

    const line = offsetToLine(text, match.index);
    const endLine = offsetToLine(text, closeIdx);
    const args = parsePyArgs(text.slice(openIdx + 1, closeIdx));
    const embed: DiscordEmbed = { line, label: varName };

    if (args.named.title) embed.title = parsePyStringOrPlaceholder(args.named.title);
    if (args.named.description) embed.description = parsePyStringOrPlaceholder(args.named.description);
    if (args.named.url) embed.url = unquoteString(args.named.url);
    const rawColor = args.named.color ?? args.named.colour;
    if (rawColor) embed.color = parseColorValue(rawColor);
    if (args.named.timestamp) embed.timestamp = new Date().toISOString();

    embedDecls.push({
      varName,
      startOffset: match.index,
      endOffset: closeIdx,
      line,
      endLine,
      value: embed,
      used: false,
    });
  }

  // 2. Aplica mutações (add_field, set_footer, etc.) sempre à declaração mais recente anterior da mesma variável
  const methodRegex = /\b([a-zA-Z_]\w*)\.(add_field|set_footer|set_author|set_image|set_thumbnail)\s*\(/g;
  while ((match = methodRegex.exec(text)) !== null) {
    const decl = findNearestDecl(embedDecls, match[1], match.index);
    if (!decl) continue;

    const method = match[2];
    const openIdx = match.index + match[0].length - 1;
    const closeIdx = findMatchingDelimiter(text, openIdx, '(', ')', PY_OPTS);
    if (closeIdx === -1) continue;

    decl.endLine = Math.max(decl.endLine, offsetToLine(text, closeIdx));
    const args = parsePyArgs(text.slice(openIdx + 1, closeIdx));

    if (method === 'add_field') {
      const name = parsePyStringOrPlaceholder(args.named.name ?? args.positional[0]) ?? '';
      const value = parsePyStringOrPlaceholder(args.named.value ?? args.positional[1]) ?? '';
      const inline = parsePyBool(args.named.inline ?? args.positional[2]);
      decl.value.fields = [...(decl.value.fields ?? []), { name, value, inline }];
    } else if (method === 'set_footer') {
      const footerText = parsePyStringOrPlaceholder(args.named.text ?? args.positional[0]) ?? '';
      const iconUrl = args.named.icon_url ? unquoteString(args.named.icon_url) : undefined;
      decl.value.footer = { text: footerText, icon_url: iconUrl };
    } else if (method === 'set_author') {
      const authorName = parsePyStringOrPlaceholder(args.named.name ?? args.positional[0]) ?? '';
      const iconUrl = args.named.icon_url ? unquoteString(args.named.icon_url) : undefined;
      decl.value.author = { name: authorName, icon_url: iconUrl };
    } else if (method === 'set_image') {
      const url = unquoteString(args.named.url ?? args.positional[0] ?? '');
      if (url) decl.value.image = { url };
    } else if (method === 'set_thumbnail') {
      const url = unquoteString(args.named.url ?? args.positional[0] ?? '');
      if (url) decl.value.thumbnail = { url };
    }
  }

  // 3. Coleta discord.File(...)
  const fileRegex = /(?:(\b[a-zA-Z_]\w*)\s*=\s*)?discord\.File\s*\(/g;
  while ((match = fileRegex.exec(text)) !== null) {
    const varName = match[1];
    const openIdx = match.index + match[0].length - 1;
    const closeIdx = findMatchingDelimiter(text, openIdx, '(', ')', PY_OPTS);
    if (closeIdx === -1) continue;

    const args = parsePyArgs(text.slice(openIdx + 1, closeIdx));
    const fp = unquoteString(args.named.fp ?? args.positional[0] ?? '');
    const filename = unquoteString(args.named.filename ?? args.positional[1] ?? '');
    const att = normalizeAttachment({
      attachment: fp ?? filename ?? 'arquivo',
      name: filename,
      spoiler: parsePyBool(args.named.spoiler),
    });
    if (att) {
      fileDecls.push({
        varName,
        startOffset: match.index,
        endOffset: closeIdx,
        line: offsetToLine(text, match.index),
        endLine: offsetToLine(text, closeIdx),
        value: att,
        used: false,
      });
    }
  }

  // 4. Coleta Components V2 e botões de topo
  const uiRegex = /(?:(\b[a-zA-Z_]\w*)\s*=\s*)?(?:discord\.)?ui\.(Container|ActionRow|Section|TextDisplay|Separator|Button)\s*\(/g;
  let lastEnd = -1;
  while ((match = uiRegex.exec(text)) !== null) {
    if (match.index < lastEnd) continue;
    const varName = match[1];
    const openIdx = match.index + match[0].length - 1;
    const closeIdx = findMatchingDelimiter(text, openIdx, '(', ')', PY_OPTS);
    if (closeIdx === -1) continue;

    const line = offsetToLine(text, match.index);
    const expr = text.slice(match.index + (varName ? match[0].indexOf('ui.') : 0), closeIdx + 1);
    const comp = parsePyComponent(expr, line);
    if (comp) {
      lastEnd = closeIdx;
      compDecls.push({
        varName,
        startOffset: match.index,
        endOffset: closeIdx,
        line,
        endLine: offsetToLine(text, closeIdx),
        value: comp,
        used: false,
      });
    }
  }

  // 5. Coleta decoradores @discord.ui.button(...) individualmente com sua linha
  const decBtnRegex = /@(?:[a-zA-Z_][\w.]*\.)?ui\.button\s*\(/g;
  while ((match = decBtnRegex.exec(text)) !== null) {
    const openIdx = match.index + match[0].length - 1;
    const closeIdx = findMatchingDelimiter(text, openIdx, '(', ')', PY_OPTS);
    if (closeIdx === -1) continue;
    const line = offsetToLine(text, match.index);
    const btn = parsePyComponent(`Button(${text.slice(openIdx + 1, closeIdx)})`, line);
    if (btn) {
      drafts.push({
        line,
        endLine: offsetToLine(text, closeIdx),
        kind: 'component',
        label: btn.label ? `Botão — ${btn.label}` : 'Botão (@ui.button)',
        embeds: [],
        components: [{ type: 1, components: [btn], line }],
        files: [],
      });
    }
  }

  // 6. Coleta chamadas .send(...) / .send_message(...) / .reply(...) vinculando às declarações mais próximas
  const sendRegex = /\.(?:send|send_message|reply|edit_message)\s*\(/g;
  while ((match = sendRegex.exec(text)) !== null) {
    const openIdx = match.index + match[0].length - 1;
    const closeIdx = findMatchingDelimiter(text, openIdx, '(', ')', PY_OPTS);
    if (closeIdx === -1) continue;

    const sendLine = offsetToLine(text, match.index);
    const sendEndLine = offsetToLine(text, closeIdx);
    const args = parsePyArgs(text.slice(openIdx + 1, closeIdx));
    const msgEmbeds: DiscordEmbed[] = [];
    const msgFiles: DiscordAttachment[] = [];
    let primaryEmbedDecl: ScopedDecl<DiscordEmbed> | undefined;

    const content = args.named.content
      ? unquoteString(args.named.content)
      : args.positional[0]
        ? unquoteString(args.positional[0])
        : undefined;

    if (args.named.embed) {
      const refName = args.named.embed.trim();
      const decl = findNearestDecl(embedDecls, refName, match.index);
      if (decl) {
        decl.used = true;
        primaryEmbedDecl = decl;
        msgEmbeds.push(decl.value);
      } else {
        // Verifica se é um Embed(...) inline dentro do send()
        const inlineDecl = embedDecls.find((d) => !d.used && d.startOffset > openIdx && d.endOffset <= closeIdx);
        if (inlineDecl) {
          inlineDecl.used = true;
          primaryEmbedDecl = inlineDecl;
          msgEmbeds.push(inlineDecl.value);
        }
      }
    }

    if (args.named.embeds) {
      const rawList = args.named.embeds.trim();
      if (rawList.startsWith('[') && rawList.endsWith(']')) {
        for (const item of splitTopLevel(rawList.slice(1, -1), ',', PY_OPTS)) {
          const decl = findNearestDecl(embedDecls, item.trim(), match.index);
          if (decl) {
            decl.used = true;
            if (!primaryEmbedDecl) primaryEmbedDecl = decl;
            msgEmbeds.push(decl.value);
          }
        }
      }
    }

    if (args.named.file) {
      const decl = findNearestDecl(fileDecls, args.named.file.trim(), match.index);
      if (decl) {
        decl.used = true;
        msgFiles.push(decl.value);
      }
    }

    if (args.named.files) {
      const rawList = args.named.files.trim();
      if (rawList.startsWith('[') && rawList.endsWith(']')) {
        for (const item of splitTopLevel(rawList.slice(1, -1), ',', PY_OPTS)) {
          const decl = findNearestDecl(fileDecls, item.trim(), match.index);
          if (decl) {
            decl.used = true;
            msgFiles.push(decl.value);
          }
        }
      }
    }

    if (msgEmbeds.length || msgFiles.length) {
      // Se envia 1 único embed declarado logo acima, posiciona o bloco na declaração do embed para facilitar o CodeLens
      const anchorLine = msgEmbeds.length === 1 && primaryEmbedDecl ? primaryEmbedDecl.line : sendLine;
      const anchorEndLine = msgEmbeds.length === 1 && primaryEmbedDecl ? Math.max(primaryEmbedDecl.endLine, sendEndLine) : sendEndLine;

      drafts.push({
        line: anchorLine,
        endLine: anchorEndLine,
        kind: content || msgFiles.length || msgEmbeds.length > 1 ? 'message' : 'embed',
        varName: msgEmbeds.length === 1 ? primaryEmbedDecl?.varName : undefined,
        content,
        embeds: msgEmbeds,
        components: [],
        files: msgFiles,
      });
    }
  }

  // 7. Coleta dicts literais soltos com payload de Embed ou Component V2 como blocos individuais
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '{') {
      const closeIdx = findMatchingDelimiter(text, i, '{', '}', PY_OPTS);
      if (closeIdx === -1) continue;
      const obj = parsePyDict(text.slice(i, closeIdx + 1));
      if (obj) {
        const line = offsetToLine(text, i);
        const endLine = offsetToLine(text, closeIdx);
        if (isLikelyComponent(obj)) {
          obj.line = line;
          drafts.push({
            line,
            endLine,
            kind: 'component',
            embeds: [],
            components: [obj.type === 2 ? { type: 1, components: [obj], line } : obj],
            files: [],
          });
          i = closeIdx;
        } else if (isLikelyEmbed(obj)) {
          obj.line = line;
          drafts.push({
            line,
            endLine,
            kind: 'embed',
            embeds: [obj],
            components: [],
            files: [],
          });
          i = closeIdx;
        }
      }
    }
  }

  // 8. Cada Embed, Component ou File não referenciado vira um bloco individual na sua linha original
  for (const decl of embedDecls) {
    if (decl.used) continue;
    drafts.push({
      line: decl.line,
      endLine: decl.endLine,
      kind: 'embed',
      varName: decl.varName,
      embeds: [decl.value],
      components: [],
      files: [],
    });
  }

  for (const decl of compDecls) {
    if (decl.used) continue;
    const comp = decl.value.type === 2 ? { type: 1, components: [decl.value], line: decl.line } : decl.value;
    drafts.push({
      line: decl.line,
      endLine: decl.endLine,
      kind: 'component',
      varName: decl.varName,
      embeds: [],
      components: [comp],
      files: [],
    });
  }

  for (const decl of fileDecls) {
    if (decl.used) continue;
    drafts.push({
      line: decl.line,
      endLine: decl.endLine,
      kind: 'message',
      varName: decl.varName,
      label: `Arquivo — ${decl.value.name}`,
      embeds: [],
      components: [],
      files: [decl.value],
    });
  }

  return finalizePreview(drafts);
}