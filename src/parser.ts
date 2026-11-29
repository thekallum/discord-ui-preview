/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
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
  kind: 'embed' | 'component' | 'attachment' | 'embedArray' | 'componentArray' | 'attachmentArray';
  data: unknown;
  node: ts.Expression;
  used: boolean;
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

  const symbols = new Map<string, SymbolEntry>();
  const symbolInitializerNodes = new Set<ts.Node>();

  const collectSymbols = (node: ts.Node) => {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer) {
      const name = node.name.text;
      const val = astToValue(node.initializer, symbols);

      if (isLikelyEmbed(val)) {
        symbols.set(name, { kind: 'embed', data: val, node: node.initializer, used: false });
        symbolInitializerNodes.add(node.initializer);
      } else if (isLikelyComponent(val)) {
        symbols.set(name, { kind: 'component', data: val, node: node.initializer, used: false });
        symbolInitializerNodes.add(node.initializer);
      } else if (isLikelyAttachment(val)) {
        symbols.set(name, { kind: 'attachment', data: val, node: node.initializer, used: false });
        symbolInitializerNodes.add(node.initializer);
      } else if (Array.isArray(val) && val.length > 0) {
        if (val.every(isLikelyEmbed)) {
          symbols.set(name, { kind: 'embedArray', data: val, node: node.initializer, used: false });
          symbolInitializerNodes.add(node.initializer);
        } else if (val.every(isLikelyComponent)) {
          symbols.set(name, { kind: 'componentArray', data: val, node: node.initializer, used: false });
          symbolInitializerNodes.add(node.initializer);
        } else if (val.every(isLikelyAttachment)) {
          symbols.set(name, { kind: 'attachmentArray', data: val, node: node.initializer, used: false });
          symbolInitializerNodes.add(node.initializer);
        }
      }
    }
    ts.forEachChild(node, collectSymbols);
  };

  collectSymbols(sourceFile);

  const messages: DiscordMessageBlock[] = [];
  const standaloneEmbeds: DiscordEmbed[] = [];
  const standaloneComponents: DiscordComponent[] = [];
  const standaloneFiles: DiscordAttachment[] = [];

  const visit = (node: ts.Node) => {
    if (symbolInitializerNodes.has(node)) return;

    if (ts.isObjectLiteralExpression(node)) {
      const val = astToValue(node, symbols);
      if (isMessagePayload(val)) {
        const msg = toMessageBlock(val);
        if (msg) {
          messages.push(msg);
          return;
        }
      }
      if (isLikelyComponent(val)) {
        standaloneComponents.push(val);
        return;
      }
      if (isLikelyEmbed(val)) {
        standaloneEmbeds.push(val);
        return;
      }
    }

    if (ts.isCallExpression(node) && !ts.isPropertyAccessExpression(node.parent)) {
      const built = extractBuilderChain(node, symbols);
      if (built) {
        if (built.kind === 'embed') {
          standaloneEmbeds.push(built.data as DiscordEmbed);
          return;
        }
        if (built.kind === 'component') {
          standaloneComponents.push(built.data as DiscordComponent);
          return;
        }
        if (built.kind === 'attachment') {
          standaloneFiles.push(built.data as DiscordAttachment);
          return;
        }
      }
    }

    ts.forEachChild(node, visit);
  };

  visit(sourceFile);

  for (const entry of symbols.values()) {
    if (entry.used) continue;
    if (entry.kind === 'embed') standaloneEmbeds.push(entry.data as DiscordEmbed);
    else if (entry.kind === 'component') standaloneComponents.push(entry.data as DiscordComponent);
    else if (entry.kind === 'attachment') standaloneFiles.push(entry.data as DiscordAttachment);
    else if (entry.kind === 'embedArray') standaloneEmbeds.push(...(entry.data as DiscordEmbed[]));
    else if (entry.kind === 'componentArray') standaloneComponents.push(...(entry.data as DiscordComponent[]));
    else if (entry.kind === 'attachmentArray') standaloneFiles.push(...(entry.data as DiscordAttachment[]));
  }

  if (standaloneEmbeds.length || standaloneComponents.length || standaloneFiles.length) {
    messages.push({ embeds: standaloneEmbeds, components: standaloneComponents, files: standaloneFiles });
  }

  return finalizePreview(messages);
}

