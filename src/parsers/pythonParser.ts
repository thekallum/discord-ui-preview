/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import {
  DiscordAttachment,
  DiscordComponent,
  DiscordEmbed,
  DiscordMessageBlock,
  ParsedPreview,
} from '../types';
import {
  finalizePreview,
  findMatchingDelimiter,
  isLikelyComponent,
  isLikelyEmbed,
  normalizeAttachment,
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

function parsePyComponent(expr: string): DiscordComponent | null {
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
    return { type: 10, content: rawContent ? unquoteString(rawContent) ?? '' : '' };
  }

  if (name === 'Separator') {
    const divider = parsePyBool(args.named.divider);
    const spacingRaw = args.named.spacing ?? '';
    const spacing = /large|2/i.test(spacingRaw) ? 2 : 1;
    return { type: 14, divider: divider ?? true, spacing };
  }

  if (name === 'Thumbnail') {
    const rawUrl = args.named.media ?? args.named.url ?? args.positional[0];
    const url = rawUrl ? unquoteString(rawUrl) : undefined;
    return url ? { type: 11, media: { url } } : { type: 11 };
  }

  if (name === 'File') {
    const rawUrl = args.named.media ?? args.named.url ?? args.positional[0];
    const url = rawUrl ? unquoteString(rawUrl) : undefined;
    return {
      type: 13,
      file: url ? { url } : undefined,
      spoiler: parsePyBool(args.named.spoiler),
    };
  }

  if (name === 'Button') {
    const label = args.named.label ? unquoteString(args.named.label) : undefined;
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
    };
  }

  if (name === 'ActionRow') {
    const children = args.positional
      .map(parsePyComponent)
      .filter((c): c is DiscordComponent => c !== null);
    return { type: 1, components: children };
  }

  if (name === 'Section') {
    const children = args.positional
      .map(parsePyComponent)
      .filter((c): c is DiscordComponent => c !== null);
    const accessory = args.named.accessory ? parsePyComponent(args.named.accessory) ?? undefined : undefined;
    return { type: 9, components: children, accessory };
  }

  if (name === 'Container') {
    const accent = args.named.accent_colour ?? args.named.accent_color;
    const children = args.positional
      .map(parsePyComponent)
      .filter((c): c is DiscordComponent => c !== null);
    return {
      type: 17,
      accent_color: accent ? parseColorValue(accent) : undefined,
      spoiler: parsePyBool(args.named.spoiler),
      components: children,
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
  const embedVars = new Map<string, { embed: DiscordEmbed; used: boolean }>();
  const componentVars = new Map<string, { comp: DiscordComponent; used: boolean }>();
  const fileVars = new Map<string, { file: DiscordAttachment; used: boolean }>();
  const standaloneEmbeds: DiscordEmbed[] = [];
  const standaloneComponents: DiscordComponent[] = [];
  const standaloneFiles: DiscordAttachment[] = [];
  const messages: DiscordMessageBlock[] = [];

  // 1. Coleta discord.Embed(...) / Embed(...)
  const embedRegex = /(?:(\b[a-zA-Z_]\w*)\s*=\s*)?(?:[a-zA-Z_][\w.]*\.)?Embed\s*\(/g;
  let match: RegExpExecArray | null;

  while ((match = embedRegex.exec(text)) !== null) {
    const varName = match[1];
    const openIdx = match.index + match[0].length - 1;
    const closeIdx = findMatchingDelimiter(text, openIdx, '(', ')', PY_OPTS);
    if (closeIdx === -1) continue;

    const args = parsePyArgs(text.slice(openIdx + 1, closeIdx));
    const embed: DiscordEmbed = {};
    if (args.named.title) embed.title = unquoteString(args.named.title);
    if (args.named.description) embed.description = unquoteString(args.named.description);
    if (args.named.url) embed.url = unquoteString(args.named.url);
    const rawColor = args.named.color ?? args.named.colour;
    if (rawColor) embed.color = parseColorValue(rawColor);
    if (args.named.timestamp) embed.timestamp = new Date().toISOString();

    if (varName) {
      embedVars.set(varName, { embed, used: false });
    } else {
      standaloneEmbeds.push(embed);
    }
  }

  // 2. Aplica mutações de variável (embed.add_field, set_footer, set_author, set_image, set_thumbnail)
  const methodRegex = /\b([a-zA-Z_]\w*)\.(add_field|set_footer|set_author|set_image|set_thumbnail)\s*\(/g;
  while ((match = methodRegex.exec(text)) !== null) {
    const entry = embedVars.get(match[1]);
    if (!entry) continue;

    const method = match[2];
    const openIdx = match.index + match[0].length - 1;
    const closeIdx = findMatchingDelimiter(text, openIdx, '(', ')', PY_OPTS);
    if (closeIdx === -1) continue;

    const args = parsePyArgs(text.slice(openIdx + 1, closeIdx));

    if (method === 'add_field') {
      const name = unquoteString(args.named.name ?? args.positional[0] ?? '') ?? '';
      const value = unquoteString(args.named.value ?? args.positional[1] ?? '') ?? '';
      const inline = parsePyBool(args.named.inline ?? args.positional[2]);
      entry.embed.fields = [...(entry.embed.fields ?? []), { name, value, inline }];
    } else if (method === 'set_footer') {
      const footerText = unquoteString(args.named.text ?? args.positional[0] ?? '') ?? '';
      const iconUrl = args.named.icon_url ? unquoteString(args.named.icon_url) : undefined;
      entry.embed.footer = { text: footerText, icon_url: iconUrl };
    } else if (method === 'set_author') {
      const authorName = unquoteString(args.named.name ?? args.positional[0] ?? '') ?? '';
      const iconUrl = args.named.icon_url ? unquoteString(args.named.icon_url) : undefined;
      entry.embed.author = { name: authorName, icon_url: iconUrl };
    } else if (method === 'set_image') {
      const url = unquoteString(args.named.url ?? args.positional[0] ?? '');
      if (url) entry.embed.image = { url };
    } else if (method === 'set_thumbnail') {
      const url = unquoteString(args.named.url ?? args.positional[0] ?? '');
      if (url) entry.embed.thumbnail = { url };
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
      if (varName) fileVars.set(varName, { file: att, used: false });
      else standaloneFiles.push(att);
    }
  }

  // 4. Coleta Components V2 e botões (Containers, ActionRows e Buttons de topo)
  const uiRegex = /(?:(\b[a-zA-Z_]\w*)\s*=\s*)?(?:discord\.)?ui\.(Container|ActionRow|Section|TextDisplay|Separator|Button)\s*\(/g;
  let lastEnd = -1;
  while ((match = uiRegex.exec(text)) !== null) {
    if (match.index < lastEnd) continue;
    const varName = match[1];
    const openIdx = match.index + match[0].length - 1;
    const closeIdx = findMatchingDelimiter(text, openIdx, '(', ')', PY_OPTS);
    if (closeIdx === -1) continue;

    const expr = text.slice(match.index + (varName ? match[0].indexOf('ui.') : 0), closeIdx + 1);
    const comp = parsePyComponent(expr);
    if (comp) {
      lastEnd = closeIdx;
      if (varName) componentVars.set(varName, { comp, used: false });
      else standaloneComponents.push(comp);
    }
  }

  // 5. Coleta decoradores @discord.ui.button(...)
  const decBtnRegex = /@(?:[a-zA-Z_][\w.]*\.)?ui\.button\s*\(/g;
  const decoratorButtons: DiscordComponent[] = [];
  while ((match = decBtnRegex.exec(text)) !== null) {
    const openIdx = match.index + match[0].length - 1;
    const closeIdx = findMatchingDelimiter(text, openIdx, '(', ')', PY_OPTS);
    if (closeIdx === -1) continue;
    const btn = parsePyComponent(`Button(${text.slice(openIdx + 1, closeIdx)})`);
    if (btn) decoratorButtons.push(btn);
  }
  if (decoratorButtons.length) {
    for (let i = 0; i < decoratorButtons.length; i += 5) {
      standaloneComponents.push({ type: 1, components: decoratorButtons.slice(i, i + 5) });
    }
  }

  // 6. Coleta chamadas .send(...) / .send_message(...) / .followup.send(...)
  const sendRegex = /\.(?:send|send_message|reply|edit_message)\s*\(/g;
  while ((match = sendRegex.exec(text)) !== null) {
    const openIdx = match.index + match[0].length - 1;
    const closeIdx = findMatchingDelimiter(text, openIdx, '(', ')', PY_OPTS);
    if (closeIdx === -1) continue;

    const args = parsePyArgs(text.slice(openIdx + 1, closeIdx));
    const msgEmbeds: DiscordEmbed[] = [];
    const msgFiles: DiscordAttachment[] = [];
    const content = args.named.content
      ? unquoteString(args.named.content)
      : args.positional[0]
        ? unquoteString(args.positional[0])
        : undefined;

    if (args.named.embed) {
      const entry = embedVars.get(args.named.embed.trim());
      if (entry) {
        entry.used = true;
        msgEmbeds.push(entry.embed);
      }
    }
    if (args.named.embeds) {
      const rawList = args.named.embeds.trim();
      if (rawList.startsWith('[') && rawList.endsWith(']')) {
        for (const item of splitTopLevel(rawList.slice(1, -1), ',', PY_OPTS)) {
          const entry = embedVars.get(item.trim());
          if (entry) {
            entry.used = true;
            msgEmbeds.push(entry.embed);
          }
        }
      }
    }
    if (args.named.file) {
      const entry = fileVars.get(args.named.file.trim());
      if (entry) {
        entry.used = true;
        msgFiles.push(entry.file);
      }
    }
    if (args.named.files) {
      const rawList = args.named.files.trim();
      if (rawList.startsWith('[') && rawList.endsWith(']')) {
        for (const item of splitTopLevel(rawList.slice(1, -1), ',', PY_OPTS)) {
          const entry = fileVars.get(item.trim());
          if (entry) {
            entry.used = true;
            msgFiles.push(entry.file);
          }
        }
      }
    }

    if (msgEmbeds.length || msgFiles.length) {
      messages.push({ content, embeds: msgEmbeds, components: [], files: msgFiles });
    }
  }

  // 7. Coleta dicts literais soltos com payload de Embed ou Component V2
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '{') {
      const closeIdx = findMatchingDelimiter(text, i, '{', '}', PY_OPTS);
      if (closeIdx === -1) continue;
      const obj = parsePyDict(text.slice(i, closeIdx + 1));
      if (obj) {
        if (isLikelyComponent(obj)) {
          standaloneComponents.push(obj);
          i = closeIdx;
        } else if (isLikelyEmbed(obj)) {
          standaloneEmbeds.push(obj);
          i = closeIdx;
        }
      }
    }
  }

  for (const entry of embedVars.values()) {
    if (!entry.used) standaloneEmbeds.push(entry.embed);
  }
  for (const entry of componentVars.values()) {
    if (!entry.used) standaloneComponents.push(entry.comp);
  }
  for (const entry of fileVars.values()) {
    if (!entry.used) standaloneFiles.push(entry.file);
  }

  // Agrupa botões soltos em ActionRows
  const normalizedComponents: DiscordComponent[] = [];
  let looseButtons: DiscordComponent[] = [];
  const flushButtons = () => {
    if (looseButtons.length) {
      normalizedComponents.push({ type: 1, components: looseButtons });
      looseButtons = [];
    }
  };
  for (const c of standaloneComponents) {
    if (c.type === 2) {
      looseButtons.push(c);
    } else {
      flushButtons();
      normalizedComponents.push(c);
    }
  }
  flushButtons();

  if (standaloneEmbeds.length || normalizedComponents.length || standaloneFiles.length) {
    messages.push({
      embeds: standaloneEmbeds,
      components: normalizedComponents,
      files: standaloneFiles,
    });
  }

  return finalizePreview(messages);
}