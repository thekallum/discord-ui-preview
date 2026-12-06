// src/parser.ts
import * as ts from 'typescript';
import {
  DiscordAttachment,
  DiscordComponent,
  DiscordEmbed,
  DiscordMessageBlock,
  ParsedPreview,
} from './types';
import {
  BUTTON_STYLES,
  COMPONENT_TYPES,
  deriveBlockLabel,
  DISCORD_COLORS,
  finalizePreview,
  isLikelyAttachment,
  isLikelyComponent,
  isLikelyEmbed,
  isMessagePayload,
  normalizeAttachment,
  stripJsonComments,
  toMessageBlock,
} from './parsers/shared';
import { parsePythonDocument } from './parsers/pythonParser';
import { parseGoDocument } from './parsers/goParser';
import { parseCSharpOrJavaDocument } from './parsers/csharpJavaParser';

interface SymbolEntry {
  name: string;
  kind:
    | 'primitive'
    | 'embed'
    | 'component'
    | 'attachment'
    | 'embedArray'
    | 'componentArray'
    | 'attachmentArray';
  data: unknown;
  pos: number;
  line: number;
  used: boolean;
}

const TEXT_OBJECT_KEYS = new Set([
  'content',
  'title',
  'description',
  'name',
  'value',
  'text',
  'label',
  'url',
  'icon_url',
  'iconURL',
]);

function findSymbolBefore(symbols: SymbolEntry[], name: string, pos: number): SymbolEntry | undefined {
  let best: SymbolEntry | undefined;
  for (const s of symbols) {
    if (s.name === name && s.pos < pos && (!best || s.pos > best.pos)) {
      best = s;
    }
  }
  return best;
}

