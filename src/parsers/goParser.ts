// src/parsers/goParser.ts
import {
  DiscordComponent,
  DiscordEmbed,
  DiscordEmbedField,
  DiscordMessageBlock,
  ParsedPreview,
} from '../types';
import {
  deriveBlockLabel,
  finalizePreview,
  findMatchingDelimiter,
  getLineNumber,
  parseColorValue,
  PrimitiveConst,
  resolveDynamicText,
  ScanOptions,
  splitTopLevel,
  unquoteString,
} from './shared';

const GO_OPTS: ScanOptions = { slashComments: true, backtickRaw: true };

const GO_BUTTON_STYLES: Record<string, number> = {
  PrimaryButton: 1,
  SecondaryButton: 2,
  SuccessButton: 3,
  DangerButton: 4,
  LinkButton: 5,
};

function collectGoConstants(text: string): Map<string, PrimitiveConst> {
  const constants = new Map<string, PrimitiveConst>();
  const regex = /\b(?:const|var)?\s*([a-zA-Z_]\w*)\s*:?=\s*("[^"\n]*"|`[^`]*`|0[xX][0-9a-fA-F_]+|\d+)/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    const name = match[1];
    const raw = match[2];
    const str = unquoteString(raw);
    if (str !== undefined) constants.set(name, str);
    else if (/^0[xX]/.test(raw)) constants.set(name, parseInt(raw.slice(2).replace(/_/g, ''), 16));
    else if (/^\d+$/.test(raw)) constants.set(name, Number(raw));
  }
  return constants;
}

function parseGoStructFields(body: string): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const part of splitTopLevel(body, ',', GO_OPTS)) {
    const colonIdx = part.indexOf(':');
    if (colonIdx === -1) continue;
    const key = part.slice(0, colonIdx).trim();
    const val = part.slice(colonIdx + 1).trim();
    if (key) fields[key] = val;
  }
  return fields;
}

function extractStructBody(expr: string): string | null {
  const openIdx = expr.indexOf('{');
  if (openIdx === -1) return null;
  const closeIdx = findMatchingDelimiter(expr, openIdx, '{', '}', GO_OPTS);
  if (closeIdx === -1) return null;
  return expr.slice(openIdx + 1, closeIdx);
}

function parseGoEmbed(body: string, constants: Map<string, PrimitiveConst>): DiscordEmbed {
  const f = parseGoStructFields(body);
  const embed: DiscordEmbed = {};

  if (f.Title) embed.title = resolveDynamicText(f.Title, constants, GO_OPTS);
  if (f.Description) embed.description = resolveDynamicText(f.Description, constants, GO_OPTS);
  if (f.URL) embed.url = resolveDynamicText(f.URL, constants, GO_OPTS);
  if (f.Color) embed.color = parseColorValue(f.Color, constants);
  if (f.Timestamp) embed.timestamp = unquoteString(f.Timestamp) ?? new Date().toISOString();

  if (f.Author) {
    const sub = extractStructBody(f.Author);
    if (sub) {
      const af = parseGoStructFields(sub);
      embed.author = {
        name: resolveDynamicText(af.Name, constants, GO_OPTS) ?? '',
        icon_url: resolveDynamicText(af.IconURL, constants, GO_OPTS),
      };
    }
  }

  if (f.Footer) {
    const sub = extractStructBody(f.Footer);
    if (sub) {
      const ff = parseGoStructFields(sub);
      embed.footer = {
        text: resolveDynamicText(ff.Text, constants, GO_OPTS) ?? '',
        icon_url: resolveDynamicText(ff.IconURL, constants, GO_OPTS),
      };
    }
  }

  if (f.Image) {
    const sub = extractStructBody(f.Image);
    if (sub) {
      const imf = parseGoStructFields(sub);
      const url = resolveDynamicText(imf.URL, constants, GO_OPTS);
      if (url) embed.image = { url };
    }
  }

  if (f.Thumbnail) {
    const sub = extractStructBody(f.Thumbnail);
    if (sub) {
      const tf = parseGoStructFields(sub);
      const url = resolveDynamicText(tf.URL, constants, GO_OPTS);
      if (url) embed.thumbnail = { url };
    }
  }

  if (f.Fields) {
    const sliceBody = extractStructBody(f.Fields);
    if (sliceBody) {
      const parsedFields: DiscordEmbedField[] = [];
      for (const item of splitTopLevel(sliceBody, ',', GO_OPTS)) {
        const itemBody = extractStructBody(item);
        if (!itemBody) continue;
        const ff = parseGoStructFields(itemBody);
        parsedFields.push({
          name: resolveDynamicText(ff.Name, constants, GO_OPTS) ?? '',
          value: resolveDynamicText(ff.Value, constants, GO_OPTS) ?? '',
          inline: ff.Inline?.trim() === 'true',
        });
      }
      if (parsedFields.length) embed.fields = parsedFields;
    }
  }

  return embed;
}

