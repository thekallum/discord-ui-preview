// src/parsers/pythonParser.ts
import {
  DiscordAttachment,
  DiscordComponent,
  DiscordEmbed,
  DiscordMessageBlock,
  ParsedPreview,
} from '../types';
import {
  deriveBlockLabel,
  finalizePreview,
  findMatchingDelimiter,
  getLineNumber,
  isLikelyComponent,
  isLikelyEmbed,
  normalizeAttachment,
  parseColorValue,
  PrimitiveConst,
  resolveDynamicText,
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

interface PositionedEntry<T> {
  varName: string;
  pos: number;
  line: number;
  data: T;
  used: boolean;
}

function collectPythonConstants(text: string): Map<string, PrimitiveConst> {
  const constants = new Map<string, PrimitiveConst>();
  const lines = text.split('\n');

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const match = trimmed.match(/^([A-Za-z_]\w*)\s*(?::\s*[\w\[\], |]+)?\s*=\s*(.+)$/);
    if (!match) continue;

    const name = match[1];
    const rawVal = match[2].replace(/\s+#.*$/, '').trim();
    const strVal = unquoteString(rawVal);
    if (strVal !== undefined) {
      constants.set(name, strVal);
    } else if (/^0[xX][0-9a-fA-F_]+$/.test(rawVal)) {
      constants.set(name, parseInt(rawVal.slice(2).replace(/_/g, ''), 16));
    } else if (/^-?\d+(?:\.\d+)?$/.test(rawVal)) {
      constants.set(name, Number(rawVal));
    } else if (rawVal === 'True' || rawVal === 'False') {
      constants.set(name, rawVal === 'True');
    }
  }

  return constants;
}

function findNearestBefore<T>(
  list: PositionedEntry<T>[],
  varName: string,
  pos: number
): PositionedEntry<T> | undefined {
  let best: PositionedEntry<T> | undefined;
  for (const item of list) {
    if (item.varName === varName && item.pos < pos) {
      if (!best || item.pos > best.pos) best = item;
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
      named[part.slice(0, eqIdx).trim()] = part.slice(eqIdx + 1).trim();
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
    else if (
      ch === '=' &&
      expr[i + 1] !== '=' &&
      expr[i - 1] !== '!' &&
      paren === 0 &&
      brace === 0 &&
      bracket === 0
    ) {
      return i;
    }
  }
  return -1;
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

function parsePyComponent(expr: string, constants: Map<string, PrimitiveConst>): DiscordComponent | null {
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
    return { type: 10, content: resolveDynamicText(rawContent, constants, PY_OPTS) ?? '' };
  }

  if (name === 'Separator') {
    const divider = parsePyBool(args.named.divider);
    const spacingRaw = args.named.spacing ?? '';
    const spacing = /large|2/i.test(spacingRaw) ? 2 : 1;
    return { type: 14, divider: divider ?? true, spacing };
  }

  if (name === 'Thumbnail') {
    const rawUrl = args.named.media ?? args.named.url ?? args.positional[0];
    const url = resolveDynamicText(rawUrl, constants, PY_OPTS);
    return url ? { type: 11, media: { url } } : { type: 11 };
  }

  if (name === 'File') {
    const rawUrl = args.named.media ?? args.named.url ?? args.positional[0];
    const url = resolveDynamicText(rawUrl, constants, PY_OPTS);
    return { type: 13, file: url ? { url } : undefined, spoiler: parsePyBool(args.named.spoiler) };
  }

  if (name === 'Button') {
    const label = resolveDynamicText(args.named.label, constants, PY_OPTS);
    const emoji = resolveDynamicText(args.named.emoji, constants, PY_OPTS);
    const url = resolveDynamicText(args.named.url, constants, PY_OPTS);
    const customId = resolveDynamicText(args.named.custom_id, constants, PY_OPTS);
    const style = url ? 5 : parsePyButtonStyle(args.named.style);
    return { type: 2, style, label, emoji, url, custom_id: customId, disabled: parsePyBool(args.named.disabled) };
  }

  if (name === 'ActionRow') {
    const children = args.positional
      .map((p) => parsePyComponent(p, constants))
      .filter((c): c is DiscordComponent => c !== null);
    return { type: 1, components: children };
  }

  if (name === 'Section') {
    const children = args.positional
      .map((p) => parsePyComponent(p, constants))
      .filter((c): c is DiscordComponent => c !== null);
    const accessory = args.named.accessory
      ? parsePyComponent(args.named.accessory, constants) ?? undefined
      : undefined;
    return { type: 9, components: children, accessory };
  }

  if (name === 'Container') {
    const accent = args.named.accent_colour ?? args.named.accent_color;
    const children = args.positional
      .map((p) => parsePyComponent(p, constants))
      .filter((c): c is DiscordComponent => c !== null);
    return {
      type: 17,
      accent_color: accent ? parseColorValue(accent, constants) : undefined,
      spoiler: parsePyBool(args.named.spoiler),
      components: children,
    };
  }

  return null;
}

function parsePyDict(expr: string, constants: Map<string, PrimitiveConst>): Record<string, unknown> | null {
  const s = expr.trim();
  if (!s.startsWith('{') || !s.endsWith('}')) return null;
  const obj: Record<string, unknown> = {};

  for (const entry of splitTopLevel(s.slice(1, -1), ',', PY_OPTS)) {
    const colonIdx = entry.indexOf(':');
    if (colonIdx === -1) continue;
    const key = unquoteString(entry.slice(0, colonIdx));
    if (!key) continue;
    const val = parsePyLiteral(entry.slice(colonIdx + 1), constants);
    if (val !== undefined) obj[key] = val;
  }

  return obj;
}

function parsePyLiteral(raw: string, constants: Map<string, PrimitiveConst>): unknown {
  const s = raw.trim();
  if (s === 'True') return true;
  if (s === 'False') return false;
  if (/^0[xX][0-9a-fA-F_]+$/.test(s)) return parseInt(s.slice(2).replace(/_/g, ''), 16);
  if (/^\d+$/.test(s)) return Number(s);
  if (s.startsWith('{') && s.endsWith('}')) return parsePyDict(s, constants);
  if (s.startsWith('[') && s.endsWith(']')) {
    return splitTopLevel(s.slice(1, -1), ',', PY_OPTS)
      .map((item) => parsePyLiteral(item, constants))
      .filter((v) => v !== undefined);
  }
  const str = resolveDynamicText(s, constants, PY_OPTS);
  if (str !== undefined) return str;
  return parseColorValue(s, constants);
}

export function parsePythonDocument(text: string): ParsedPreview {
  const constants = collectPythonConstants(text);
  const embedDecls: PositionedEntry<DiscordEmbed>[] = [];
  const componentDecls: PositionedEntry<DiscordComponent>[] = [];
  const fileDecls: PositionedEntry<DiscordAttachment>[] = [];
  const messages: DiscordMessageBlock[] = [];
  let seq = 1;

  // 1. Coleta discord.Embed(...) / Embed(...) preservando posição de cada declaração
  const embedRegex = /(?:(\b[a-zA-Z_]\w*)\s*=\s*)?(?:[a-zA-Z_][\w.]*\.)?Embed\s*\(/g;
  let match: RegExpExecArray | null;

  while ((match = embedRegex.exec(text)) !== null) {
    const varName = match[1];
    const openIdx = match.index + match[0].length - 1;
    const closeIdx = findMatchingDelimiter(text, openIdx, '(', ')', PY_OPTS);
    if (closeIdx === -1) continue;

    const line = getLineNumber(text, match.index);
    const args = parsePyArgs(text.slice(openIdx + 1, closeIdx));
    const embed: DiscordEmbed = {};
    if (args.named.title) embed.title = resolveDynamicText(args.named.title, constants, PY_OPTS);
    if (args.named.description) embed.description = resolveDynamicText(args.named.description, constants, PY_OPTS);
    if (args.named.url) embed.url = resolveDynamicText(args.named.url, constants, PY_OPTS);
    const rawColor = args.named.color ?? args.named.colour;
    if (rawColor) embed.color = parseColorValue(rawColor, constants);
    if (args.named.timestamp) embed.timestamp = new Date().toISOString();

    if (varName) {
      embedDecls.push({ varName, pos: match.index, line, data: embed, used: false });
    } else {
      const block = { embeds: [embed], components: [], files: [] };
      messages.push({
        id: `py-embed-${line}-${seq}`,
        label: deriveBlockLabel(block, undefined, seq++),
        line,
        ...block,
      });
    }
  }

  // 2. Aplica mutações na declaração mais recente anterior daquela variável
  const methodRegex = /\b([a-zA-Z_]\w*)\.(add_field|set_footer|set_author|set_image|set_thumbnail)\s*\(/g;
  while ((match = methodRegex.exec(text)) !== null) {
    const entry = findNearestBefore(embedDecls, match[1], match.index);
    if (!entry) continue;

    const method = match[2];
    const openIdx = match.index + match[0].length - 1;
    const closeIdx = findMatchingDelimiter(text, openIdx, '(', ')', PY_OPTS);
    if (closeIdx === -1) continue;

    const args = parsePyArgs(text.slice(openIdx + 1, closeIdx));

    if (method === 'add_field') {
      const name = resolveDynamicText(args.named.name ?? args.positional[0], constants, PY_OPTS) ?? '';
      const value = resolveDynamicText(args.named.value ?? args.positional[1], constants, PY_OPTS) ?? '';
      const inline = parsePyBool(args.named.inline ?? args.positional[2]);
      entry.data.fields = [...(entry.data.fields ?? []), { name, value, inline }];
    } else if (method === 'set_footer') {
      const footerText = resolveDynamicText(args.named.text ?? args.positional[0], constants, PY_OPTS) ?? '';
      const iconUrl = resolveDynamicText(args.named.icon_url, constants, PY_OPTS);
      entry.data.footer = { text: footerText, icon_url: iconUrl };
    } else if (method === 'set_author') {
      const authorName = resolveDynamicText(args.named.name ?? args.positional[0], constants, PY_OPTS) ?? '';
      const iconUrl = resolveDynamicText(args.named.icon_url, constants, PY_OPTS);
      entry.data.author = { name: authorName, icon_url: iconUrl };
    } else if (method === 'set_image') {
      const url = resolveDynamicText(args.named.url ?? args.positional[0], constants, PY_OPTS);
      if (url) entry.data.image = { url };
    } else if (method === 'set_thumbnail') {
      const url = resolveDynamicText(args.named.url ?? args.positional[0], constants, PY_OPTS);
      if (url) entry.data.thumbnail = { url };
    }
  }

  // 3. Coleta discord.File(...)
  const fileRegex = /(?:(\b[a-zA-Z_]\w*)\s*=\s*)?discord\.File\s*\(/g;
  while ((match = fileRegex.exec(text)) !== null) {
    const varName = match[1];
    const openIdx = match.index + match[0].length - 1;
    const closeIdx = findMatchingDelimiter(text, openIdx, '(', ')', PY_OPTS);
    if (closeIdx === -1) continue;

    const line = getLineNumber(text, match.index);
    const args = parsePyArgs(text.slice(openIdx + 1, closeIdx));
    const fp = resolveDynamicText(args.named.fp ?? args.positional[0], constants, PY_OPTS);
    const filename = resolveDynamicText(args.named.filename ?? args.positional[1], constants, PY_OPTS);
    const att = normalizeAttachment({
      attachment: fp ?? filename ?? 'arquivo',
      name: filename,
      spoiler: parsePyBool(args.named.spoiler),
    });
    if (att) {
      if (varName) {
        fileDecls.push({ varName, pos: match.index, line, data: att, used: false });
      } else {
        const block = { embeds: [], components: [], files: [att] };
        messages.push({
          id: `py-file-${line}-${seq}`,
          label: deriveBlockLabel(block, undefined, seq++),
          line,
          ...block,
        });
      }
    }
  }

  // 4. Coleta Components V2 e botões
  const uiRegex =
    /(?:(\b[a-zA-Z_]\w*)\s*=\s*)?(?:discord\.)?ui\.(Container|ActionRow|Section|TextDisplay|Separator|Button)\s*\(/g;
  let lastEnd = -1;
  while ((match = uiRegex.exec(text)) !== null) {
    if (match.index < lastEnd) continue;
    const varName = match[1];
    const openIdx = match.index + match[0].length - 1;
    const closeIdx = findMatchingDelimiter(text, openIdx, '(', ')', PY_OPTS);
    if (closeIdx === -1) continue;

    const line = getLineNumber(text, match.index);
    const expr = text.slice(match.index + (varName ? match[0].indexOf('ui.') : 0), closeIdx + 1);
    const comp = parsePyComponent(expr, constants);
    if (comp) {
      lastEnd = closeIdx;
      if (varName) {
        componentDecls.push({ varName, pos: match.index, line, data: comp, used: false });
      } else {
        const normalized = comp.type === 2 ? { type: 1, components: [comp] } : comp;
        const block = { embeds: [], components: [normalized], files: [] };
        messages.push({
          id: `py-comp-${line}-${seq}`,
          label: deriveBlockLabel(block, undefined, seq++),
          line,
          ...block,
        });
      }
    }
  }

  // 5. Coleta decoradores @discord.ui.button(...)
  const decBtnRegex = /@(?:[a-zA-Z_][\w.]*\.)?ui\.button\s*\(/g;
  const decoratorButtons: Array<{ line: number; btn: DiscordComponent }> = [];
  while ((match = decBtnRegex.exec(text)) !== null) {
    const openIdx = match.index + match[0].length - 1;
    const closeIdx = findMatchingDelimiter(text, openIdx, '(', ')', PY_OPTS);
    if (closeIdx === -1) continue;
    const btn = parsePyComponent(`Button(${text.slice(openIdx + 1, closeIdx)})`, constants);
    if (btn) decoratorButtons.push({ line: getLineNumber(text, match.index), btn });
  }
  for (let i = 0; i < decoratorButtons.length; i += 5) {
    const chunk = decoratorButtons.slice(i, i + 5);
    const line = chunk[0].line;
    const block = { embeds: [], components: [{ type: 1, components: chunk.map((c) => c.btn) }], files: [] };
    messages.push({
      id: `py-decbtn-${line}-${seq}`,
      label: `Botões (View) #${seq++}`,
      line,
      ...block,
    });
  }

  // 6. Coleta chamadas .send(...) / .send_message(...) vinculando às variáveis mais próximas anteriores
  const sendRegex = /\.(?:send|send_message|reply|edit_message)\s*\(/g;
  while ((match = sendRegex.exec(text)) !== null) {
    const openIdx = match.index + match[0].length - 1;
    const closeIdx = findMatchingDelimiter(text, openIdx, '(', ')', PY_OPTS);
    if (closeIdx === -1) continue;

    const line = getLineNumber(text, match.index);
    const args = parsePyArgs(text.slice(openIdx + 1, closeIdx));
    const msgEmbeds: DiscordEmbed[] = [];
    const msgFiles: DiscordAttachment[] = [];
    let firstVarName: string | undefined;

    const content = args.named.content
      ? resolveDynamicText(args.named.content, constants, PY_OPTS)
      : args.positional[0]
        ? unquoteString(args.positional[0])
        : undefined;

    if (args.named.embed) {
      const refName = args.named.embed.trim();
      const entry = findNearestBefore(embedDecls, refName, match.index);
      if (entry) {
        entry.used = true;
        firstVarName = refName;
        msgEmbeds.push(entry.data);
      }
    }
    if (args.named.embeds) {
      const rawList = args.named.embeds.trim();
      if (rawList.startsWith('[') && rawList.endsWith(']')) {
        for (const item of splitTopLevel(rawList.slice(1, -1), ',', PY_OPTS)) {
          const refName = item.trim();
          const entry = findNearestBefore(embedDecls, refName, match.index);
          if (entry) {
            entry.used = true;
            firstVarName = firstVarName ?? refName;
            msgEmbeds.push(entry.data);
          }
        }
      }
    }
    if (args.named.file) {
      const entry = findNearestBefore(fileDecls, args.named.file.trim(), match.index);
      if (entry) {
        entry.used = true;
        msgFiles.push(entry.data);
      }
    }
    if (args.named.files) {
      const rawList = args.named.files.trim();
      if (rawList.startsWith('[') && rawList.endsWith(']')) {
        for (const item of splitTopLevel(rawList.slice(1, -1), ',', PY_OPTS)) {
          const entry = findNearestBefore(fileDecls, item.trim(), match.index);
          if (entry) {
            entry.used = true;
            msgFiles.push(entry.data);
          }
        }
      }
    }

    if (msgEmbeds.length || msgFiles.length) {
      const block = { content, embeds: msgEmbeds, components: [], files: msgFiles };
      messages.push({
        id: `py-send-${line}-${seq}`,
        label: deriveBlockLabel(block, firstVarName, seq++),
        line,
        ...block,
      });
    }
  }

  // 7. Dicts literais soltos com payload de Embed ou Component V2
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '{') {
      const closeIdx = findMatchingDelimiter(text, i, '{', '}', PY_OPTS);
      if (closeIdx === -1) continue;
      const obj = parsePyDict(text.slice(i, closeIdx + 1), constants);
      if (obj) {
        const line = getLineNumber(text, i);
        if (isLikelyComponent(obj)) {
          const block = { embeds: [], components: [obj], files: [] };
          messages.push({
            id: `py-dict-comp-${line}-${seq}`,
            label: deriveBlockLabel(block, undefined, seq++),
            line,
            ...block,
          });
          i = closeIdx;
        } else if (isLikelyEmbed(obj)) {
          const block = { embeds: [obj], components: [], files: [] };
          messages.push({
            id: `py-dict-embed-${line}-${seq}`,
            label: deriveBlockLabel(block, undefined, seq++),
            line,
            ...block,
          });
          i = closeIdx;
        }
      }
    }
  }

  // 8. Declarações não consumidas por .send(...) viram blocos individuais
  for (const entry of embedDecls) {
    if (entry.used) continue;
    const block = { embeds: [entry.data], components: [], files: [] };
    messages.push({
      id: `py-var-embed-${entry.line}-${seq}`,
      label: deriveBlockLabel(block, entry.varName, seq++),
      line: entry.line,
      ...block,
    });
  }

  for (const entry of componentDecls) {
    if (entry.used) continue;
    const normalized = entry.data.type === 2 ? { type: 1, components: [entry.data] } : entry.data;
    const block = { embeds: [], components: [normalized], files: [] };
    messages.push({
      id: `py-var-comp-${entry.line}-${seq}`,
      label: deriveBlockLabel(block, entry.varName, seq++),
      line: entry.line,
      ...block,
    });
  }

  for (const entry of fileDecls) {
    if (entry.used) continue;
    const block = { embeds: [], components: [], files: [entry.data] };
    messages.push({
      id: `py-var-file-${entry.line}-${seq}`,
      label: deriveBlockLabel(block, entry.varName, seq++),
      line: entry.line,
      ...block,
    });
  }

  return finalizePreview(messages);
}