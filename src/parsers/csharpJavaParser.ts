/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { DiscordComponent, DiscordEmbed, DiscordMessageBlock, ParsedPreview } from '../types';
import {
  BUTTON_STYLES,
  finalizePreview,
  findMatchingDelimiter,
  parseColorValue,
  ScanOptions,
  splitTopLevel,
  unquoteString,
} from './shared';

const CJ_OPTS: ScanOptions = { slashComments: true };

interface ChainCall {
  method: string;
  args: string[];
}

function readBuilderChain(text: string, startAfterCtor: number): { calls: ChainCall[]; endIdx: number } {
  const calls: ChainCall[] = [];
  let cursor = startAfterCtor;

  while (cursor < text.length) {
    const slice = text.slice(cursor);
    const nextCall = slice.match(/^\s*\.\s*([a-zA-Z_]\w*)\s*\(/);
    if (!nextCall) break;

    const method = nextCall[1];
    const openIdx = cursor + nextCall[0].length - 1;
    const closeIdx = findMatchingDelimiter(text, openIdx, '(', ')', CJ_OPTS);
    if (closeIdx === -1) break;

    const rawArgs = text.slice(openIdx + 1, closeIdx);
    calls.push({ method, args: splitTopLevel(rawArgs, ',', CJ_OPTS) });
    cursor = closeIdx + 1;
  }

  return { calls, endIdx: cursor };
}

function parseNamedOrPos(args: string[], index: number, namedKey?: string): string | undefined {
  if (namedKey) {
    const found = args.find((a) => new RegExp(`^${namedKey}\\s*:`).test(a));
    if (found) return found.replace(new RegExp(`^${namedKey}\\s*:\\s*`), '').trim();
  }
  const pos = args[index];
  if (!pos) return undefined;
  return pos.replace(/^[a-zA-Z_]\w*\s*:\s*/, '').trim();
}

function parseButtonStyleArg(raw: string | undefined): number {
  if (!raw) return 1;
  const key = raw.split('.').pop()?.trim() ?? '';
  return BUTTON_STYLES[key] ?? (Number(raw) || 1);
}

export function parseCSharpOrJavaDocument(text: string): ParsedPreview {
  const embeds: DiscordEmbed[] = [];
  const buttons: DiscordComponent[] = [];
  const rows: DiscordComponent[] = [];

  // 1. new EmbedBuilder()... (C# With* e Java set*)
  const embedCtorRegex = /new\s+(?:[a-zA-Z_][\w.]*\.)?EmbedBuilder\s*\(\s*\)/g;
  let match: RegExpExecArray | null;

  while ((match = embedCtorRegex.exec(text)) !== null) {
    const { calls } = readBuilderChain(text, match.index + match[0].length);
    const embed: DiscordEmbed = {};

    for (const { method, args } of calls) {
      const m = method.toLowerCase();
      if (m === 'withtitle' || m === 'settitle') {
        embed.title = unquoteString(parseNamedOrPos(args, 0, 'title') ?? '');
        const urlArg = parseNamedOrPos(args, 1, 'url');
        if (urlArg) embed.url = unquoteString(urlArg);
      } else if (m === 'withdescription' || m === 'setdescription') {
        embed.description = unquoteString(parseNamedOrPos(args, 0, 'description') ?? '');
      } else if (m === 'withurl') {
        embed.url = unquoteString(parseNamedOrPos(args, 0, 'url') ?? '');
      } else if (m === 'withcolor' || m === 'setcolor') {
        const joined = args.length === 3 ? `Color(${args.join(',')})` : args[0] ?? '';
        embed.color = parseColorValue(joined);
      } else if (m === 'withcurrenttimestamp' || m === 'withtimestamp' || m === 'settimestamp') {
        embed.timestamp = new Date().toISOString();
      } else if (m === 'addfield') {
        const name = unquoteString(parseNamedOrPos(args, 0, 'name') ?? '') ?? '';
        const value = unquoteString(parseNamedOrPos(args, 1, 'value') ?? '') ?? '';
        const inlineRaw = parseNamedOrPos(args, 2, 'inline');
        embed.fields = [...(embed.fields ?? []), { name, value, inline: inlineRaw === 'true' }];
      } else if (m === 'withfooter' || m === 'setfooter') {
        const footerText = unquoteString(parseNamedOrPos(args, 0, 'text') ?? '') ?? '';
        const iconUrl = parseNamedOrPos(args, 1, 'iconUrl');
        embed.footer = { text: footerText, icon_url: iconUrl ? unquoteString(iconUrl) : undefined };
      } else if (m === 'withauthor' || m === 'setauthor') {
        const authorName = unquoteString(parseNamedOrPos(args, 0, 'name') ?? '') ?? '';
        const iconUrl = parseNamedOrPos(args, 1, 'iconUrl') ?? parseNamedOrPos(args, 2, 'iconUrl');
        embed.author = { name: authorName, icon_url: iconUrl ? unquoteString(iconUrl) : undefined };
      } else if (m === 'withimageurl' || m === 'setimage') {
        const url = unquoteString(parseNamedOrPos(args, 0, 'imageUrl') ?? '');
        if (url) embed.image = { url };
      } else if (m === 'withthumbnailurl' || m === 'setthumbnail') {
        const url = unquoteString(parseNamedOrPos(args, 0, 'thumbnailUrl') ?? '');
        if (url) embed.thumbnail = { url };
      }
    }

    if (embed.title || embed.description || embed.fields?.length || embed.author || embed.footer || embed.image) {
      embeds.push(embed);
    }
  }

  // 2. C# new ButtonBuilder().WithLabel(...)...
  const csBtnRegex = /new\s+(?:[a-zA-Z_][\w.]*\.)?ButtonBuilder\s*\(\s*\)/g;
  while ((match = csBtnRegex.exec(text)) !== null) {
    const { calls } = readBuilderChain(text, match.index + match[0].length);
    const btn: DiscordComponent = { type: 2, style: 1 };
    for (const { method, args } of calls) {
      const m = method.toLowerCase();
      if (m === 'withlabel') btn.label = unquoteString(args[0] ?? '');
      if (m === 'withcustomid') btn.custom_id = unquoteString(args[0] ?? '');
      if (m === 'withurl') {
        btn.url = unquoteString(args[0] ?? '');
        btn.style = 5;
      }
      if (m === 'withstyle') btn.style = parseButtonStyleArg(args[0]);
      if (m === 'withdisabled') btn.disabled = args[0]?.trim() === 'true';
    }
    if (btn.label) buttons.push(btn);
  }

  // 3. C# new ComponentBuilder().WithButton("Label", "id", ButtonStyle.Success)
  const csCompRegex = /new\s+(?:[a-zA-Z_][\w.]*\.)?ComponentBuilder\s*\(\s*\)/g;
  while ((match = csCompRegex.exec(text)) !== null) {
    const { calls } = readBuilderChain(text, match.index + match[0].length);
    const rowBtns: DiscordComponent[] = [];
    for (const { method, args } of calls) {
      if (method.toLowerCase() !== 'withbutton') continue;
      const label = unquoteString(parseNamedOrPos(args, 0, 'label') ?? '');
      if (!label) continue;
      const styleArg = parseNamedOrPos(args, 2, 'style');
      const urlArg = parseNamedOrPos(args, 4, 'url');
      const disabledArg = parseNamedOrPos(args, 5, 'disabled');
      rowBtns.push({
        type: 2,
        label,
        style: urlArg ? 5 : parseButtonStyleArg(styleArg),
        url: urlArg ? unquoteString(urlArg) : undefined,
        disabled: disabledArg === 'true',
      });
    }
    if (rowBtns.length) {
      for (let i = 0; i < rowBtns.length; i += 5) {
        rows.push({ type: 1, components: rowBtns.slice(i, i + 5) });
      }
    }
  }

  // 4. Java JDA Button.primary(id, label) / secondary / success / danger / link
  const javaBtnRegex = /\bButton\.(primary|secondary|success|danger|link)\s*\(/g;
  const javaStyleMap: Record<string, number> = { primary: 1, secondary: 2, success: 3, danger: 4, link: 5 };
  while ((match = javaBtnRegex.exec(text)) !== null) {
    const styleName = match[1];
    const openIdx = match.index + match[0].length - 1;
    const closeIdx = findMatchingDelimiter(text, openIdx, '(', ')', CJ_OPTS);
    if (closeIdx === -1) continue;

    const args = splitTopLevel(text.slice(openIdx + 1, closeIdx), ',', CJ_OPTS);
    const first = unquoteString(args[0] ?? '');
    const second = unquoteString(args[1] ?? '');
    if (second) {
      buttons.push({
        type: 2,
        style: javaStyleMap[styleName] ?? 1,
        label: second,
        custom_id: styleName !== 'link' ? first : undefined,
        url: styleName === 'link' ? first : undefined,
      });
    }
  }

  if (buttons.length) {
    for (let i = 0; i < buttons.length; i += 5) {
      rows.push({ type: 1, components: buttons.slice(i, i + 5) });
    }
  }

  const messages: DiscordMessageBlock[] = [];
  if (embeds.length || rows.length) {
    messages.push({ embeds, components: rows, files: [] });
  }
  return finalizePreview(messages);
}