function parseJsonDocument(text: string): ParsedPreview {
  try {
    const parsed = JSON.parse(stripJsonComments(text));
    const messages: DiscordMessageBlock[] = [];

    if (Array.isArray(parsed)) {
      const looseEmbeds: DiscordEmbed[] = [];
      const looseComponents: DiscordComponent[] = [];
      for (const item of parsed) {
        if (isMessagePayload(item)) {
          const block = toMessageBlock(item);
          if (block) messages.push(block);
        } else if (isLikelyEmbed(item)) {
          looseEmbeds.push(item);
        } else if (isLikelyComponent(item)) {
          looseComponents.push(item);
        }
      }
      if (looseEmbeds.length || looseComponents.length) {
        messages.push({ embeds: looseEmbeds, components: looseComponents, files: [] });
      }
    } else if (isMessagePayload(parsed)) {
      const block = toMessageBlock(parsed);
      if (block) messages.push(block);
    } else if (isLikelyComponent(parsed)) {
      messages.push({ embeds: [], components: [parsed], files: [] });
    } else if (isLikelyEmbed(parsed)) {
      messages.push({ embeds: [parsed], components: [], files: [] });
    }

    return finalizePreview(messages);
  } catch {
    return {
      messages: [],
      embeds: [],
      components: [],
      issues: [{ severity: 'warning', message: 'JSON incompleto ou com erro de sintaxe.' }],
    };
  }
}