export function parseDocument(text: string, languageId: string): ParsedPreview {
  if (languageId === 'json' || languageId === 'jsonc') {
    return parseJsonDocument(text);
  }
  if (languageId === 'python') {
    return parsePythonDocument(text);
  }
  if (languageId === 'go') {
    return parseGoDocument(text);
  }
  if (languageId === 'csharp' || languageId === 'java') {
    return parseCSharpOrJavaDocument(text);
  }

  const scriptKindMap: Record<string, ts.ScriptKind> = {
    typescript: ts.ScriptKind.TS,
    typescriptreact: ts.ScriptKind.TSX,
    javascript: ts.ScriptKind.JS,
    javascriptreact: ts.ScriptKind.JSX,
  };

  const sourceFile = ts.createSourceFile(
    'preview.ts',
    text,
    ts.ScriptTarget.Latest,
    true,
    scriptKindMap[languageId] ?? ts.ScriptKind.TS
  );

  const getLine = (node: ts.Node) =>
    sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile)).line + 1;

  const symbols: SymbolEntry[] = [];
  const symbolInitializerNodes = new Set<ts.Node>();

  // Passagem 1: coleta primitivas locais, embeds, componentes e anexos com posição
  const collectSymbols = (node: ts.Node) => {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer) {
      const name = node.name.text;
      const pos = node.getStart(sourceFile);
      const line = getLine(node);
      const val = astToValue(node.initializer, symbols, pos);

      if (typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean') {
        symbols.push({ name, kind: 'primitive', data: val, pos, line, used: true });
      } else if (isLikelyEmbed(val)) {
        symbols.push({ name, kind: 'embed', data: val, pos, line, used: false });
        symbolInitializerNodes.add(node.initializer);
      } else if (isLikelyComponent(val)) {
        symbols.push({ name, kind: 'component', data: val, pos, line, used: false });
        symbolInitializerNodes.add(node.initializer);
      } else if (isLikelyAttachment(val)) {
        symbols.push({ name, kind: 'attachment', data: val, pos, line, used: false });
        symbolInitializerNodes.add(node.initializer);
      } else if (Array.isArray(val) && val.length > 0) {
        if (val.every(isLikelyEmbed)) {
          symbols.push({ name, kind: 'embedArray', data: val, pos, line, used: false });
          symbolInitializerNodes.add(node.initializer);
        } else if (val.every(isLikelyComponent)) {
          symbols.push({ name, kind: 'componentArray', data: val, pos, line, used: false });
          symbolInitializerNodes.add(node.initializer);
        } else if (val.every(isLikelyAttachment)) {
          symbols.push({ name, kind: 'attachmentArray', data: val, pos, line, used: false });
          symbolInitializerNodes.add(node.initializer);
        }
      }
    }
    ts.forEachChild(node, collectSymbols);
  };

  collectSymbols(sourceFile);

  const messages: DiscordMessageBlock[] = [];
  let seq = 1;

  // Passagem 2: extrai payloads de mensagem e expressões inline com linha exata
  const visit = (node: ts.Node) => {
    if (symbolInitializerNodes.has(node)) return;

    if (ts.isObjectLiteralExpression(node)) {
      const pos = node.getStart(sourceFile);
      const line = getLine(node);
      const varName =
        ts.isVariableDeclaration(node.parent) && ts.isIdentifier(node.parent.name)
          ? node.parent.name.text
          : undefined;
      const val = astToValue(node, symbols, pos);

      if (isMessagePayload(val)) {
        const msg = toMessageBlock(val, line, seq++, varName);
        if (msg) {
          messages.push(msg);
          return;
        }
      }
      if (isLikelyComponent(val)) {
        const block = { embeds: [], components: [val], files: [] };
        messages.push({
          id: `ts-comp-${line}-${seq}`,
          label: deriveBlockLabel(block, varName, seq++),
          line,
          ...block,
        });
        return;
      }
      if (isLikelyEmbed(val)) {
        const block = { embeds: [val], components: [], files: [] };
        messages.push({
          id: `ts-embed-${line}-${seq}`,
          label: deriveBlockLabel(block, varName, seq++),
          line,
          ...block,
        });
        return;
      }
    }

    if (ts.isCallExpression(node) && !ts.isPropertyAccessExpression(node.parent)) {
      const pos = node.getStart(sourceFile);
      const line = getLine(node);
      const built = extractBuilderChain(node, symbols, pos);
      if (built) {
        if (built.kind === 'embed') {
          const block = { embeds: [built.data as DiscordEmbed], components: [], files: [] };
          messages.push({
            id: `ts-b-embed-${line}-${seq}`,
            label: deriveBlockLabel(block, undefined, seq++),
            line,
            ...block,
          });
          return;
        }
        if (built.kind === 'component') {
          const comp = built.data as DiscordComponent;
          const normalized = comp.type === 2 ? { type: 1, components: [comp] } : comp;
          const block = { embeds: [], components: [normalized], files: [] };
          messages.push({
            id: `ts-b-comp-${line}-${seq}`,
            label: deriveBlockLabel(block, undefined, seq++),
            line,
            ...block,
          });
          return;
        }
        if (built.kind === 'attachment') {
          const block = { embeds: [], components: [], files: [built.data as DiscordAttachment] };
          messages.push({
            id: `ts-b-file-${line}-${seq}`,
            label: deriveBlockLabel(block, undefined, seq++),
            line,
            ...block,
          });
          return;
        }
      }
    }

    ts.forEachChild(node, visit);
  };

  visit(sourceFile);

  // Símbolos declarados não referenciados em payloads explícitos viram cards individuais
  for (const entry of symbols) {
    if (entry.used || entry.kind === 'primitive') continue;

    if (entry.kind === 'embed') {
      const block = { embeds: [entry.data as DiscordEmbed], components: [], files: [] };
      messages.push({
        id: `ts-var-embed-${entry.line}-${seq}`,
        label: deriveBlockLabel(block, entry.name, seq++),
        line: entry.line,
        ...block,
      });
    } else if (entry.kind === 'component') {
      const comp = entry.data as DiscordComponent;
      const normalized = comp.type === 2 ? { type: 1, components: [comp] } : comp;
      const block = { embeds: [], components: [normalized], files: [] };
      messages.push({
        id: `ts-var-comp-${entry.line}-${seq}`,
        label: deriveBlockLabel(block, entry.name, seq++),
        line: entry.line,
        ...block,
      });
    } else if (entry.kind === 'attachment') {
      const block = { embeds: [], components: [], files: [entry.data as DiscordAttachment] };
      messages.push({
        id: `ts-var-file-${entry.line}-${seq}`,
        label: deriveBlockLabel(block, entry.name, seq++),
        line: entry.line,
        ...block,
      });
    } else if (entry.kind === 'embedArray') {
      const block = { embeds: entry.data as DiscordEmbed[], components: [], files: [] };
      messages.push({
        id: `ts-var-embeds-${entry.line}-${seq}`,
        label: deriveBlockLabel(block, entry.name, seq++),
        line: entry.line,
        ...block,
      });
    } else if (entry.kind === 'componentArray') {
      const block = { embeds: [], components: entry.data as DiscordComponent[], files: [] };
      messages.push({
        id: `ts-var-comps-${entry.line}-${seq}`,
        label: deriveBlockLabel(block, entry.name, seq++),
        line: entry.line,
        ...block,
      });
    } else if (entry.kind === 'attachmentArray') {
      const block = { embeds: [], components: [], files: entry.data as DiscordAttachment[] };
      messages.push({
        id: `ts-var-files-${entry.line}-${seq}`,
        label: deriveBlockLabel(block, entry.name, seq++),
        line: entry.line,
        ...block,
      });
    }
  }

  return finalizePreview(messages);
}

