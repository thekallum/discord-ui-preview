// src/parsers/shared.ts
import {
  DiscordAttachment,
  DiscordCollapsibleItem,
  DiscordComponent,
  DiscordEmbed,
  DiscordMediaGalleryItem,
  DiscordMessageBlock,
  DiscordModal,
  ParsedPreview,
  ValidationIssue,
  VariableMap,
} from '../types';

export const COMPONENT_TYPES: Record<string, number> = {
  ActionRow: 1,
  Button: 2,
  StringSelect: 3,
  SelectMenu: 3,
  TextInput: 4,
  UserSelect: 5,
  RoleSelect: 6,
  MentionableSelect: 7,
  ChannelSelect: 8,
  Section: 9,
  TextDisplay: 10,
  Thumbnail: 11,
  MediaGallery: 12,
  File: 13,
  Separator: 14,
  Container: 17,
  Label: 18,
  Collapsible: 24,
  OverflowMenu: 25,
  MenuActionItem: 26,
  ColorPicker: 28,
};

export const SELECT_COMPONENT_TYPES = new Set([3, 5, 6, 7, 8]);

export const BUTTON_STYLES: Record<string, number> = {
  Primary: 1,
  Secondary: 2,
  Success: 3,
  Danger: 4,
  Link: 5,
  Premium: 6,
};

export const MENU_ACTION_ITEM_STYLES: Record<string, number> = {
  Default: 1,
  Danger: 2,
  Link: 3,
};

export const THUMBNAIL_SIZES: Record<string, number> = {
  LargeResponsive: 0,
  Large: 1,
  MediumResponsive: 2,
  Medium: 3,
  Small: 4,
};

export const TEXT_INPUT_STYLES: Record<string, number> = {
  Short: 1,
  Paragraph: 2,
};

export const DISCORD_COLORS: Record<string, number> = {
  blurple: 0x5865f2,
  green: 0x57f287,
  yellow: 0xfee75c,
  fuchsia: 0xeb459e,
  red: 0xed4245,
  white: 0xffffff,
  black: 0x000000,
  darkbutnotblack: 0x2c2f33,
  purple: 0x9b59b6,
  darkpurple: 0x71368a,
  blue: 0x3498db,
  darkblue: 0x206694,
  teal: 0x1abc9c,
  orange: 0xe67e22,
  gold: 0xf1c40f,
  magenta: 0xe91e63,
  grey: 0x95a5a6,
  gray: 0x95a5a6,
  lightgrey: 0x979c9f,
  darkgrey: 0x546e7a,
  default: 0x5865f2,
};

export const V2_TYPES = new Set([9, 10, 11, 12, 13, 14, 17, 24, 25, 26]);

export type PrimitiveConst = string | number | boolean;

export interface ScanOptions {
  hashComments?: boolean;
  slashComments?: boolean;
  dashComments?: boolean;
  tripleQuotes?: boolean;
  backtickRaw?: boolean;
}

const DEFAULT_SCAN_OPTS: ScanOptions = {
  slashComments: true,
  hashComments: true,
  tripleQuotes: true,
  backtickRaw: true,
};

const PLACEHOLDER_REGEX = /\{([^{}\n]{1,80})\}/g;

export function isMediaGalleryItem(item: unknown): item is DiscordMediaGalleryItem {
  return Boolean(item && typeof item === 'object' && 'media' in item);
}

export function isCollapsibleItem(item: unknown): item is DiscordCollapsibleItem {
  return Boolean(
    item &&
      typeof item === 'object' &&
      'label' in item &&
      Array.isArray((item as DiscordCollapsibleItem).components)
  );
}

export function getLineNumber(text: string, index: number): number {
  let line = 1;
  const limit = Math.min(Math.max(0, index), text.length);
  for (let i = 0; i < limit; i++) {
    if (text[i] === '\n') line++;
  }
  return line;
}

