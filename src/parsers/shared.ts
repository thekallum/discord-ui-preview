/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import {
  DiscordAttachment,
  DiscordComponent,
  DiscordEmbed,
  DiscordMessageBlock,
  ParsedPreview,
  ValidationIssue,
} from '../types';

export const COMPONENT_TYPES: Record<string, number> = {
  ActionRow: 1,
  Button: 2,
  StringSelect: 3,
  Section: 9,
  TextDisplay: 10,
  Thumbnail: 11,
  MediaGallery: 12,
  File: 13,
  Separator: 14,
  Container: 17,
};

export const BUTTON_STYLES: Record<string, number> = {
  Primary: 1,
  Secondary: 2,
  Success: 3,
  Danger: 4,
  Link: 5,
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

export const V2_TYPES = new Set([9, 10, 11, 12, 13, 14, 17]);

export interface ScanOptions {
  hashComments?: boolean;
  slashComments?: boolean;
  tripleQuotes?: boolean;
  backtickRaw?: boolean;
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
      if (depth === 0) {
        return i;
      }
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
    else if (ch === delimiter && paren === 0 && brace === 0 && bracket === 0) {
      const chunk = text.slice(start, i).trim();
      if (chunk) parts.push(chunk);
      start = i + 1;
    }

    i++;
  }

  const tail = text.slice(start).trim();
  if (tail) parts.push(tail);
  return parts;
}

export function unquoteString(raw: string): string | undefined {
  const s = raw.trim();
  if (!s) return undefined;

  // Concatenação simples ("a" + "b")
  if (s.includes('+')) {
    const pieces = splitTopLevel(s, '+', { slashComments: true, hashComments: true, tripleQuotes: true, backtickRaw: true });
    if (pieces.length > 1) {
      const resolved = pieces.map((p) => unquoteString(p));
      if (resolved.every((r): r is string => typeof r === 'string')) {
        return resolved.join('');
      }
    }
  }

  // Prefixo de string Python/C# (f"...", r"...", $"...", @"...")
  const cleaned = s.replace(/^(?:[fFrRuUbB]{1,2}|\$@|@\$|\$|@)(?=['"])/, '');

  if (
    (cleaned.startsWith('"""') && cleaned.endsWith('"""') && cleaned.length >= 6) ||
    (cleaned.startsWith("'''") && cleaned.endsWith("'''") && cleaned.length >= 6)
  ) {
    return unescapeText(cleaned.slice(3, -3));
  }

  if (cleaned.startsWith('`') && cleaned.endsWith('`') && cleaned.length >= 2) {
    return cleaned.slice(1, -1);
  }

  if (
    (cleaned.startsWith('"') && cleaned.endsWith('"') && cleaned.length >= 2) ||
    (cleaned.startsWith("'") && cleaned.endsWith("'") && cleaned.length >= 2)
  ) {
    return unescapeText(cleaned.slice(1, -1));
  }

  return undefined;
}

function unescapeText(value: string): string {
  return value
    .replace(/\\n/g, '\n')
    .replace(/\\r/g, '')
    .replace(/\\t/g, '\t')
    .replace(/\\"/g, '"')
    .replace(/\\'/g, "'")
    .replace(/\\\\/g, '\\');
}

export function parseColorValue(raw: string): number | string | undefined {
  const s = raw.trim();
  if (!s) return undefined;

  const str = unquoteString(s);
  if (str && /^#[0-9a-fA-F]{6}$/.test(str)) {
    return str;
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

  const namedMatch = s.match(/\.([a-zA-Z_]+)\s*(?:\(\s*\))?$/);
  if (namedMatch) {
    const key = namedMatch[1].toLowerCase().replace(/_/g, '');
    if (key in DISCORD_COLORS) {
      return DISCORD_COLORS[key];
    }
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

export function finalizePreview(messages: DiscordMessageBlock[]): ParsedPreview {
  const embeds = messages.flatMap((m) => m.embeds);
  const components = messages.flatMap((m) => m.components);
  const issues = validateMessages(messages);
  return { messages, embeds, components, issues };
}

export function isMessagePayload(val: unknown): val is Record<string, unknown> {
  if (!val || typeof val !== 'object' || Array.isArray(val)) return false;
  const obj = val as Record<string, unknown>;
  if (typeof obj.type === 'number') return false;
  return Boolean(
    Array.isArray(obj.embeds) ||
      Array.isArray(obj.components) ||
      Array.isArray(obj.files) ||
      Array.isArray(obj.attachments)
  );
}

export function toMessageBlock(obj: Record<string, unknown>): DiscordMessageBlock | null {
  const content = typeof obj.content === 'string' ? obj.content : undefined;
  const embeds = Array.isArray(obj.embeds) ? obj.embeds.flat().filter(isLikelyEmbed) : [];
  const components = Array.isArray(obj.components) ? obj.components.flat().filter(isLikelyComponent) : [];
  const rawFiles = [
    ...(Array.isArray(obj.files) ? obj.files : []),
    ...(Array.isArray(obj.attachments) ? obj.attachments : []),
  ];
  const files = rawFiles.map(normalizeAttachment).filter((f): f is DiscordAttachment => f !== null);

  if (!content && !embeds.length && !components.length && !files.length) return null;
  return { content, embeds, components, files };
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
  return typeof c.type === 'number' && [1, 2, 9, 10, 11, 13, 14, 17].includes(c.type);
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
    const msgPrefix = messages.length > 1 ? `Msg #${msgIdx + 1} — ` : '';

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
          issues.push({ severity: 'error', message: `${msgPrefix}ActionRow suporta no máximo 5 botões por linha.` });
        }
        if (comp.type === 2 && (comp.label?.length ?? 0) > 80) {
          issues.push({ severity: 'error', message: `${msgPrefix}Botão "${comp.label?.slice(0, 20)}..." excede 80 caracteres.` });
        }
        if (comp.components) walkComponents(comp.components);
        if (comp.accessory) walkComponents([comp.accessory]);
      }
    };
    walkComponents(msg.components);
  });

  return issues;
}