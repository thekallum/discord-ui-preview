/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { DiscordComponent, DiscordEmbed, DiscordEmbedField, ParsedPreview } from '../types';
import {
  DraftMessageBlock,
  finalizePreview,
  findMatchingDelimiter,
  offsetToLine,
  parseColorValue,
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

interface GoEmbedDecl {
  varName: string;
  startOffset: number;
  line: number;
  endLine: number;
  embed: DiscordEmbed;
  used: boolean;
}

function findNearestGoEmbed(decls: GoEmbedDecl[], varName: string, beforeOffset: number): GoEmbedDecl | undefined {
  let best: GoEmbedDecl | undefined;
  for (const d of decls) {
    if (d.varName === varName && d.startOffset < beforeOffset) {
      if (!best || d.startOffset > best.startOffset) best = d;
    }
  }
  return best;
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

function parseGoEmbed(body: string, line?: number, varName?: string): DiscordEmbed {
  const f = parseGoStructFields(body);
  const embed: DiscordEmbed = { line, label: varName };

  if (f.Title) embed.title = unquoteString(f.Title);
  if (f.Description) embed.description = unquoteString(f.Description);
  if (f.URL) embed.url = unquoteString(f.URL);
  if (f.Color) embed.color = parseColorValue(f.Color);
  if (f.Timestamp) embed.timestamp = unquoteString(f.Timestamp) ?? new Date().toISOString();

  if (f.Author) {
    const sub = extractStructBody(f.Author);
    if (sub) {
      const af = parseGoStructFields(sub);
      embed.author = {
        name: af.Name ? unquoteString(af.Name) ?? '' : '',
        icon_url: af.IconURL ? unquoteString(af.IconURL) : undefined,
      };
    }
  }

  if (f.Footer) {
    const sub = extractStructBody(f.Footer);
    if (sub) {
      const ff = parseGoStructFields(sub);
      embed.footer = {
        text: ff.Text ? unquoteString(ff.Text) ?? '' : '',
        icon_url: ff.IconURL ? unquoteString(ff.IconURL) : undefined,
      };
    }
  }

  if (f.Image) {
    const sub = extractStructBody(f.Image);
    if (sub) {
      const imf = parseGoStructFields(sub);
      const url = imf.URL ? unquoteString(imf.URL) : undefined;
      if (url) embed.image = { url };
    }
  }

  if (f.Thumbnail) {
    const sub = extractStructBody(f.Thumbnail);
    if (sub) {
      const tf = parseGoStructFields(sub);
      const url = tf.URL ? unquoteString(tf.URL) : undefined;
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
          name: ff.Name ? unquoteString(ff.Name) ?? '' : '',
          value: ff.Value ? unquoteString(ff.Value) ?? '' : '',
          inline: ff.Inline?.trim() === 'true',
        });
      }
      if (parsedFields.length) embed.fields = parsedFields;
    }
  }

  return embed;
}

function parseGoComponent(expr: string, line?: number): DiscordComponent | null {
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
          const child = parseGoComponent(item);
          if (child) children.push(child);
        }
      }
    }
    return { type: 1, components: children, line };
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
        emoji = ef.Name ? unquoteString(ef.Name) : undefined;
      }
    }
    return {
      type: 2,
      style,
      label: f.Label ? unquoteString(f.Label) : undefined,
      custom_id: f.CustomID ? unquoteString(f.CustomID) : undefined,
      url: f.URL ? unquoteString(f.URL) : undefined,
      disabled: f.Disabled?.trim() === 'true',
      emoji,
      line,
    };
  }

  return null;
}

