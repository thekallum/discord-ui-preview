import * as ts from 'typescript';
import { DiscordAttachment, DiscordComponent, DiscordEmbed, ParsedPreview } from './types';
import {
  BUTTON_STYLES,
  COMPONENT_TYPES,
  DISCORD_COLORS,
  DraftMessageBlock,
  finalizePreview,
  findMatchingDelimiter,
  isLikelyAttachment,
  isLikelyComponent,
  isLikelyEmbed,
  isMessagePayload,
  normalizeAttachment,
  offsetToLine,
  stripJsonComments,
  toMessageBlock,
} from './parsers/shared';
import { parsePythonDocument } from './parsers/pythonParser';
import { parseGoDocument } from './parsers/goParser';
import { parseCSharpOrJavaDocument } from './parsers/csharpJavaParser';

interface SymbolEntry {
  name: string;
  pos: number;
  line: number;
  endLine: number;
  kind: 'embed' | 'component' | 'attachment' | 'embedArray' | 'componentArray' | 'attachmentArray';
  data: unknown;
  node: ts.Expression;
  used: boolean;
}

function findNearestSymbol(symbols: SymbolEntry[], name: string, beforePos: number): SymbolEntry | undefined {
  let best: SymbolEntry | undefined;
  for (const entry of symbols) {
    if (entry.name === name && entry.pos < beforePos) {
      if (!best || entry.pos > best.pos) best = entry;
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

  const getLine = (node: ts.Node) => sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile)).line + 1;
  const getEndLine = (node: ts.Node) => sourceFile.getLineAndCharacterOfPosition(node.getEnd()).line + 1;

  const symbols: SymbolEntry[] = [];
  const symbolInitializerNodes = new Set<ts.Node>();

  const collectSymbols = (node: ts.Node) => {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer) {
      const name = node.name.text;
      const line = getLine(node);
      const endLine = getEndLine(node);
      const pos = node.getStart(sourceFile);
      const val = astToValue(node.initializer, symbols, sourceFile);

      if (isLikelyEmbed(val)) {
        val.line = line;
        val.label = name;
        symbols.push({ name, pos, line, endLine, kind: 'embed', data: val, node: node.initializer, used: false });
        symbolInitializerNodes.add(node.initializer);
      } else if (isLikelyComponent(val)) {
        val.line = line;
        symbols.push({ name, pos, line, endLine, kind: 'component', data: val, node: node.initializer, used: false });
        symbolInitializerNodes.add(node.initializer);
      } else if (isLikelyAttachment(val)) {
        symbols.push({ name, pos, line, endLine, kind: 'attachment', data: val, node: node.initializer, used: false });
        symbolInitializerNodes.add(node.initializer);
      } else if (Array.isArray(val) && val.length > 0) {
        if (val.every(isLikelyEmbed)) {
          symbols.push({ name, pos, line, endLine, kind: 'embedArray', data: val, node: node.initializer, used: false });
          symbolInitializerNodes.add(node.initializer);
        } else if (val.every(isLikelyComponent)) {
          symbols.push({
            name,
            pos,
            line,
            endLine,
            kind: 'componentArray',
            data: val,
            node: node.initializer,
            used: false,
          });
          symbolInitializerNodes.add(node.initializer);
        } else if (val.every(isLikelyAttachment)) {
          symbols.push({
            name,
            pos,
            line,
            endLine,
            kind: 'attachmentArray',
            data: val,
            node: node.initializer,
            used: false,
          });
          symbolInitializerNodes.add(node.initializer);
        }
      }
    }
    ts.forEachChild(node, collectSymbols);
  };

  collectSymbols(sourceFile);

  const drafts: DraftMessageBlock[] = [];

  const visit = (node: ts.Node) => {
    if (symbolInitializerNodes.has(node)) return;

    if (ts.isObjectLiteralExpression(node)) {
      const val = astToValue(node, symbols, sourceFile);
      const line = getLine(node);
      const endLine = getEndLine(node);
      const parentVar =
        ts.isVariableDeclaration(node.parent) && ts.isIdentifier(node.parent.name) ? node.parent.name.text : undefined;

      if (isMessagePayload(val)) {
        const msg = toMessageBlock(val);
        if (msg) {
          drafts.push({
            line,
            endLine,
            kind: 'message',
            varName: parentVar,
            ...msg,
          });
          return;
        }
      }
      if (isLikelyComponent(val)) {
        val.line = line;
        drafts.push({
          line,
          endLine,
          kind: 'component',
          varName: parentVar,
          embeds: [],
          components: [val.type === 2 ? { type: 1, components: [val], line } : val],
          files: [],
        });
        return;
      }
      if (isLikelyEmbed(val)) {
        val.line = line;
        drafts.push({
          line,
          endLine,
          kind: 'embed',
          varName: parentVar,
          embeds: [val],
          components: [],
          files: [],
        });
        return;
      }
    }

    if (ts.isCallExpression(node) && !ts.isPropertyAccessExpression(node.parent)) {
      const built = extractBuilderChain(node, symbols, sourceFile);
      if (built) {
        const line = getLine(node);
        const endLine = getEndLine(node);
        if (built.kind === 'embed') {
          const embed = built.data as DiscordEmbed;
          embed.line = line;
          drafts.push({ line, endLine, kind: 'embed', embeds: [embed], components: [], files: [] });
          return;
        }
        if (built.kind === 'component') {
          const comp = built.data as DiscordComponent;
          comp.line = line;
          drafts.push({
            line,
            endLine,
            kind: 'component',
            embeds: [],
            components: [comp.type === 2 ? { type: 1, components: [comp], line } : comp],
            files: [],
          });
          return;
        }
        if (built.kind === 'attachment') {
          const att = built.data as DiscordAttachment;
          drafts.push({
            line,
            endLine,
            kind: 'message',
            label: `Arquivo — ${att.name}`,
            embeds: [],
            components: [],
            files: [att],
          });
          return;
        }
      }
    }

    ts.forEachChild(node, visit);
  };

  visit(sourceFile);

  // Cada símbolo não referenciado em payloads explícitos vira um bloco individual na sua linha
  for (const entry of symbols) {
    if (entry.used) continue;

    if (entry.kind === 'embed') {
      drafts.push({
        line: entry.line,
        endLine: entry.endLine,
        kind: 'embed',
        varName: entry.name,
        embeds: [entry.data as DiscordEmbed],
        components: [],
        files: [],
      });
    } else if (entry.kind === 'component') {
      const comp = entry.data as DiscordComponent;
      drafts.push({
        line: entry.line,
        endLine: entry.endLine,
        kind: 'component',
        varName: entry.name,
        embeds: [],
        components: [comp.type === 2 ? { type: 1, components: [comp], line: entry.line } : comp],
        files: [],
      });
    } else if (entry.kind === 'attachment') {
      const att = entry.data as DiscordAttachment;
      drafts.push({
        line: entry.line,
        endLine: entry.endLine,
        kind: 'message',
        varName: entry.name,
        label: `${entry.name} — ${att.name}`,
        embeds: [],
        components: [],
        files: [att],
      });
    } else if (entry.kind === 'embedArray') {
      drafts.push({
        line: entry.line,
        endLine: entry.endLine,
        kind: 'message',
        varName: entry.name,
        embeds: entry.data as DiscordEmbed[],
        components: [],
        files: [],
      });
    } else if (entry.kind === 'componentArray') {
      drafts.push({
        line: entry.line,
        endLine: entry.endLine,
        kind: 'component',
        varName: entry.name,
        embeds: [],
        components: entry.data as DiscordComponent[],
        files: [],
      });
    } else if (entry.kind === 'attachmentArray') {
      drafts.push({
        line: entry.line,
        endLine: entry.endLine,
        kind: 'message',
        varName: entry.name,
        embeds: [],
        components: [],
        files: entry.data as DiscordAttachment[],
      });
    }
  }

  return finalizePreview(drafts);
}