export function deriveBlockLabel(
  block: Pick<DiscordMessageBlock, 'content' | 'embeds' | 'components' | 'files' | 'modals'>,
  varName?: string,
  index = 1
): string {
  const firstEmbedTitle = block.embeds.find((e) => e.title?.trim())?.title?.trim();
  if (firstEmbedTitle) {
    return firstEmbedTitle.length > 42 ? `${firstEmbedTitle.slice(0, 42)}…` : firstEmbedTitle;
  }
  const firstModalTitle = block.modals?.find((m) => m.title?.trim())?.title?.trim();
  if (firstModalTitle) {
    return firstModalTitle.length > 42 ? `${firstModalTitle.slice(0, 42)}…` : firstModalTitle;
  }
  const firstText = block.components.find((c) => c.type === 10 && c.content?.trim())?.content?.trim();
  if (firstText) {
    const firstLine = firstText.split('\n')[0].replace(/^#+\s*/, '').trim();
    if (firstLine) return firstLine.length > 42 ? `${firstLine.slice(0, 42)}…` : firstLine;
  }
  if (varName) return varName;
  if (block.components.some((c) => c.type === 17)) return `Container #${index}`;
  if (block.components.some((c) => c.type === 24)) return `Collapsible #${index}`;
  if (block.components.some((c) => c.type === 25)) return `OverflowMenu #${index}`;
  if (block.embeds.length) return `Embed #${index}`;
  if (block.modals?.length) return `Modal #${index}`;
  if (block.components.length) return `Component #${index}`;
  if (block.files.length) return block.files[0].name;
  return `Mensagem #${index}`;
}

export function findMatchingDelimiter(
  text: string,
  openIndex: number,
  openChar: string,
  closeChar: string,
  opts: ScanOptions = {}
): number {
  let depth = 0;
  let i = openIndex;

  while (i < text.length) {
    const ch = text[i];
    const next = text[i + 1];

    if (opts.hashComments && ch === '#') {
      const nl = text.indexOf('\n', i);
      if (nl === -1) return -1;
      i = nl + 1;
      continue;
    }

    if (opts.dashComments && ch === '-' && next === '-') {
      if (text.startsWith('--[[', i)) {
        const end = text.indexOf(']]', i + 4);
        if (end === -1) return -1;
        i = end + 2;
      } else {
        const nl = text.indexOf('\n', i);
        if (nl === -1) return -1;
        i = nl + 1;
      }
      continue;
    }

    if (opts.slashComments && ch === '/' && next === '/') {
      const nl = text.indexOf('\n', i);
      if (nl === -1) return -1;
      i = nl + 1;
      continue;
    }

    if (opts.slashComments && ch === '/' && next === '*') {
      const end = text.indexOf('*/', i + 2);
      if (end === -1) return -1;
      i = end + 2;
      continue;
    }

    if (opts.tripleQuotes && (text.startsWith('"""', i) || text.startsWith("'''", i))) {
      const quote = text.slice(i, i + 3);
      const end = text.indexOf(quote, i + 3);
      if (end === -1) return -1;
      i = end + 3;
      continue;
    }

    if (opts.dashComments && text.startsWith('[[', i)) {
      const end = text.indexOf(']]', i + 2);
      if (end === -1) return -1;
      i = end + 2;
      continue;
    }

    if (ch === '"' || ch === "'" || (opts.backtickRaw && ch === '`')) {
      const quote = ch;
      i++;
      while (i < text.length) {
        if (text[i] === '\\' && quote !== '`') {
          i += 2;
          continue;
        }
        if (text[i] === quote) {
          i++;
          break;
        }
        i++;
      }
      continue;
    }

    if (ch === openChar) {
      depth++;
    } else if (ch === closeChar) {
      depth--;
      if (depth === 0) return i;
    }
    i++;
  }

  return -1;
}

export function splitTopLevel(text: string, delimiter = ',', opts: ScanOptions = {}): string[] {
  const parts: string[] = [];
  let start = 0;
  let paren = 0;
  let brace = 0;
  let bracket = 0;
  let i = 0;

  while (i < text.length) {
    const ch = text[i];
    const next = text[i + 1];

    if (opts.hashComments && ch === '#') {
      const nl = text.indexOf('\n', i);
      i = nl === -1 ? text.length : nl + 1;
      continue;
    }
    if (opts.dashComments && ch === '-' && next === '-') {
      if (text.startsWith('--[[', i)) {
        const end = text.indexOf(']]', i + 4);
        i = end === -1 ? text.length : end + 2;
      } else {
        const nl = text.indexOf('\n', i);
        i = nl === -1 ? text.length : nl + 1;
      }
      continue;
    }
    if (opts.slashComments && ch === '/' && next === '/') {
      const nl = text.indexOf('\n', i);
      i = nl === -1 ? text.length : nl + 1;
      continue;
    }
    if (opts.slashComments && ch === '/' && next === '*') {
      const end = text.indexOf('*/', i + 2);
      i = end === -1 ? text.length : end + 2;
      continue;
    }
    if (opts.tripleQuotes && (text.startsWith('"""', i) || text.startsWith("'''", i))) {
      const quote = text.slice(i, i + 3);
      const end = text.indexOf(quote, i + 3);
      i = end === -1 ? text.length : end + 3;
      continue;
    }
    if (opts.dashComments && text.startsWith('[[', i)) {
      const end = text.indexOf(']]', i + 2);
      i = end === -1 ? text.length : end + 2;
      continue;
    }
    if (ch === '"' || ch === "'" || (opts.backtickRaw && ch === '`')) {
      const quote = ch;
      i++;
      while (i < text.length) {
        if (text[i] === '\\' && quote !== '`') {
          i += 2;
          continue;
        }
        if (text[i] === quote) {
          i++;
          break;
        }
        i++;
      }
      continue;
    }

    if (ch === '(') paren++;
    else if (ch === ')') paren = Math.max(0, paren - 1);
    else if (ch === '{') brace++;
    else if (ch === '}') brace = Math.max(0, brace - 1);
    else if (ch === '[') bracket++;
    else if (ch === ']') bracket = Math.max(0, bracket - 1);
    else if (
      paren === 0 &&
      brace === 0 &&
      bracket === 0 &&
      text.startsWith(delimiter, i)
    ) {
      const chunk = text.slice(start, i).trim();
      if (chunk) parts.push(chunk);
      start = i + delimiter.length;
      i += delimiter.length;
      continue;
    }

    i++;
  }

  const tail = text.slice(start).trim();
  if (tail) parts.push(tail);
  return parts;
}

function unwrapOuterParens(raw: string, opts: ScanOptions): string {
  let s = raw.trim();
  while (s.startsWith('(') && s.endsWith(')')) {
    const closeIdx = findMatchingDelimiter(s, 0, '(', ')', opts);
    if (closeIdx === s.length - 1) {
      s = s.slice(1, -1).trim();
    } else {
      break;
    }
  }
  return s;
}

function unescapeText(value: string): string {
  return value.replace(/\\([nrt"'\\])/g, (_, ch: string) => {
    if (ch === 'n') return '\n';
    if (ch === 'r') return '';
    if (ch === 't') return '\t';
    return ch;
  });
}

function parseAdjacentStrings(raw: string, opts: ScanOptions): string | undefined {
  const s = raw.trim();
  if (!s) return undefined;

  const chunks: string[] = [];
  let i = 0;

  while (i < s.length) {
    while (i < s.length && /\s/.test(s[i])) i++;
    if (i >= s.length) break;

    if (opts.hashComments && s[i] === '#') {
      const nl = s.indexOf('\n', i);
      if (nl === -1) break;
      i = nl + 1;
      continue;
    }
    if (opts.dashComments && s[i] === '-' && s[i + 1] === '-') {
      if (s.startsWith('--[[', i)) {
        const end = s.indexOf(']]', i + 4);
        if (end === -1) return undefined;
        i = end + 2;
      } else {
        const nl = s.indexOf('\n', i);
        if (nl === -1) break;
        i = nl + 1;
      }
      continue;
    }
    if (opts.slashComments && s[i] === '/' && s[i + 1] === '/') {
      const nl = s.indexOf('\n', i);
      if (nl === -1) break;
      i = nl + 1;
      continue;
    }
    if (opts.slashComments && s[i] === '/' && s[i + 1] === '*') {
      const end = s.indexOf('*/', i + 2);
      if (end === -1) return undefined;
      i = end + 2;
      continue;
    }

    if (opts.dashComments && s.startsWith('[[', i)) {
      const end = s.indexOf(']]', i + 2);
      if (end === -1) return undefined;
      chunks.push(s.slice(i + 2, end));
      i = end + 2;
      continue;
    }

    const prefixMatch = s.slice(i).match(/^(?:[fFrRuUbB]{1,2}|\$@|@\$|\$|@)(?=['"])/);
    const prefix = prefixMatch ? prefixMatch[0] : '';
    const isRawString = /[rR]/.test(prefix);
    const quoteStart = i + prefix.length;

    if (
      opts.tripleQuotes &&
      (s.startsWith('"""', quoteStart) || s.startsWith("'''", quoteStart))
    ) {
      const triple = s.slice(quoteStart, quoteStart + 3);
      let j = quoteStart + 3;
      let closed = false;
      while (j < s.length) {
        if (s[j] === '\\') {
          j += 2;
          continue;
        }
        if (s.startsWith(triple, j)) {
          const inner = s.slice(quoteStart + 3, j);
          chunks.push(isRawString ? inner : unescapeText(inner));
          i = j + 3;
          closed = true;
          break;
        }
        j++;
      }
      if (!closed) return undefined;
      continue;
    }

    const quote = s[quoteStart];
    if (quote === '"' || quote === "'" || (opts.backtickRaw && quote === '`')) {
      let j = quoteStart + 1;
      let closed = false;
      while (j < s.length) {
        if (s[j] === '\\' && quote !== '`') {
          j += 2;
          continue;
        }
        if (s[j] === quote) {
          const inner = s.slice(quoteStart + 1, j);
          chunks.push(quote === '`' || isRawString ? inner : unescapeText(inner));
          i = j + 1;
          closed = true;
          break;
        }
        j++;
      }
      if (!closed) return undefined;
      continue;
    }

    return undefined;
  }

  return chunks.length > 0 ? chunks.join('') : undefined;
}

export function unquoteString(
  raw: string,
  opts: ScanOptions = DEFAULT_SCAN_OPTS
): string | undefined {
  const s = unwrapOuterParens(raw, opts);
  if (!s) return undefined;

  if (s.includes('+')) {
    const pieces = splitTopLevel(s, '+', opts);
    if (pieces.length > 1) {
      const resolved = pieces.map((p) => unquoteString(p, opts));
      if (resolved.every((r): r is string => typeof r === 'string')) {
        return resolved.join('');
      }
    }
  }

  return parseAdjacentStrings(s, opts);
}

export function interpolateKnownConstants(
  text: string,
  constants: Map<string, PrimitiveConst>
): string {
  if (!constants.size || !text.includes('{')) return text;
  return text.replace(PLACEHOLDER_REGEX, (full, rawKey: string) => {
    const key = rawKey.trim();
    if (constants.has(key)) {
      return String(constants.get(key));
    }
    return full;
  });
}

export function resolveDynamicText(
  raw: string | undefined,
  constants: Map<string, PrimitiveConst> = new Map(),
  opts: ScanOptions = DEFAULT_SCAN_OPTS
): string | undefined {
  if (!raw) return undefined;
  const s = unwrapOuterParens(raw, opts);
  if (!s || s === 'None' || s === 'null' || s === 'nil' || s === 'undefined') {
    return undefined;
  }

  if (s.includes('+')) {
    const pieces = splitTopLevel(s, '+', opts);
    if (pieces.length > 1) {
      const resolved = pieces.map((p) => resolveDynamicText(p, constants, opts) ?? `{${p.trim()}}`);
      return resolved.join('');
    }
  }

  const literal = unquoteString(s, opts);
  if (literal !== undefined) {
    const normalized = literal
      .replace(/\$\{([^{}\n]+)\}/g, '{$1}')
      .replace(/\$([a-zA-Z_][\w.]*)/g, '{$1}');
    return interpolateKnownConstants(normalized, constants);
  }

  const cleanIdent = s.startsWith('$') ? s.slice(1) : s;
  if (constants.has(cleanIdent)) {
    return String(constants.get(cleanIdent));
  }

  const compact = cleanIdent.replace(/\s+/g, ' ');
  return compact.startsWith('{') && compact.endsWith('}') ? compact : `{${compact}}`;
}

export function parseColorValue(
  raw: string,
  constants: Map<string, PrimitiveConst> = new Map()
): number | string | undefined {
  const s = raw.trim();
  if (!s) return undefined;

  const cleanIdent = s.startsWith('$') ? s.slice(1) : s;
  if (constants.has(cleanIdent)) {
    const c = constants.get(cleanIdent);
    if (typeof c === 'number') return c;
    if (typeof c === 'string') return parseColorValue(c);
  }

  const str = unquoteString(s);
  if (str && /^#[0-9a-fA-F]{6}$/.test(str)) {
    return str;
  }

  if (/^#[0-9a-fA-F]{6}$/.test(s)) {
    return s;
  }

  const hexMatch = s.match(/0[xX]([0-9a-fA-F_]{1,8})/);
  if (hexMatch) {
    return parseInt(hexMatch[1].replace(/_/g, ''), 16);
  }

  if (/^\d+$/.test(s)) {
    return Number(s);
  }

  const rgbMatch = s.match(/(?:from_rgb|Color)\s*\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)/i);
  if (rgbMatch) {
    const r = Math.min(255, Number(rgbMatch[1]));
    const g = Math.min(255, Number(rgbMatch[2]));
    const b = Math.min(255, Number(rgbMatch[3]));
    return (r << 16) + (g << 8) + b;
  }

  const decodeMatch = s.match(/(?:decode|Parse|from_str)\s*\(\s*['"]?(#[0-9a-fA-F]{6})['"]?\s*\)/i);
  if (decodeMatch) {
    return decodeMatch[1];
  }

  const namedMatch = s.match(/(?:\.|::)([a-zA-Z_]+)\s*(?:\(\s*\))?$/);
  if (namedMatch) {
    const key = namedMatch[1].toLowerCase().replace(/_/g, '');
    if (key in DISCORD_COLORS) {
      return DISCORD_COLORS[key];
    }
  }

  if (/^[a-zA-Z_$][\w.[\]'"]*$/.test(s)) {
    return `{${cleanIdent}}`;
  }

  return undefined;
}

export function stripJsonComments(text: string): string {
  let out = '';
  let i = 0;
  let inString = false;

  while (i < text.length) {
    const ch = text[i];
    const next = text[i + 1];

    if (inString) {
      out += ch;
      if (ch === '\\' && i + 1 < text.length) {
        out += next;
        i += 2;
        continue;
      }
      if (ch === '"') inString = false;
      i++;
      continue;
    }

    if (ch === '"') {
      inString = true;
      out += ch;
      i++;
      continue;
    }

    if (ch === '/' && next === '/') {
      const nl = text.indexOf('\n', i);
      if (nl === -1) break;
      i = nl;
      continue;
    }

    if (ch === '/' && next === '*') {
      const end = text.indexOf('*/', i + 2);
      if (end === -1) break;
      i = end + 2;
      continue;
    }

    out += ch;
    i++;
  }

  return out.replace(/,\s*([}\]])/g, '$1');
}

export function extractPlaceholdersFromText(text: string | undefined, target: Set<string>): void {
  if (!text || !text.includes('{')) return;
  let match: RegExpExecArray | null;
  const regex = new RegExp(PLACEHOLDER_REGEX.source, 'g');
  while ((match = regex.exec(text)) !== null) {
    const key = match[1].trim();
    if (key) target.add(key);
  }
}

function collectPlaceholdersFromComponent(comp: DiscordComponent, target: Set<string>): void {
  extractPlaceholdersFromText(comp.label, target);
  extractPlaceholdersFromText(comp.description, target);
  extractPlaceholdersFromText(comp.content, target);
  extractPlaceholdersFromText(comp.placeholder, target);
  extractPlaceholdersFromText(comp.value, target);
  extractPlaceholdersFromText(comp.url, target);
  extractPlaceholdersFromText(comp.sku_id, target);
  extractPlaceholdersFromText(comp.media?.url, target);
  extractPlaceholdersFromText(comp.file?.url, target);
  if (typeof comp.accent_color === 'string') {
    extractPlaceholdersFromText(comp.accent_color, target);
  }
  if (typeof comp.default === 'string') {
    extractPlaceholdersFromText(comp.default, target);
  }
  if (typeof comp.emoji === 'string') {
    extractPlaceholdersFromText(comp.emoji, target);
  }
  if (Array.isArray(comp.options)) {
    for (const opt of comp.options) {
      extractPlaceholdersFromText(opt.label, target);
      extractPlaceholdersFromText(opt.description, target);
      if (typeof opt.emoji === 'string') {
        extractPlaceholdersFromText(opt.emoji, target);
      }
    }
  }
  if (Array.isArray(comp.items)) {
    for (const item of comp.items) {
      if (isMediaGalleryItem(item)) {
        extractPlaceholdersFromText(item.media?.url, target);
        extractPlaceholdersFromText(item.description, target);
      } else if (isCollapsibleItem(item)) {
        extractPlaceholdersFromText(item.label, target);
        extractPlaceholdersFromText(item.description, target);
        for (const child of item.components) {
          collectPlaceholdersFromComponent(child, target);
        }
      }
    }
  }
  if (Array.isArray(comp.groups)) {
    for (const group of comp.groups) {
      extractPlaceholdersFromText(group.label, target);
      for (const child of group.components ?? []) {
        collectPlaceholdersFromComponent(child, target);
      }
    }
  }
  if (comp.component) {
    collectPlaceholdersFromComponent(comp.component, target);
  }
  if (comp.components) {
    for (const child of comp.components) collectPlaceholdersFromComponent(child, target);
  }
  if (comp.accessory) {
    collectPlaceholdersFromComponent(comp.accessory, target);
  }
}

export function extractPlaceholdersFromMessage(msg: DiscordMessageBlock): string[] {
  const found = new Set<string>();

  extractPlaceholdersFromText(msg.content, found);

  for (const embed of msg.embeds) {
    extractPlaceholdersFromText(embed.title, found);
    extractPlaceholdersFromText(embed.description, found);
    extractPlaceholdersFromText(embed.url, found);
    if (typeof embed.color === 'string') extractPlaceholdersFromText(embed.color, found);
    extractPlaceholdersFromText(embed.author?.name, found);
    extractPlaceholdersFromText(embed.author?.icon_url, found);
    extractPlaceholdersFromText(embed.footer?.text, found);
    extractPlaceholdersFromText(embed.footer?.icon_url, found);
    extractPlaceholdersFromText(embed.thumbnail?.url, found);
    extractPlaceholdersFromText(embed.image?.url, found);
    if (embed.fields) {
      for (const f of embed.fields) {
        extractPlaceholdersFromText(f.name, found);
        extractPlaceholdersFromText(f.value, found);
      }
    }
  }

  for (const comp of msg.components) {
    collectPlaceholdersFromComponent(comp, found);
  }

  for (const modal of msg.modals ?? []) {
    extractPlaceholdersFromText(modal.title, found);
    for (const comp of modal.components ?? []) {
      collectPlaceholdersFromComponent(comp, found);
    }
  }

  for (const file of msg.files) {
    extractPlaceholdersFromText(file.name, found);
    extractPlaceholdersFromText(file.url, found);
  }

  return Array.from(found);
}

export function extractPlaceholdersFromMessages(messages: DiscordMessageBlock[]): string[] {
  const found = new Set<string>();
  for (const msg of messages) {
    const list = msg.placeholders ?? extractPlaceholdersFromMessage(msg);
    for (const key of list) found.add(key);
  }
  return Array.from(found);
}

export function replacePlaceholders(text: string | undefined, variables: VariableMap): string | undefined {
  if (text === undefined || !text.includes('{')) return text;
  return text.replace(PLACEHOLDER_REGEX, (full, rawKey: string) => {
    const key = rawKey.trim();
    const val = variables[key];
    return val !== undefined && val !== '' ? val : full;
  });
}

function replaceColorPlaceholder(
  color: number | string | undefined,
  variables: VariableMap
): number | string | undefined {
  if (typeof color !== 'string' || !color.includes('{')) return color;
  const replaced = replacePlaceholders(color, variables);
  if (!replaced || replaced.includes('{')) return color;
  return parseColorValue(replaced) ?? replaced;
}

function applyVariablesToComponent(comp: DiscordComponent, variables: VariableMap): DiscordComponent {
  return {
    ...comp,
    label: replacePlaceholders(comp.label, variables),
    description: replacePlaceholders(comp.description, variables),
    content: replacePlaceholders(comp.content, variables),
    placeholder: replacePlaceholders(comp.placeholder, variables),
    value: replacePlaceholders(comp.value, variables),
    url: replacePlaceholders(comp.url, variables),
    sku_id: replacePlaceholders(comp.sku_id, variables),
    accent_color: replaceColorPlaceholder(comp.accent_color, variables),
    default: replaceColorPlaceholder(comp.default, variables),
    emoji: typeof comp.emoji === 'string' ? replacePlaceholders(comp.emoji, variables) : comp.emoji,
    media: comp.media ? { url: replacePlaceholders(comp.media.url, variables) ?? comp.media.url } : undefined,
    file: comp.file ? { url: replacePlaceholders(comp.file.url, variables) ?? comp.file.url } : undefined,
    options: comp.options?.map((opt) => ({
      ...opt,
      label: replacePlaceholders(opt.label, variables) ?? opt.label,
      description: replacePlaceholders(opt.description, variables),
      emoji: typeof opt.emoji === 'string' ? replacePlaceholders(opt.emoji, variables) : opt.emoji,
    })),
    items: comp.items?.map((item) => {
      if (isMediaGalleryItem(item)) {
        return {
          ...item,
          media: { url: replacePlaceholders(item.media?.url, variables) ?? item.media?.url ?? '' },
          description: replacePlaceholders(item.description, variables),
        };
      }
      return {
        ...item,
        label: replacePlaceholders(item.label, variables) ?? item.label,
        description: replacePlaceholders(item.description, variables),
        components: item.components.map((c) => applyVariablesToComponent(c, variables)),
      };
    }),
    groups: comp.groups?.map((group) => ({
      ...group,
      label: replacePlaceholders(group.label, variables),
      components: (group.components ?? []).map((c) => applyVariablesToComponent(c, variables)),
    })),
    component: comp.component ? applyVariablesToComponent(comp.component, variables) : undefined,
    components: comp.components?.map((c) => applyVariablesToComponent(c, variables)),
    accessory: comp.accessory ? applyVariablesToComponent(comp.accessory, variables) : undefined,
  };
}

function applyVariablesToEmbed(embed: DiscordEmbed, variables: VariableMap): DiscordEmbed {
  return {
    ...embed,
    title: replacePlaceholders(embed.title, variables),
    description: replacePlaceholders(embed.description, variables),
    url: replacePlaceholders(embed.url, variables),
    color: replaceColorPlaceholder(embed.color, variables),
    author: embed.author
      ? {
          name: replacePlaceholders(embed.author.name, variables) ?? '',
          icon_url: replacePlaceholders(embed.author.icon_url, variables),
        }
      : undefined,
    footer: embed.footer
      ? {
          text: replacePlaceholders(embed.footer.text, variables) ?? '',
          icon_url: replacePlaceholders(embed.footer.icon_url, variables),
        }
      : undefined,
    thumbnail: embed.thumbnail
      ? { url: replacePlaceholders(embed.thumbnail.url, variables) ?? embed.thumbnail.url }
      : undefined,
    image: embed.image
      ? { url: replacePlaceholders(embed.image.url, variables) ?? embed.image.url }
      : undefined,
    fields: embed.fields?.map((f) => ({
      ...f,
      name: replacePlaceholders(f.name, variables) ?? '',
      value: replacePlaceholders(f.value, variables) ?? '',
    })),
  };
}

export function applyVariablesToPreview(preview: ParsedPreview, variables: VariableMap): ParsedPreview {
  const hasValues = Object.values(variables).some((v) => v !== '');
  if (!hasValues) return preview;

  const messages: DiscordMessageBlock[] = preview.messages.map((msg) => ({
    ...msg,
    placeholders: msg.placeholders,
    label: replacePlaceholders(msg.label, variables) ?? msg.label,
    content: replacePlaceholders(msg.content, variables),
    embeds: msg.embeds.map((e) => applyVariablesToEmbed(e, variables)),
    components: msg.components.map((c) => applyVariablesToComponent(c, variables)),
    modals: msg.modals?.map((modal) => ({
      ...modal,
      title: replacePlaceholders(modal.title, variables) ?? modal.title,
      components: modal.components.map((c) => applyVariablesToComponent(c, variables)),
    })),
    files: msg.files.map((f) => ({
      ...f,
      name: replacePlaceholders(f.name, variables) ?? f.name,
      url: replacePlaceholders(f.url, variables),
    })),
  }));

  return {
    messages,
    embeds: messages.flatMap((m) => m.embeds),
    components: messages.flatMap((m) => m.components),
    placeholders: preview.placeholders,
    issues: validateMessages(messages),
  };
}

export function finalizePreview(messages: DiscordMessageBlock[]): ParsedPreview {
  const sorted = [...messages]
    .sort((a, b) => a.line - b.line)
    .map((msg) => ({
      ...msg,
      placeholders: extractPlaceholdersFromMessage(msg),
    }));
  const embeds = sorted.flatMap((m) => m.embeds);
  const components = sorted.flatMap((m) => m.components);
  const placeholders = extractPlaceholdersFromMessages(sorted);
  const issues = validateMessages(sorted);
  return { messages: sorted, embeds, components, placeholders, issues };
}

export function isMessagePayload(val: unknown): val is Record<string, unknown> {
  if (!val || typeof val !== 'object' || Array.isArray(val)) return false;
  const obj = val as Record<string, unknown>;
  if (typeof obj.type === 'number') return false;
  if (isLikelyModal(obj)) return false;
  return Boolean(
    Array.isArray(obj.embeds) ||
      Array.isArray(obj.components) ||
      Array.isArray(obj.files) ||
      Array.isArray(obj.attachments) ||
      Array.isArray(obj.modals)
  );
}

export function isLikelyModal(obj: unknown): obj is DiscordModal {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return false;
  const m = obj as Record<string, unknown>;
  if (typeof m.type === 'number') return false;
  if ('embeds' in m || 'description' in m || 'fields' in m) return false;
  return typeof m.title === 'string' && Array.isArray(m.components);
}

export function toMessageBlock(
  obj: Record<string, unknown>,
  line = 1,
  index = 1,
  varName?: string
): DiscordMessageBlock | null {
  if (isLikelyModal(obj)) {
    const modals: DiscordModal[] = [
      {
        title: obj.title,
        custom_id: typeof obj.custom_id === 'string' ? obj.custom_id : undefined,
        components: obj.components.filter(isLikelyComponent),
      },
    ];
    const block = { content: undefined, embeds: [], components: [], files: [], modals };
    return {
      id: `msg-${line}-${index}`,
      label: deriveBlockLabel(block, varName, index),
      line,
      ...block,
    };
  }

  const content = typeof obj.content === 'string' ? obj.content : undefined;
  const embeds = Array.isArray(obj.embeds) ? obj.embeds.flat().filter(isLikelyEmbed) : [];
  const components = Array.isArray(obj.components) ? obj.components.flat().filter(isLikelyComponent) : [];
  const rawModals = [
    ...(Array.isArray(obj.modals) ? obj.modals : []),
    ...(obj.modal ? [obj.modal] : []),
  ];
  const modals = rawModals.filter(isLikelyModal);
  const rawFiles = [
    ...(Array.isArray(obj.files) ? obj.files : []),
    ...(Array.isArray(obj.attachments) ? obj.attachments : []),
  ];
  const files = rawFiles.map(normalizeAttachment).filter((f): f is DiscordAttachment => f !== null);

  if (!content && !embeds.length && !components.length && !files.length && !modals.length) return null;
  const block = { content, embeds, components, files, modals: modals.length ? modals : undefined };
  return {
    id: `msg-${line}-${index}`,
    label: deriveBlockLabel(block, varName, index),
    line,
    ...block,
  };
}

export function normalizeAttachment(item: unknown): DiscordAttachment | null {
  if (typeof item === 'string' && item.trim()) {
    const clean = item.trim();
    const parts = clean.split(/[\\/]/);
    const name = parts[parts.length - 1] || clean;
    return {
      name,
      url: /^https?:\/\//i.test(clean) ? clean : undefined,
      spoiler: name.startsWith('SPOILER_'),
    };
  }
  if (item && typeof item === 'object') {
    const obj = item as Record<string, unknown>;
    if (typeof obj.name === 'string' || typeof obj.attachment === 'string' || typeof obj.url === 'string') {
      const source =
        (typeof obj.attachment === 'string' && obj.attachment) ||
        (typeof obj.url === 'string' && obj.url) ||
        (typeof obj.name === 'string' && obj.name) ||
        'arquivo';
      const fallbackName = source.split(/[\\/]/).pop() || 'arquivo';
      const name = typeof obj.name === 'string' ? obj.name : fallbackName;
      return {
        name,
        url: /^https?:\/\//i.test(source) ? source : undefined,
        size: typeof obj.size === 'string' ? obj.size : undefined,
        spoiler: Boolean(obj.spoiler) || name.startsWith('SPOILER_'),
      };
    }
  }
  return null;
}

export function isLikelyAttachment(obj: unknown): obj is DiscordAttachment {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return false;
  const a = obj as Record<string, unknown>;
  return typeof a.name === 'string' && !('title' in a) && !('type' in a) && !('value' in a);
}

export function isLikelyComponent(obj: unknown): obj is DiscordComponent {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return false;
  const c = obj as Record<string, unknown>;
  return (
    typeof c.type === 'number' &&
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 17, 18, 24, 25, 26, 28].includes(c.type)
  );
}

export function isLikelyEmbed(obj: unknown): obj is DiscordEmbed {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return false;
  const e = obj as Record<string, unknown>;
  if (typeof e.type === 'number') return false;
  if (Array.isArray(e.embeds) || Array.isArray(e.components)) return false;
  return Boolean(
    typeof e.title === 'string' ||
      typeof e.description === 'string' ||
      Array.isArray(e.fields) ||
      (e.footer && typeof e.footer === 'object') ||
      (e.author && typeof e.author === 'object') ||
      (e.image && typeof e.image === 'object')
  );
}

export function validateMessages(messages: DiscordMessageBlock[]): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  messages.forEach((msg, msgIdx) => {
    const msgPrefix = messages.length > 1 ? `Linha ${msg.line} (#${msgIdx + 1}) — ` : '';

    if (msg.embeds.length > 10) {
      issues.push({
        severity: 'error',
        message: `${msgPrefix}Máximo de 10 embeds por mensagem (encontrados: ${msg.embeds.length}).`,
      });
    }

    const hasV2 = msg.components.some((c) => V2_TYPES.has(c.type));
    if (hasV2 && msg.embeds.length > 0) {
      issues.push({
        severity: 'warning',
        message: `${msgPrefix}Components V2 (IS_COMPONENTS_V2) não podem ser enviados junto com embeds legados na mesma mensagem.`,
      });
    }

    let messageEmbedTotal = 0;

    msg.embeds.forEach((embed, idx) => {
      const prefix = `${msgPrefix}Embed #${idx + 1}`;
      let total = 0;

      if (embed.title) {
        total += embed.title.length;
        if (embed.title.length > 256) {
          issues.push({ severity: 'error', message: `${prefix}: título excede 256 caracteres (${embed.title.length}).` });
        }
      }
      if (embed.description) {
        total += embed.description.length;
        if (embed.description.length > 4096) {
          issues.push({ severity: 'error', message: `${prefix}: descrição excede 4096 caracteres.` });
        }
      }
      if (embed.fields) {
        if (embed.fields.length > 25) {
          issues.push({ severity: 'error', message: `${prefix}: máximo de 25 fields (encontrados: ${embed.fields.length}).` });
        }
        embed.fields.forEach((f, fIdx) => {
          total += (f.name?.length ?? 0) + (f.value?.length ?? 0);
          if ((f.name?.length ?? 0) > 256) {
            issues.push({ severity: 'error', message: `${prefix}, field #${fIdx + 1}: nome excede 256 caracteres.` });
          }
          if ((f.value?.length ?? 0) > 1024) {
            issues.push({ severity: 'error', message: `${prefix}, field #${fIdx + 1}: valor excede 1024 caracteres.` });
          }
        });
      }
      if (embed.footer?.text) total += embed.footer.text.length;
      if (embed.author?.name) total += embed.author.name.length;

      messageEmbedTotal += total;
    });

    if (messageEmbedTotal > 6000) {
      issues.push({
        severity: 'error',
        message: `${msgPrefix}Soma total dos embeds excede 6000 caracteres (${messageEmbedTotal}).`,
      });
    }

    const walkComponents = (list: DiscordComponent[]) => {
      for (const comp of list) {
        if (comp.type === 1 && (comp.components?.length ?? 0) > 5) {
          issues.push({
            severity: 'error',
            message: `${msgPrefix}ActionRow suporta no máximo 5 botões ou Overflow Menus por linha.`,
          });
        }

        if (comp.type === 2) {
          if ((comp.label?.length ?? 0) > 80) {
            issues.push({
              severity: 'error',
              message: `${msgPrefix}Botão "${comp.label?.slice(0, 20)}..." excede 80 caracteres.`,
            });
          }
          if (comp.style === 5) {
            if (comp.url && comp.url.length > 512) {
              issues.push({
                severity: 'error',
                message: `${msgPrefix}URL do botão Link excede 512 caracteres (${comp.url.length}/512).`,
              });
            }
            if (comp.custom_id) {
              issues.push({
                severity: 'error',
                message: `${msgPrefix}Botões Link não podem definir custom_id.`,
              });
            }
          }
          if (comp.style === 6) {
            if (!comp.sku_id) {
              issues.push({
                severity: 'error',
                message: `${msgPrefix}Botões Premium (style 6) exigem sku_id.`,
              });
            }
            if (comp.custom_id || comp.label || comp.url || comp.emoji) {
              issues.push({
                severity: 'error',
                message: `${msgPrefix}Botões Premium não podem conter custom_id, label, url ou emoji.`,
              });
            }
          }
        }

        if (SELECT_COMPONENT_TYPES.has(comp.type)) {
          if ((comp.placeholder?.length ?? 0) > 150) {
            issues.push({
              severity: 'error',
              message: `${msgPrefix}Placeholder do Select Menu excede 150 caracteres (${comp.placeholder?.length}/150).`,
            });
          }
          if (comp.min_values !== undefined && (comp.min_values < 0 || comp.min_values > 25)) {
            issues.push({
              severity: 'error',
              message: `${msgPrefix}min_values do Select Menu deve ficar entre 0 e 25 (atual: ${comp.min_values}).`,
            });
          }
          if (comp.max_values !== undefined && (comp.max_values < 1 || comp.max_values > 25)) {
            issues.push({
              severity: 'error',
              message: `${msgPrefix}max_values do Select Menu deve ficar entre 1 e 25 (atual: ${comp.max_values}).`,
            });
          }
          if (
            comp.min_values !== undefined &&
            comp.max_values !== undefined &&
            comp.min_values > comp.max_values
          ) {
            issues.push({
              severity: 'error',
              message: `${msgPrefix}Select Menu: min_values (${comp.min_values}) não pode ser maior que max_values (${comp.max_values}).`,
            });
          }
          if (comp.type === 3) {
            const optCount = comp.options?.length ?? 0;
            if (optCount > 25) {
              issues.push({
                severity: 'error',
                message: `${msgPrefix}StringSelect suporta no máximo 25 opções (encontradas: ${optCount}).`,
              });
            }
            if (optCount > 0 && comp.max_values !== undefined && comp.max_values > optCount) {
              issues.push({
                severity: 'error',
                message: `${msgPrefix}StringSelect: max_values (${comp.max_values}) excede a quantidade de opções (${optCount}).`,
              });
            }
          }
        }

        if (comp.type === 4) {
          if ((comp.label?.length ?? 0) > 45) {
            issues.push({
              severity: 'error',
              message: `${msgPrefix}Label do TextInput excede 45 caracteres (${comp.label?.length}/45).`,
            });
          }
          if ((comp.placeholder?.length ?? 0) > 100) {
            issues.push({
              severity: 'error',
              message: `${msgPrefix}Placeholder do TextInput excede 100 caracteres (${comp.placeholder?.length}/100).`,
            });
          }
          if ((comp.value?.length ?? 0) > 4000) {
            issues.push({
              severity: 'error',
              message: `${msgPrefix}Valor inicial do TextInput excede 4000 caracteres (${comp.value?.length}/4000).`,
            });
          }
        }

        if (comp.type === 11 && comp.size !== undefined && (comp.size < 0 || comp.size > 4)) {
          issues.push({
            severity: 'error',
            message: `${msgPrefix}ThumbnailSize inválido (${comp.size}). Use valores de 0 a 4.`,
          });
        }

        if (comp.type === 12 && (comp.items?.length ?? 0) > 10) {
          issues.push({
            severity: 'error',
            message: `${msgPrefix}MediaGallery suporta no máximo 10 mídias (encontradas: ${comp.items?.length}).`,
          });
        }

        if (comp.type === 18) {
          if ((comp.label?.length ?? 0) > 45) {
            issues.push({
              severity: 'error',
              message: `${msgPrefix}Label excede 45 caracteres (${comp.label?.length}/45).`,
            });
          }
          if ((comp.description?.length ?? 0) > 100) {
            issues.push({
              severity: 'error',
              message: `${msgPrefix}Descrição do Label excede 100 caracteres (${comp.description?.length}/100).`,
            });
          }
          if (comp.component) walkComponents([comp.component]);
        }

        if (comp.type === 24) {
          const items = (comp.items ?? []).filter(isCollapsibleItem);
          if (items.length === 0 || items.length > 10) {
            issues.push({
              severity: 'error',
              message: `${msgPrefix}Collapsible exige entre 1 e 10 itens (encontrados: ${items.length}).`,
            });
          }
          for (const item of items) {
            if (item.label.length > 80) {
              issues.push({
                severity: 'error',
                message: `${msgPrefix}Título do item do Collapsible excede 80 caracteres (${item.label.length}/80).`,
              });
            }
            walkComponents(item.components);
          }
        }

        if (comp.type === 25) {
          const groups = comp.groups ?? [];
          if (groups.length === 0) {
            issues.push({
              severity: 'warning',
              message: `${msgPrefix}OverflowMenu não possui nenhum grupo de ações.`,
            });
          }
          groups.forEach((group, gIdx) => {
            if ((group.label?.length ?? 0) > 80) {
              issues.push({
                severity: 'error',
                message: `${msgPrefix}OverflowMenu, grupo #${gIdx + 1}: label excede 80 caracteres (${group.label?.length}/80).`,
              });
            }
            const itemCount = group.components?.length ?? 0;
            if (itemCount === 0 || itemCount > 8) {
              issues.push({
                severity: 'error',
                message: `${msgPrefix}OverflowMenu, grupo #${gIdx + 1}: suporta entre 1 e 8 MenuActionItems (encontrados: ${itemCount}).`,
              });
            }
            walkComponents(group.components ?? []);
          });
        }

        if (comp.type === 26) {
          if ((comp.label?.length ?? 0) > 80) {
            issues.push({
              severity: 'error',
              message: `${msgPrefix}MenuActionItem: label excede 80 caracteres (${comp.label?.length}/80).`,
            });
          }
          if ((comp.description?.length ?? 0) > 100) {
            issues.push({
              severity: 'error',
              message: `${msgPrefix}MenuActionItem: descrição excede 100 caracteres (${comp.description?.length}/100).`,
            });
          }
          if (comp.style === 3 && comp.url && comp.url.length > 512) {
            issues.push({
              severity: 'error',
              message: `${msgPrefix}MenuActionItem (Link): URL excede 512 caracteres (${comp.url.length}/512).`,
            });
          }
        }

        if (comp.type === 28 && (comp.custom_id?.length ?? 0) > 100) {
          issues.push({
            severity: 'error',
            message: `${msgPrefix}ColorPicker: custom_id excede 100 caracteres (${comp.custom_id?.length}/100).`,
          });
        }

        if (comp.components) walkComponents(comp.components);
        if (comp.accessory) walkComponents([comp.accessory]);
      }
    };
    walkComponents(msg.components);

    (msg.modals ?? []).forEach((modal, mIdx) => {
      const mPrefix = `${msgPrefix}Modal #${mIdx + 1}`;
      if (modal.title.length > 45) {
        issues.push({
          severity: 'error',
          message: `${mPrefix}: título excede 45 caracteres (${modal.title.length}/45).`,
        });
      }
      if (modal.components.length > 5) {
        issues.push({
          severity: 'error',
          message: `${mPrefix}: suporta no máximo 5 campos/ActionRows (encontrados: ${modal.components.length}).`,
        });
      }
      walkComponents(modal.components);
    });
  });

  return issues;
}