function astToValue(node: ts.Expression, symbols: Map<string, SymbolEntry>): unknown {
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
  if (ts.isTemplateExpression(node)) {
    let result = node.head.text;
    for (const span of node.templateSpans) {
      result += `{${span.expression.getText()}}${span.literal.text}`;
    }
    return result;
  }
  if (ts.isNumericLiteral(node)) return Number(node.text);
  if (node.kind === ts.SyntaxKind.TrueKeyword) return true;
  if (node.kind === ts.SyntaxKind.FalseKeyword) return false;

  if (ts.isIdentifier(node)) {
    const found = symbols.get(node.text);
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
        const spreadVal = astToValue(el.expression, symbols);
        if (Array.isArray(spreadVal)) items.push(...spreadVal);
      } else {
        const v = astToValue(el, symbols);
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
        const value = astToValue(prop.initializer, symbols);
        if (value !== undefined) obj[key] = value;
      } else if (ts.isShorthandPropertyAssignment(prop)) {
        const key = prop.name.text;
        const found = symbols.get(key);
        if (found) {
          found.used = true;
          obj[key] = found.data;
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
    const built = extractNewExpression(node, symbols);
    if (built) return built.data;
  }

  if (ts.isCallExpression(node)) {
    const built = extractBuilderChain(node, symbols);
    if (built) return built.data;
  }

  return undefined;
}

function extractNewExpression(
  node: ts.NewExpression,
  symbols: Map<string, SymbolEntry>
): { kind: 'attachment'; data: DiscordAttachment } | null {
  if (node.expression.getText() !== 'AttachmentBuilder') return null;
  const args = (node.arguments ?? []).map((a) => astToValue(a, symbols));
  const source = typeof args[0] === 'string' ? args[0] : 'arquivo';
  const opts = typeof args[1] === 'object' && args[1] ? (args[1] as Record<string, unknown>) : {};
  const attachment = normalizeAttachment({
    attachment: source,
    name: typeof opts.name === 'string' ? opts.name : undefined,
    spoiler: Boolean(opts.spoiler),
  });
  return attachment ? { kind: 'attachment', data: attachment } : null;
}

function extractBuilderChain(
  node: ts.CallExpression,
  symbols: Map<string, SymbolEntry>
): { kind: 'embed' | 'component' | 'attachment'; data: DiscordEmbed | DiscordComponent | DiscordAttachment } | null {
  const calls: Array<{ method: string; args: unknown[] }> = [];
  let current: ts.Expression = node;

  while (ts.isCallExpression(current) && ts.isPropertyAccessExpression(current.expression)) {
    const method = current.expression.name.text;
    const args = current.arguments.map((arg) => astToValue(arg, symbols));
    calls.unshift({ method, args });
    current = current.expression.expression;
  }

  if (!ts.isNewExpression(current)) return null;
  const className = current.expression.getText();

  if (className === 'AttachmentBuilder') {
    const base = extractNewExpression(current, symbols);
    const file: DiscordAttachment = base?.data ?? { name: 'arquivo' };
    for (const { method, args } of calls) {
      if (method === 'setName' && typeof args[0] === 'string') file.name = args[0];
      if (method === 'setSpoiler' && typeof args[0] === 'boolean') file.spoiler = args[0];
    }
    return { kind: 'attachment', data: file };
  }

  if (className === 'EmbedBuilder') {
    const embed: DiscordEmbed = {};
    for (const { method, args } of calls) {
      if (method === 'setTitle' && typeof args[0] === 'string') embed.title = args[0];
      if (method === 'setDescription' && typeof args[0] === 'string') embed.description = args[0];
      if (method === 'setColor' && (typeof args[0] === 'number' || typeof args[0] === 'string')) embed.color = args[0];
      if (method === 'setURL' && typeof args[0] === 'string') embed.url = args[0];
      if (method === 'setTimestamp') embed.timestamp = new Date().toISOString();
      if (method === 'setFooter' && typeof args[0] === 'object' && args[0]) {
        const f = args[0] as Record<string, string>;
        embed.footer = { text: f.text ?? '', icon_url: f.iconURL ?? f.icon_url };
      }
      if (method === 'setAuthor' && typeof args[0] === 'object' && args[0]) {
        const a = args[0] as Record<string, string>;
        embed.author = { name: a.name ?? '', icon_url: a.iconURL ?? a.icon_url };
      }
      if (method === 'setThumbnail' && typeof args[0] === 'string') embed.thumbnail = { url: args[0] };
      if (method === 'setImage' && typeof args[0] === 'string') embed.image = { url: args[0] };
      if (method === 'addFields') {
        const incoming = Array.isArray(args[0]) ? args[0] : args;
        embed.fields = [...(embed.fields ?? []), ...((incoming as DiscordEmbed['fields']) ?? [])];
      }
    }
    return { kind: 'embed', data: embed };
  }

  if (className === 'ContainerBuilder') {
    const container: DiscordComponent = { type: 17, components: [] };
    for (const { method, args } of calls) {
      if (method === 'setAccentColor' && (typeof args[0] === 'number' || typeof args[0] === 'string')) {
        container.accent_color = args[0];
      }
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
    for (const { method, args } of calls) {
      if (method === 'setContent' && typeof args[0] === 'string') td.content = args[0];
    }
    return { kind: 'component', data: td };
  }

  if (className === 'FileBuilder') {
    const fileComp: DiscordComponent = { type: 13 };
    for (const { method, args } of calls) {
      if (method === 'setURL' && typeof args[0] === 'string') fileComp.file = { url: args[0] };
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
    for (const { method, args } of calls) {
      if (method === 'setLabel' && typeof args[0] === 'string') btn.label = args[0];
      if (method === 'setStyle' && typeof args[0] === 'number') btn.style = args[0];
      if (method === 'setCustomId' && typeof args[0] === 'string') btn.custom_id = args[0];
      if (method === 'setURL' && typeof args[0] === 'string') btn.url = args[0];
      if (method === 'setDisabled' && typeof args[0] === 'boolean') btn.disabled = args[0];
      if (method === 'setEmoji' && typeof args[0] === 'string') btn.emoji = args[0];
    }
    return { kind: 'component', data: btn };
  }

  return null;
}