function findTopLevelJsonObjectLines(text: string): number[] {
  const lines: number[] = [];
  const openBracket = text.indexOf('[');
  if (openBracket === -1) return lines;

  let i = openBracket + 1;
  while (i < text.length) {
    if (text[i] === '{') {
      const closeIdx = findMatchingDelimiter(text, i, '{', '}', { slashComments: true });
      if (closeIdx === -1) break;
      lines.push(offsetToLine(text, i));
      i = closeIdx + 1;
      continue;
    }
    if (text[i] === ']') break;
    i++;
  }
  return lines;
}

function parseJsonDocument(text: string): ParsedPreview {
  try {
    const clean = stripJsonComments(text);
    const parsed = JSON.parse(clean);
    const drafts: DraftMessageBlock[] = [];

    if (Array.isArray(parsed)) {
      const itemLines = findTopLevelJsonObjectLines(clean);
      parsed.forEach((item, idx) => {
        const line = itemLines[idx] ?? 1;
        if (isMessagePayload(item)) {
          const block = toMessageBlock(item);
          if (block) drafts.push({ line, kind: 'message', ...block });
        } else if (isLikelyEmbed(item)) {
          item.line = line;
          drafts.push({ line, kind: 'embed', embeds: [item], components: [], files: [] });
        } else if (isLikelyComponent(item)) {
          item.line = line;
          drafts.push({ line, kind: 'component', embeds: [], components: [item], files: [] });
        }
      });
    } else if (isMessagePayload(parsed)) {
      const block = toMessageBlock(parsed);
      if (block) {
        const firstBrace = clean.indexOf('{');
        const line = firstBrace !== -1 ? offsetToLine(clean, firstBrace) : 1;
        drafts.push({ line, kind: 'message', ...block });
      }
    } else if (isLikelyComponent(parsed)) {
      const firstBrace = clean.indexOf('{');
      const line = firstBrace !== -1 ? offsetToLine(clean, firstBrace) : 1;
      parsed.line = line;
      drafts.push({ line, kind: 'component', embeds: [], components: [parsed], files: [] });
    } else if (isLikelyEmbed(parsed)) {
      const firstBrace = clean.indexOf('{');
      const line = firstBrace !== -1 ? offsetToLine(clean, firstBrace) : 1;
      parsed.line = line;
      drafts.push({ line, kind: 'embed', embeds: [parsed], components: [], files: [] });
    }

    return finalizePreview(drafts);
  } catch {
    return {
      messages: [],
      embeds: [],
      components: [],
      issues: [{ severity: 'warning', message: 'JSON incompleto ou com erro de sintaxe.' }],
    };
  }
}