function parseGoComponent(expr: string, constants: Map<string, PrimitiveConst>): DiscordComponent | null {
  const s = expr.trim();
  const body = extractStructBody(s);
  if (!body) return null;

  if (/ActionsRow\s*\{/.test(s)) {
    const f = parseGoStructFields(body);
    const children: DiscordComponent[] = [];
    if (f.Components) {
      const sliceBody = extractStructBody(f.Components);
      if (sliceBody) {
        for (const item of splitTopLevel(sliceBody, ',', GO_OPTS)) {
          const child = parseGoComponent(item, constants);
          if (child) children.push(child);
        }
      }
    }
    return { type: 1, components: children };
  }

  if (/Button\s*\{/.test(s)) {
    const f = parseGoStructFields(body);
    let style = 1;
    if (f.Style) {
      const styleKey = f.Style.split('.').pop()?.trim() ?? '';
      style = GO_BUTTON_STYLES[styleKey] ?? (Number(f.Style) || 1);
    }
    let emoji: string | undefined;
    if (f.Emoji) {
      const eb = extractStructBody(f.Emoji);
      if (eb) {
        const ef = parseGoStructFields(eb);
        emoji = resolveDynamicText(ef.Name, constants, GO_OPTS);
      }
    }
    return {
      type: 2,
      style,
      label: resolveDynamicText(f.Label, constants, GO_OPTS),
      custom_id: resolveDynamicText(f.CustomID, constants, GO_OPTS),
      url: resolveDynamicText(f.URL, constants, GO_OPTS),
      disabled: f.Disabled?.trim() === 'true',
      emoji,
    };
  }

  return null;
}

export function parseGoDocument(text: string): ParsedPreview {
  const constants = collectGoConstants(text);
  const embedDecls: Array<{ varName: string; pos: number; line: number; embed: DiscordEmbed; used: boolean }> = [];
  const messages: DiscordMessageBlock[] = [];
  const consumedRanges: Array<[number, number]> = [];
  let seq = 1;

  const isConsumed = (idx: number) => consumedRanges.some(([s, e]) => idx >= s && idx <= e);

  const findNearestEmbed = (name: string, pos: number) => {
    let best: (typeof embedDecls)[number] | undefined;
    for (const d of embedDecls) {
      if (d.varName === name && d.pos < pos && (!best || d.pos > best.pos)) best = d;
    }
    return best;
  };

  // 1. Variáveis de embed
  const varEmbedRegex = /\b([a-zA-Z_]\w*)\s*:?=\s*&?(?:discordgo\.)?MessageEmbed\s*\{/g;
  let match: RegExpExecArray | null;

  while ((match = varEmbedRegex.exec(text)) !== null) {
    const openIdx = match.index + match[0].length - 1;
    const closeIdx = findMatchingDelimiter(text, openIdx, '{', '}', GO_OPTS);
    if (closeIdx === -1) continue;
    consumedRanges.push([match.index, closeIdx]);
    embedDecls.push({
      varName: match[1],
      pos: match.index,
      line: getLineNumber(text, match.index),
      embed: parseGoEmbed(text.slice(openIdx + 1, closeIdx), constants),
      used: false,
    });
  }

  // 2. MessageSend{...}
  const msgSendRegex = /&?(?:discordgo\.)?MessageSend\s*\{/g;
  while ((match = msgSendRegex.exec(text)) !== null) {
    const openIdx = match.index + match[0].length - 1;
    const closeIdx = findMatchingDelimiter(text, openIdx, '{', '}', GO_OPTS);
    if (closeIdx === -1) continue;
    consumedRanges.push([match.index, closeIdx]);

    const line = getLineNumber(text, match.index);
    const f = parseGoStructFields(text.slice(openIdx + 1, closeIdx));
    const content = resolveDynamicText(f.Content, constants, GO_OPTS);
    const msgEmbeds: DiscordEmbed[] = [];
    const msgComponents: DiscordComponent[] = [];

    if (f.Embed) {
      const ref = findNearestEmbed(f.Embed.trim(), match.index);
      if (ref) {
        ref.used = true;
        msgEmbeds.push(ref.embed);
      } else {
        const sub = extractStructBody(f.Embed);
        if (sub) msgEmbeds.push(parseGoEmbed(sub, constants));
      }
    }

    if (f.Embeds) {
      const sliceBody = extractStructBody(f.Embeds);
      if (sliceBody) {
        for (const item of splitTopLevel(sliceBody, ',', GO_OPTS)) {
          const ref = findNearestEmbed(item.trim(), match.index);
          if (ref) {
            ref.used = true;
            msgEmbeds.push(ref.embed);
          } else {
            const sub = extractStructBody(item);
            if (sub) msgEmbeds.push(parseGoEmbed(sub, constants));
          }
        }
      }
    }

    if (f.Components) {
      const sliceBody = extractStructBody(f.Components);
      if (sliceBody) {
        for (const item of splitTopLevel(sliceBody, ',', GO_OPTS)) {
          const comp = parseGoComponent(item, constants);
          if (comp) msgComponents.push(comp);
        }
      }
    }

    if (content || msgEmbeds.length || msgComponents.length) {
      const block = { content, embeds: msgEmbeds, components: msgComponents, files: [] };
      messages.push({
        id: `go-msg-${line}-${seq}`,
        label: deriveBlockLabel(block, undefined, seq++),
        line,
        ...block,
      });
    }
  }

  // 3. Embeds e ActionsRows inline
  const inlineEmbedRegex = /&?(?:discordgo\.)?MessageEmbed\s*\{/g;
  while ((match = inlineEmbedRegex.exec(text)) !== null) {
    if (isConsumed(match.index)) continue;
    const openIdx = match.index + match[0].length - 1;
    const closeIdx = findMatchingDelimiter(text, openIdx, '{', '}', GO_OPTS);
    if (closeIdx === -1) continue;
    consumedRanges.push([match.index, closeIdx]);

    const line = getLineNumber(text, match.index);
    const block = { embeds: [parseGoEmbed(text.slice(openIdx + 1, closeIdx), constants)], components: [], files: [] };
    messages.push({
      id: `go-embed-${line}-${seq}`,
      label: deriveBlockLabel(block, undefined, seq++),
      line,
      ...block,
    });
  }

  const inlineRowRegex = /(?:discordgo\.)?ActionsRow\s*\{/g;
  while ((match = inlineRowRegex.exec(text)) !== null) {
    if (isConsumed(match.index)) continue;
    const openIdx = match.index + match[0].length - 1;
    const closeIdx = findMatchingDelimiter(text, openIdx, '{', '}', GO_OPTS);
    if (closeIdx === -1) continue;
    consumedRanges.push([match.index, closeIdx]);

    const comp = parseGoComponent(text.slice(match.index, closeIdx + 1), constants);
    if (comp) {
      const line = getLineNumber(text, match.index);
      const block = { embeds: [], components: [comp], files: [] };
      messages.push({
        id: `go-row-${line}-${seq}`,
        label: deriveBlockLabel(block, undefined, seq++),
        line,
        ...block,
      });
    }
  }

  for (const entry of embedDecls) {
    if (entry.used) continue;
    const block = { embeds: [entry.embed], components: [], files: [] };
    messages.push({
      id: `go-var-${entry.line}-${seq}`,
      label: deriveBlockLabel(block, entry.varName, seq++),
      line: entry.line,
      ...block,
    });
  }

  return finalizePreview(messages);
}