function parseJsonDocument(text: string): ParsedPreview {
  try {
    const parsed = JSON.parse(stripJsonComments(text));
    const messages: DiscordMessageBlock[] = [];
    let seq = 1;

    if (Array.isArray(parsed)) {
      for (const item of parsed) {
        if (isMessagePayload(item)) {
          const block = toMessageBlock(item, 1, seq++);
          if (block) messages.push(block);
        } else if (isLikelyEmbed(item)) {
          const block = { embeds: [item], components: [], files: [] };
          messages.push({ id: `json-embed-${seq}`, label: deriveBlockLabel(block, undefined, seq++), line: 1, ...block });
        } else if (isLikelyComponent(item)) {
          const block = { embeds: [], components: [item], files: [] };
          messages.push({ id: `json-comp-${seq}`, label: deriveBlockLabel(block, undefined, seq++), line: 1, ...block });
        }
      }
    } else if (isMessagePayload(parsed)) {
      const block = toMessageBlock(parsed, 1, seq++);
      if (block) messages.push(block);
    } else if (isLikelyComponent(parsed)) {
      const block = { embeds: [], components: [parsed], files: [] };
      messages.push({ id: `json-comp-${seq}`, label: deriveBlockLabel(block, undefined, seq++), line: 1, ...block });
    } else if (isLikelyEmbed(parsed)) {
      const block = { embeds: [parsed], components: [], files: [] };
      messages.push({ id: `json-embed-${seq}`, label: deriveBlockLabel(block, undefined, seq++), line: 1, ...block });
    }

    return finalizePreview(messages);
  } catch {
    return {
      messages: [],
      embeds: [],
      components: [],
      placeholders: [],
      issues: [{ severity: 'warning', message: 'JSON incompleto ou com erro de sintaxe.' }],
    };
  }
}

function astToText(node: ts.Expression | undefined, symbols: SymbolEntry[], pos: number): string | undefined {
  if (!node) return undefined;
  const val = astToValue(node, symbols, pos);
  if (typeof val === 'string') return val;
  if (typeof val === 'number' || typeof val === 'boolean') return String(val);
  const raw = node.getText().trim().replace(/\s+/g, ' ');
  return raw ? `{${raw}}` : undefined;
}

function astToColor(node: ts.Expression | undefined, symbols: SymbolEntry[], pos: number): number | string | undefined {
  if (!node) return undefined;
  const val = astToValue(node, symbols, pos);
  if (typeof val === 'number' || typeof val === 'string') return val;
  const raw = node.getText().trim();
  return raw ? `{${raw}}` : undefined;
}