function astToValue(node: ts.Expression, symbols: SymbolEntry[], sourceFile: ts.SourceFile): unknown {
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
  if (ts.isTemplateExpression(node)) {
    let result = node.head.text;
    for (const span of node.templateSpans) {
      result += `{${span.expression.getText(sourceFile)}}${span.literal.text}`;
    }
    return result;
  }
  if (ts.isNumericLiteral(node)) return Number(node.text);
  if (node.kind === ts.SyntaxKind.TrueKeyword) return true;
  if (node.kind === ts.SyntaxKind.FalseKeyword) return false;

  if (ts.isIdentifier(node)) {
    const found = findNearestSymbol(symbols, node.text, node.getStart(sourceFile));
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
        const spreadVal = astToValue(el.expression, symbols, sourceFile);
        if (Array.isArray(spreadVal)) items.push(...spreadVal);
      } else {
        const v = astToValue(el, symbols, sourceFile);
        if (v !== undefined) items.push(v);
      }
    }
    return items;
  }

  if (ts.isObjectLiteralExpression(node)) {
    const obj: Record<string, unknown> = {};
    for (const prop of node.properties) {
      if (ts.isPropertyAssignment(prop)) {
        const key = prop.name.getText(sourceFile).replace(/^['"]|['"]$/g, '');
        const value = astToValue(prop.initializer, symbols, sourceFile);
        if (value !== undefined) obj[key] = value;
      } else if (ts.isShorthandPropertyAssignment(prop)) {
        const key = prop.name.text;
        const found = findNearestSymbol(symbols, key, prop.getStart(sourceFile));
        if (found) {
          found.used = true;
          obj[key] = found.data;
        }
      }
    }
    return obj;
  }

  if (ts.isPropertyAccessExpression(node)) {
    const target = node.expression.getText(sourceFile);
    const key = node.name.text;
    if (target === 'ComponentType' && key in COMPONENT_TYPES) return COMPONENT_TYPES[key];
    if (target === 'ButtonStyle' && key in BUTTON_STYLES) return BUTTON_STYLES[key];
    if (target === 'Colors' && key.toLowerCase() in DISCORD_COLORS) return DISCORD_COLORS[key.toLowerCase()];
    if (target === 'SeparatorSpacingSize') return key === 'Large' ? 2 : 1;
  }

  if (ts.isNewExpression(node)) {
    const built = extractNewExpression(node, symbols, sourceFile);
    if (built) return built.data;
  }

  if (ts.isCallExpression(node)) {
    const built = extractBuilderChain(node, symbols, sourceFile);
    if (built) return built.data;
  }

  return undefined;
}

function extractNewExpression(
  node: ts.NewExpression,
  symbols: SymbolEntry[],
  sourceFile: ts.SourceFile
): { kind: 'attachment'; data: DiscordAttachment } | null {
  if (node.expression.getText(sourceFile) !== 'AttachmentBuilder') return null;
  const args = (node.arguments ?? []).map((a) => astToValue(a, symbols, sourceFile));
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
  symbols: SymbolEntry[],
  sourceFile: ts.SourceFile
): { kind: 'embed' | 'component' | 'attachment'; data: DiscordEmbed | DiscordComponent | DiscordAttachment } | null {
  const calls: Array<{ method: string; args: unknown[] }> = [];
  let current: ts.Expression = node;

  while (ts.isCallExpression(current) && ts.isPropertyAccessExpression(current.expression)) {
    const method = current.expression.name.text;
    const args = current.arguments.map((arg) => astToValue(arg, symbols, sourceFile));
    calls.unshift({ method, args });
    current = current.expression.expression;
  }

  if (!ts.isNewExpression(current)) return null;
  const className = current.expression.getText(sourceFile);

  if (className === 'AttachmentBuilder') {
    const base = extractNewExpression(current, symbols, sourceFile);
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