export function parseGoDocument(text: string): ParsedPreview {
  const embedDecls: GoEmbedDecl[] = [];
  const drafts: DraftMessageBlock[] = [];
  const consumedRanges: Array<[number, number]> = [];

  const isConsumed = (idx: number) => consumedRanges.some(([s, e]) => idx >= s && idx <= e);

  // 1. Coleta variáveis embed := &discordgo.MessageEmbed{...}
  const varEmbedRegex = /\b([a-zA-Z_]\w*)\s*:?=\s*&?(?:discordgo\.)?MessageEmbed\s*\{/g;
  let match: RegExpExecArray | null;

  while ((match = varEmbedRegex.exec(text)) !== null) {
    const openIdx = match.index + match[0].length - 1;
    const closeIdx = findMatchingDelimiter(text, openIdx, '{', '}', GO_OPTS);
    if (closeIdx === -1) continue;
    consumedRanges.push([match.index, closeIdx]);
    const line = offsetToLine(text, match.index);
    const endLine = offsetToLine(text, closeIdx);
    embedDecls.push({
      varName: match[1],
      startOffset: match.index,
      line,
      endLine,
      embed: parseGoEmbed(text.slice(openIdx + 1, closeIdx), line, match[1]),
      used: false,
    });
  }

  // 2. Coleta discordgo.MessageSend{...}
  const msgSendRegex = /&?(?:discordgo\.)?MessageSend\s*\{/g;
  while ((match = msgSendRegex.exec(text)) !== null) {
    const openIdx = match.index + match[0].length - 1;
    const closeIdx = findMatchingDelimiter(text, openIdx, '{', '}', GO_OPTS);
    if (closeIdx === -1) continue;
    consumedRanges.push([match.index, closeIdx]);

    const line = offsetToLine(text, match.index);
    const endLine = offsetToLine(text, closeIdx);
    const f = parseGoStructFields(text.slice(openIdx + 1, closeIdx));
    const content = f.Content ? unquoteString(f.Content) : undefined;
    const msgEmbeds: DiscordEmbed[] = [];
    const msgComponents: DiscordComponent[] = [];

    if (f.Embed) {
      const ref = findNearestGoEmbed(embedDecls, f.Embed.trim(), match.index);
      if (ref) {
        ref.used = true;
        msgEmbeds.push(ref.embed);
      } else {
        const sub = extractStructBody(f.Embed);
        if (sub) msgEmbeds.push(parseGoEmbed(sub, line));
      }
    }

    if (f.Embeds) {
      const sliceBody = extractStructBody(f.Embeds);
      if (sliceBody) {
        for (const item of splitTopLevel(sliceBody, ',', GO_OPTS)) {
          const ref = findNearestGoEmbed(embedDecls, item.trim(), match.index);
          if (ref) {
            ref.used = true;
            msgEmbeds.push(ref.embed);
          } else {
            const sub = extractStructBody(item);
            if (sub) msgEmbeds.push(parseGoEmbed(sub, line));
          }
        }
      }
    }

    if (f.Components) {
      const sliceBody = extractStructBody(f.Components);
      if (sliceBody) {
        for (const item of splitTopLevel(sliceBody, ',', GO_OPTS)) {
          const comp = parseGoComponent(item, line);
          if (comp) msgComponents.push(comp);
        }
      }
    }

    if (content || msgEmbeds.length || msgComponents.length) {
      drafts.push({
        line,
        endLine,
        kind: 'message',
        content,
        embeds: msgEmbeds,
        components: msgComponents,
        files: [],
      });
    }
  }

  // 3. Coleta embeds e ActionsRows inline como blocos individuais
  const inlineEmbedRegex = /&?(?:discordgo\.)?MessageEmbed\s*\{/g;
  while ((match = inlineEmbedRegex.exec(text)) !== null) {
    if (isConsumed(match.index)) continue;
    const openIdx = match.index + match[0].length - 1;
    const closeIdx = findMatchingDelimiter(text, openIdx, '{', '}', GO_OPTS);
    if (closeIdx === -1) continue;
    consumedRanges.push([match.index, closeIdx]);
    const line = offsetToLine(text, match.index);
    const endLine = offsetToLine(text, closeIdx);
    drafts.push({
      line,
      endLine,
      kind: 'embed',
      embeds: [parseGoEmbed(text.slice(openIdx + 1, closeIdx), line)],
      components: [],
      files: [],
    });
  }

  const inlineRowRegex = /(?:discordgo\.)?ActionsRow\s*\{/g;
  while ((match = inlineRowRegex.exec(text)) !== null) {
    if (isConsumed(match.index)) continue;
    const openIdx = match.index + match[0].length - 1;
    const closeIdx = findMatchingDelimiter(text, openIdx, '{', '}', GO_OPTS);
    if (closeIdx === -1) continue;
    consumedRanges.push([match.index, closeIdx]);
    const line = offsetToLine(text, match.index);
    const endLine = offsetToLine(text, closeIdx);
    const comp = parseGoComponent(text.slice(match.index, closeIdx + 1), line);
    if (comp) {
      drafts.push({
        line,
        endLine,
        kind: 'component',
        embeds: [],
        components: [comp],
        files: [],
      });
    }
  }

  for (const decl of embedDecls) {
    if (decl.used) continue;
    drafts.push({
      line: decl.line,
      endLine: decl.endLine,
      kind: 'embed',
      varName: decl.varName,
      embeds: [decl.embed],
      components: [],
      files: [],
    });
  }

  return finalizePreview(drafts);
}