// src/parsers/csharpJavaParser.ts
import { DiscordComponent, DiscordEmbed, DiscordMessageBlock, ParsedPreview } from '../types';
import {
  BUTTON_STYLES,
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

const CJ_OPTS: ScanOptions = { slashComments: true };

interface ChainCall {
  method: string;
  args: string[];
}

function collectCJConstants(text: string): Map<string, PrimitiveConst> {
  const constants = new Map<string, PrimitiveConst>();
  const regex =
    /\b(?:const\s+|final\s+|static\s+|readonly\s+)*(?:var|string|String|int|long|uint)\s+([a-zA-Z_]\w*)\s*=\s*([^;]+);/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    const name = match[1];
    const raw = match[2].trim();
    const str = unquoteString(raw);
    if (str !== undefined) constants.set(name, str);
    else if (/^0[xX][0-9a-fA-F_]+$/.test(raw)) constants.set(name, parseInt(raw.slice(2).replace(/_/g, ''), 16));
    else if (/^-?\d+$/.test(raw)) constants.set(name, Number(raw));
  }
  return constants;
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
  const constants = collectCJConstants(text);
  const messages: DiscordMessageBlock[] = [];
  const looseButtons: Array<{ line: number; btn: DiscordComponent }> = [];
  let seq = 1;

  // 1. new EmbedBuilder()...
  const embedCtorRegex = /new\s+(?:[a-zA-Z_][\w.]*\.)?EmbedBuilder\s*\(\s*\)/g;
  let match: RegExpExecArray | null;

  while ((match = embedCtorRegex.exec(text)) !== null) {
    const line = getLineNumber(text, match.index);
    const { calls } = readBuilderChain(text, match.index + match[0].length);
    const embed: DiscordEmbed = {};

    for (const { method, args } of calls) {
      const m = method.toLowerCase();
      if (m === 'withtitle' || m === 'settitle') {
        embed.title = resolveDynamicText(parseNamedOrPos(args, 0, 'title'), constants, CJ_OPTS);
        const urlArg = parseNamedOrPos(args, 1, 'url');
        if (urlArg) embed.url = resolveDynamicText(urlArg, constants, CJ_OPTS);
      } else if (m === 'withdescription' || m === 'setdescription') {
        embed.description = resolveDynamicText(parseNamedOrPos(args, 0, 'description'), constants, CJ_OPTS);
      } else if (m === 'withurl') {
        embed.url = resolveDynamicText(parseNamedOrPos(args, 0, 'url'), constants, CJ_OPTS);
      } else if (m === 'withcolor' || m === 'setcolor') {
        const joined = args.length === 3 ? `Color(${args.join(',')})` : args[0] ?? '';
        embed.color = parseColorValue(joined, constants);
      } else if (m === 'withcurrenttimestamp' || m === 'withtimestamp' || m === 'settimestamp') {
        embed.timestamp = new Date().toISOString();
      } else if (m === 'addfield') {
        const name = resolveDynamicText(parseNamedOrPos(args, 0, 'name'), constants, CJ_OPTS) ?? '';
        const value = resolveDynamicText(parseNamedOrPos(args, 1, 'value'), constants, CJ_OPTS) ?? '';
        const inlineRaw = parseNamedOrPos(args, 2, 'inline');
        embed.fields = [...(embed.fields ?? []), { name, value, inline: inlineRaw === 'true' }];
      } else if (m === 'withfooter' || m === 'setfooter') {
        const footerText = resolveDynamicText(parseNamedOrPos(args, 0, 'text'), constants, CJ_OPTS) ?? '';
        const iconUrl = resolveDynamicText(parseNamedOrPos(args, 1, 'iconUrl'), constants, CJ_OPTS);
        embed.footer = { text: footerText, icon_url: iconUrl };
      } else if (m === 'withauthor' || m === 'setauthor') {
        const authorName = resolveDynamicText(parseNamedOrPos(args, 0, 'name'), constants, CJ_OPTS) ?? '';
        const iconUrl = resolveDynamicText(
          parseNamedOrPos(args, 1, 'iconUrl') ?? parseNamedOrPos(args, 2, 'iconUrl'),
          constants,
          CJ_OPTS
        );
        embed.author = { name: authorName, icon_url: iconUrl };
      } else if (m === 'withimageurl' || m === 'setimage') {
        const url = resolveDynamicText(parseNamedOrPos(args, 0, 'imageUrl'), constants, CJ_OPTS);
        if (url) embed.image = { url };
      } else if (m === 'withthumbnailurl' || m === 'setthumbnail') {
        const url = resolveDynamicText(parseNamedOrPos(args, 0, 'thumbnailUrl'), constants, CJ_OPTS);
        if (url) embed.thumbnail = { url };
      }
    }

    if (embed.title || embed.description || embed.fields?.length || embed.author || embed.footer || embed.image) {
      const block = { embeds: [embed], components: [], files: [] };
      messages.push({
        id: `cj-embed-${line}-${seq}`,
        label: deriveBlockLabel(block, undefined, seq++),
        line,
        ...block,
      });
    }
  }

  // 2. C# ButtonBuilder
  const csBtnRegex = /new\s+(?:[a-zA-Z_][\w.]*\.)?ButtonBuilder\s*\(\s*\)/g;
  while ((match = csBtnRegex.exec(text)) !== null) {
    const line = getLineNumber(text, match.index);
    const { calls } = readBuilderChain(text, match.index + match[0].length);
    const btn: DiscordComponent = { type: 2, style: 1 };
    for (const { method, args } of calls) {
      const m = method.toLowerCase();
      if (m === 'withlabel') btn.label = resolveDynamicText(args[0], constants, CJ_OPTS);
      if (m === 'withcustomid') btn.custom_id = resolveDynamicText(args[0], constants, CJ_OPTS);
      if (m === 'withurl') {
        btn.url = resolveDynamicText(args[0], constants, CJ_OPTS);
        btn.style = 5;
      }
      if (m === 'withstyle') btn.style = parseButtonStyleArg(args[0]);
      if (m === 'withdisabled') btn.disabled = args[0]?.trim() === 'true';
    }
    if (btn.label) looseButtons.push({ line, btn });
  }

  // 3. C# ComponentBuilder
  const csCompRegex = /new\s+(?:[a-zA-Z_][\w.]*\.)?ComponentBuilder\s*\(\s*\)/g;
  while ((match = csCompRegex.exec(text)) !== null) {
    const line = getLineNumber(text, match.index);
    const { calls } = readBuilderChain(text, match.index + match[0].length);
    const rowBtns: DiscordComponent[] = [];
    for (const { method, args } of calls) {
      if (method.toLowerCase() !== 'withbutton') continue;
      const label = resolveDynamicText(parseNamedOrPos(args, 0, 'label'), constants, CJ_OPTS);
      if (!label) continue;
      const styleArg = parseNamedOrPos(args, 2, 'style');
      const urlArg = parseNamedOrPos(args, 4, 'url');
      const disabledArg = parseNamedOrPos(args, 5, 'disabled');
      rowBtns.push({
        type: 2,
        label,
        style: urlArg ? 5 : parseButtonStyleArg(styleArg),
        url: resolveDynamicText(urlArg, constants, CJ_OPTS),
        disabled: disabledArg === 'true',
      });
    }
    if (rowBtns.length) {
      const rows: DiscordComponent[] = [];
      for (let i = 0; i < rowBtns.length; i += 5) {
        rows.push({ type: 1, components: rowBtns.slice(i, i + 5) });
      }
      const block = { embeds: [], components: rows, files: [] };
      messages.push({
        id: `cj-comp-${line}-${seq}`,
        label: `ComponentBuilder #${seq++}`,
        line,
        ...block,
      });
    }
  }

  // 4. Java JDA Button.primary/secondary/success/danger/link
  const javaBtnRegex = /\bButton\.(primary|secondary|success|danger|link)\s*\(/g;
  const javaStyleMap: Record<string, number> = { primary: 1, secondary: 2, success: 3, danger: 4, link: 5 };
  while ((match = javaBtnRegex.exec(text)) !== null) {
    const line = getLineNumber(text, match.index);
    const styleName = match[1];
    const openIdx = match.index + match[0].length - 1;
    const closeIdx = findMatchingDelimiter(text, openIdx, '(', ')', CJ_OPTS);
    if (closeIdx === -1) continue;

    const args = splitTopLevel(text.slice(openIdx + 1, closeIdx), ',', CJ_OPTS);
    const first = resolveDynamicText(args[0], constants, CJ_OPTS);
    const second = resolveDynamicText(args[1], constants, CJ_OPTS);
    if (second) {
      looseButtons.push({
        line,
        btn: {
          type: 2,
          style: javaStyleMap[styleName] ?? 1,
          label: second,
          custom_id: styleName !== 'link' ? first : undefined,
          url: styleName === 'link' ? first : undefined,
        },
      });
    }
  }

  for (let i = 0; i < looseButtons.length; i += 5) {
    const chunk = looseButtons.slice(i, i + 5);
    const line = chunk[0].line;
    const block = { embeds: [], components: [{ type: 1, components: chunk.map((c) => c.btn) }], files: [] };
    messages.push({
      id: `cj-btns-${line}-${seq}`,
      label: `Botões #${seq++}`,
      line,
      ...block,
    });
  }

  return finalizePreview(messages);
}