function astToValue(node: ts.Expression, symbols: SymbolEntry[], pos: number): unknown {
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;

  if (ts.isTemplateExpression(node)) {
    let result = node.head.text;
    for (const span of node.templateSpans) {
      const resolved = astToValue(span.expression, symbols, pos);
      if (typeof resolved === 'string' || typeof resolved === 'number' || typeof resolved === 'boolean') {
        result += `${resolved}${span.literal.text}`;
      } else {
        result += `{${span.expression.getText().trim()}}${span.literal.text}`;
      }
    }
    return result;
  }

  if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.PlusToken) {
    const left = astToText(node.left, symbols, pos);
    const right = astToText(node.right, symbols, pos);
    if (left !== undefined && right !== undefined) {
      return `${left}${right}`;
    }
  }

  if (ts.isNumericLiteral(node)) return Number(node.text);
  if (node.kind === ts.SyntaxKind.TrueKeyword) return true;
  if (node.kind === ts.SyntaxKind.FalseKeyword) return false;

  if (ts.isIdentifier(node)) {
    const found = findSymbolBefore(symbols, node.text, pos);
    if (found) {
      found.used = true;
      return found.data;
    }
    return undefined;
  }

  if (ts.isArrayLiteralExpression(node)) {
    const items: unknown[] = [];
    for (const el of node.elements) {
      if (ts.isSpreadElement(el)) {
        const spreadVal = astToValue(el.expression, symbols, pos);
        if (Array.isArray(spreadVal)) items.push(...spreadVal);
      } else {
        const v = astToValue(el, symbols, pos);
        if (v !== undefined) items.push(v);
      }
    }
    return items;
  }

  if (ts.isObjectLiteralExpression(node)) {
    const obj: Record<string, unknown> = {};
    for (const prop of node.properties) {
      if (ts.isPropertyAssignment(prop)) {
        const key = prop.name.getText().replace(/^['"]|['"]$/g, '');
        let value = astToValue(prop.initializer, symbols, pos);
        if (value === undefined && TEXT_OBJECT_KEYS.has(key)) {
          value = astToText(prop.initializer, symbols, pos);
        } else if (value === undefined && (key === 'color' || key === 'accent_color')) {
          value = astToColor(prop.initializer, symbols, pos);
        }
        if (value !== undefined) obj[key] = value;
      } else if (ts.isShorthandPropertyAssignment(prop)) {
        const key = prop.name.text;
        const found = findSymbolBefore(symbols, key, pos);
        if (found) {
          found.used = true;
          obj[key] = found.data;
        } else if (TEXT_OBJECT_KEYS.has(key)) {
          obj[key] = `{${key}}`;
        }
      }
    }
    return obj;
  }

  if (ts.isPropertyAccessExpression(node)) {
    const target = node.expression.getText();
    const key = node.name.text;
    if (target === 'ComponentType' && key in COMPONENT_TYPES) return COMPONENT_TYPES[key];
    if (target === 'ButtonStyle' && key in BUTTON_STYLES) return BUTTON_STYLES[key];
    if (target === 'Colors' && key.toLowerCase() in DISCORD_COLORS) return DISCORD_COLORS[key.toLowerCase()];
    if (target === 'SeparatorSpacingSize') return key === 'Large' ? 2 : 1;
  }

  if (ts.isNewExpression(node)) {
    const built = extractNewExpression(node, symbols, pos);
    if (built) return built.data;
  }

  if (ts.isCallExpression(node)) {
    const built = extractBuilderChain(node, symbols, pos);
    if (built) return built.data;
  }

  return undefined;
}

function extractNewExpression(
  node: ts.NewExpression,
  symbols: SymbolEntry[],
  pos: number
): { kind: 'attachment'; data: DiscordAttachment } | null {
  if (node.expression.getText() !== 'AttachmentBuilder') return null;
  const rawArgs = node.arguments ?? [];
  const source = astToText(rawArgs[0], symbols, pos) ?? 'arquivo';
  const optsRaw = rawArgs[1] ? astToValue(rawArgs[1], symbols, pos) : undefined;
  const opts = typeof optsRaw === 'object' && optsRaw ? (optsRaw as Record<string, unknown>) : {};
  const attachment = normalizeAttachment({
    attachment: source,
    name: typeof opts.name === 'string' ? opts.name : undefined,
    spoiler: Boolean(opts.spoiler),
  });
  return attachment ? { kind: 'attachment', data: attachment } : null;
}

function extractBuilderChain(
  node: ts.CallExpression,
  symbols: SymbolEntry[],
  pos: number
): { kind: 'embed' | 'component' | 'attachment'; data: DiscordEmbed | DiscordComponent | DiscordAttachment } | null {
  const calls: Array<{ method: string; rawArgs: readonly ts.Expression[]; args: unknown[] }> = [];
  let current: ts.Expression = node;

  while (ts.isCallExpression(current) && ts.isPropertyAccessExpression(current.expression)) {
    const method = current.expression.name.text;
    const rawArgs = current.arguments;
    const args = rawArgs.map((arg) => astToValue(arg, symbols, pos));
    calls.unshift({ method, rawArgs, args });
    current = current.expression.expression;
  }

  if (!ts.isNewExpression(current)) return null;
  const className = current.expression.getText();

  if (className === 'AttachmentBuilder') {
    const base = extractNewExpression(current, symbols, pos);
    const file: DiscordAttachment = base?.data ?? { name: 'arquivo' };
    for (const { method, rawArgs, args } of calls) {
      if (method === 'setName') file.name = astToText(rawArgs[0], symbols, pos) ?? file.name;
      if (method === 'setSpoiler' && typeof args[0] === 'boolean') file.spoiler = args[0];
    }
    return { kind: 'attachment', data: file };
  }

  if (className === 'EmbedBuilder') {
    const embed: DiscordEmbed = {};
    for (const { method, rawArgs, args } of calls) {
      if (method === 'setTitle') embed.title = astToText(rawArgs[0], symbols, pos);
      if (method === 'setDescription') embed.description = astToText(rawArgs[0], symbols, pos);
      if (method === 'setColor') embed.color = astToColor(rawArgs[0], symbols, pos);
      if (method === 'setURL') embed.url = astToText(rawArgs[0], symbols, pos);
      if (method === 'setTimestamp') embed.timestamp = new Date().toISOString();
      if (method === 'setFooter' && typeof args[0] === 'object' && args[0]) {
        const f = args[0] as Record<string, string>;
        embed.footer = { text: f.text ?? '', icon_url: f.iconURL ?? f.icon_url };
      }
      if (method === 'setAuthor' && typeof args[0] === 'object' && args[0]) {
        const a = args[0] as Record<string, string>;
        embed.author = { name: a.name ?? '', icon_url: a.iconURL ?? a.icon_url };
      }
      if (method === 'setThumbnail') {
        const url = astToText(rawArgs[0], symbols, pos);
        if (url) embed.thumbnail = { url };
      }
      if (method === 'setImage') {
        const url = astToText(rawArgs[0], symbols, pos);
        if (url) embed.image = { url };
      }
      if (method === 'addFields') {
        const incoming = Array.isArray(args[0]) ? args[0] : args;
        embed.fields = [...(embed.fields ?? []), ...((incoming as DiscordEmbed['fields']) ?? [])];
      }
    }
    return { kind: 'embed', data: embed };
  }

  if (className === 'ContainerBuilder') {
    const container: DiscordComponent = { type: 17, components: [] };
    for (const { method, rawArgs, args } of calls) {
      if (method === 'setAccentColor') container.accent_color = astToColor(rawArgs[0], symbols, pos);
      if (method === 'setSpoiler' && typeof args[0] === 'boolean') container.spoiler = args[0];
      if (method.startsWith('add') && Array.isArray(container.components)) {
        const flat = args.flat().filter((item): item is DiscordComponent => isLikelyComponent(item));
        container.components.push(...flat);
      }
    }
    return { kind: 'component', data: container };
  }

  if (className === 'TextDisplayBuilder') {
    const td: DiscordComponent = { type: 10, content: '' };
    for (const { method, rawArgs } of calls) {
      if (method === 'setContent') td.content = astToText(rawArgs[0], symbols, pos) ?? '';
    }
    return { kind: 'component', data: td };
  }

  if (className === 'FileBuilder') {
    const fileComp: DiscordComponent = { type: 13 };
    for (const { method, rawArgs, args } of calls) {
      if (method === 'setURL') {
        const url = astToText(rawArgs[0], symbols, pos);
        if (url) fileComp.file = { url };
      }
      if (method === 'setSpoiler' && typeof args[0] === 'boolean') fileComp.spoiler = args[0];
    }
    return { kind: 'component', data: fileComp };
  }

  if (className === 'SeparatorBuilder') {
    const sep: DiscordComponent = { type: 14, divider: true, spacing: 1 };
    for (const { method, args } of calls) {
      if (method === 'setDivider' && typeof args[0] === 'boolean') sep.divider = args[0];
      if (method === 'setSpacing' && typeof args[0] === 'number') sep.spacing = args[0];
    }
    return { kind: 'component', data: sep };
  }

  if (className === 'ActionRowBuilder') {
    const row: DiscordComponent = { type: 1, components: [] };
    for (const { method, args } of calls) {
      if (method === 'addComponents') {
        const flat = args.flat().filter((item): item is DiscordComponent => isLikelyComponent(item));
        row.components?.push(...flat);
      }
    }
    return { kind: 'component', data: row };
  }

  if (className === 'ButtonBuilder') {
    const btn: DiscordComponent = { type: 2, style: 1 };
    for (const { method, rawArgs, args } of calls) {
      if (method === 'setLabel') btn.label = astToText(rawArgs[0], symbols, pos);
      if (method === 'setStyle' && typeof args[0] === 'number') btn.style = args[0];
      if (method === 'setCustomId') btn.custom_id = astToText(rawArgs[0], symbols, pos);
      if (method === 'setURL') btn.url = astToText(rawArgs[0], symbols, pos);
      if (method === 'setDisabled' && typeof args[0] === 'boolean') btn.disabled = args[0];
      if (method === 'setEmoji') btn.emoji = astToText(rawArgs[0], symbols, pos);
    }
    return { kind: 'component', data: btn };
  }

  return null;
}