// src/parser.ts
import * as ts from 'typescript';
import {
  DiscordAttachment,
  DiscordCollapsibleItem,
  DiscordComponent,
  DiscordEmbed,
  DiscordMediaGalleryItem,
  DiscordMessageBlock,
  DiscordModal,
  DiscordOverflowMenuGroup,
  DiscordSelectOption,
  ParsedPreview,
} from './types';
import {
  BUTTON_STYLES,
  COMPONENT_TYPES,
  deriveBlockLabel,
  DISCORD_COLORS,
  finalizePreview,
  isCollapsibleItem,
  isLikelyAttachment,
  isLikelyComponent,
  isLikelyEmbed,
  isLikelyModal,
  isMediaGalleryItem,
  isMessagePayload,
  MENU_ACTION_ITEM_STYLES,
  normalizeAttachment,
  SELECT_COMPONENT_TYPES,
  TEXT_INPUT_STYLES,
  THUMBNAIL_SIZES,
  toMessageBlock,
} from './parsers/shared';
import { parsePythonDocument } from './parsers/pythonParser';
import { parseWithDataEngine } from './parsers/engines/dataEngine';
import { parseWithBuilderEngine } from './parsers/engines/builderEngine';
import { parseWithStructEngine } from './parsers/engines/structEngine';
import { BUILDER_PROFILES } from './parsers/profiles/builders';
import { STRUCT_PROFILES } from './parsers/profiles/structs';

interface SymbolEntry {
  name: string;
  kind:
    | 'primitive'
    | 'embed'
    | 'component'
    | 'modal'
    | 'attachment'
    | 'embedArray'
    | 'componentArray'
    | 'attachmentArray';
  data: unknown;
  pos: number;
  line: number;
  used: boolean;
}

interface CallbackRoot {
  paramName: string;
  className: string;
}

type BuilderResult =
  | { kind: 'embed'; data: DiscordEmbed }
  | { kind: 'component'; data: DiscordComponent }
  | { kind: 'modal'; data: DiscordModal }
  | { kind: 'attachment'; data: DiscordAttachment }
  | { kind: 'option'; data: DiscordSelectOption }
  | { kind: 'galleryItem'; data: DiscordMediaGalleryItem }
  | { kind: 'collapsibleItem'; data: DiscordCollapsibleItem }
  | { kind: 'overflowGroup'; data: DiscordOverflowMenuGroup };

const TEXT_OBJECT_KEYS = new Set([
  'content',
  'title',
  'description',
  'name',
  'value',
  'text',
  'label',
  'placeholder',
  'custom_id',
  'customId',
  'sku_id',
  'skuId',
  'url',
  'icon_url',
  'iconURL',
]);

const SELECT_BUILDER_TYPES: Record<string, number> = {
  StringSelectMenuBuilder: 3,
  SelectMenuBuilder: 3,
  UserSelectMenuBuilder: 5,
  RoleSelectMenuBuilder: 6,
  MentionableSelectMenuBuilder: 7,
  ChannelSelectMenuBuilder: 8,
};

function findSymbolBefore(symbols: SymbolEntry[], name: string, pos: number): SymbolEntry | undefined {
  let best: SymbolEntry | undefined;
  for (const s of symbols) {
    if (s.name === name && s.pos < pos && (!best || s.pos > best.pos)) {
      best = s;
    }
  }
  return best;
}

function wrapStandaloneComponent(comp: DiscordComponent): DiscordComponent {
  if (comp.type === 2 || comp.type === 25 || SELECT_COMPONENT_TYPES.has(comp.type)) {
    return { type: 1, components: [comp] };
  }
  return comp;
}

function isOverflowMenuGroup(val: unknown): val is DiscordOverflowMenuGroup {
  return Boolean(
    val &&
      typeof val === 'object' &&
      !('type' in val) &&
      Array.isArray((val as DiscordOverflowMenuGroup).components)
  );
}

function inferCallbackClass(parentClass: string, method: string): string | undefined {
  if (method === 'addItems' || method === 'setItems') {
    if (parentClass === 'CollapsibleBuilder') return 'CollapsibleItemBuilder';
    if (parentClass === 'MediaGalleryBuilder') return 'MediaGalleryItemBuilder';
    if (parentClass === 'OverflowMenuBuilder' || parentClass === 'OverflowMenuGroupBuilder' || parentClass === 'MenuActionGroupBuilder') {
      return 'MenuActionItemBuilder';
    }
  }
  if (method === 'addGroups' || method === 'setGroups' || method === 'addMenuActionGroups') {
    return 'OverflowMenuGroupBuilder';
  }
  if (method === 'addMenuActionItems') return 'MenuActionItemBuilder';
  if (method === 'addTextDisplayComponents') return 'TextDisplayBuilder';
  if (method === 'addMediaGalleryComponents') return 'MediaGalleryBuilder';
  if (method === 'addFileComponents') return 'FileBuilder';
  if (method === 'addSeparatorComponents') return 'SeparatorBuilder';
  if (method === 'addActionRowComponents') return 'ActionRowBuilder';
  if (method === 'addSectionComponents') return 'SectionBuilder';
  if (method === 'addCollapsibleComponents') return 'CollapsibleBuilder';
  if (method === 'addLabelComponents') return 'LabelBuilder';
  if (method === 'setButtonAccessory') return 'ButtonBuilder';
  if (method === 'setThumbnailAccessory') return 'ThumbnailBuilder';
  if (method === 'setOverflowMenuAccessory') return 'OverflowMenuBuilder';
  if (method === 'setColorPickerComponent') return 'ColorPickerBuilder';
  if (method === 'setTextInputComponent') return 'TextInputBuilder';
  if (method === 'setStringSelectMenuComponent') return 'StringSelectMenuBuilder';
  if (method === 'setUserSelectMenuComponent') return 'UserSelectMenuBuilder';
  if (method === 'setRoleSelectMenuComponent') return 'RoleSelectMenuBuilder';
  if (method === 'setMentionableSelectMenuComponent') return 'MentionableSelectMenuBuilder';
  if (method === 'setChannelSelectMenuComponent') return 'ChannelSelectMenuBuilder';
  if (method === 'addOptions' || method === 'setOptions') return 'StringSelectMenuOptionBuilder';
  return undefined;
}

export function parseDocument(text: string, languageId: string): ParsedPreview {
  const lang = languageId.toLowerCase();

  // Motor de Dados (JSON, JSONC, YAML)
  if (lang === 'json' || lang === 'jsonc') {
    return parseWithDataEngine(text, 'json');
  }
  if (lang === 'yaml' || lang === 'yml') {
    return parseWithDataEngine(text, 'yaml');
  }

  // Parser especializado para Python
  if (lang === 'python') {
    return parsePythonDocument(text);
  }

  // Motor de Builders (Java, C#, Rust, C++)
  if (lang === 'java') {
    return parseWithBuilderEngine(text, BUILDER_PROFILES.java);
  }
  if (lang === 'csharp' || lang === 'cs') {
    return parseWithBuilderEngine(text, BUILDER_PROFILES.csharp);
  }
  if (lang === 'rust' || lang === 'rs') {
    return parseWithBuilderEngine(text, BUILDER_PROFILES.rust);
  }
  if (lang === 'cpp' || lang === 'c++' || lang === 'cc' || lang === 'hpp') {
    return parseWithBuilderEngine(text, BUILDER_PROFILES.cpp);
  }

  // Motor de Estruturas / Tabelas (Go, Lua, PHP)
  if (lang === 'go') {
    return parseWithStructEngine(text, STRUCT_PROFILES.go);
  }
  if (lang === 'lua') {
    return parseWithStructEngine(text, STRUCT_PROFILES.lua);
  }
  if (lang === 'php') {
    return parseWithStructEngine(text, STRUCT_PROFILES.php);
  }

  // Híbrido para Kotlin (JDA builders + Kord DSL)
  if (lang === 'kotlin' || lang === 'kt') {
    const fromBuilders = parseWithBuilderEngine(text, BUILDER_PROFILES.kotlin);
    const fromDsl = parseWithStructEngine(text, STRUCT_PROFILES.kotlin);
    return finalizePreview([...fromBuilders.messages, ...fromDsl.messages]);
  }

  // Parser AST dedicado para TypeScript / JavaScript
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
    scriptKindMap[lang] ?? ts.ScriptKind.TS
  );

  const getLine = (node: ts.Node) =>
    sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile)).line + 1;

  const symbols: SymbolEntry[] = [];
  const symbolInitializerNodes = new Set<ts.Node>();

  // Passagem 1: coleta primitivas locais, embeds, componentes, modals e anexos com posição
  const collectSymbols = (node: ts.Node) => {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer) {
      const name = node.name.text;
      const pos = node.getStart(sourceFile);
      const line = getLine(node);
      const val = astToValue(node.initializer, symbols, pos);

      if (typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean') {
        symbols.push({ name, kind: 'primitive', data: val, pos, line, used: true });
      } else if (isLikelyModal(val)) {
        symbols.push({ name, kind: 'modal', data: val, pos, line, used: false });
        symbolInitializerNodes.add(node.initializer);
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

      if (isMessagePayload(val) || isLikelyModal(val)) {
        const msg = toMessageBlock(val as Record<string, unknown>, line, seq++, varName);
        if (msg) {
          messages.push(msg);
          return;
        }
      }
      if (isLikelyComponent(val)) {
        const block = { embeds: [], components: [wrapStandaloneComponent(val)], files: [] };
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
          const block = { embeds: [built.data], components: [], files: [] };
          messages.push({
            id: `ts-b-embed-${line}-${seq}`,
            label: deriveBlockLabel(block, undefined, seq++),
            line,
            ...block,
          });
          return;
        }
        if (built.kind === 'modal') {
          const block = { embeds: [], components: [], files: [], modals: [built.data] };
          messages.push({
            id: `ts-b-modal-${line}-${seq}`,
            label: deriveBlockLabel(block, undefined, seq++),
            line,
            ...block,
          });
          return;
        }
        if (built.kind === 'component') {
          const block = { embeds: [], components: [wrapStandaloneComponent(built.data)], files: [] };
          messages.push({
            id: `ts-b-comp-${line}-${seq}`,
            label: deriveBlockLabel(block, undefined, seq++),
            line,
            ...block,
          });
          return;
        }
        if (built.kind === 'attachment') {
          const block = { embeds: [], components: [], files: [built.data] };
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
    } else if (entry.kind === 'modal') {
      const block = { embeds: [], components: [], files: [], modals: [entry.data as DiscordModal] };
      messages.push({
        id: `ts-var-modal-${entry.line}-${seq}`,
        label: deriveBlockLabel(block, entry.name, seq++),
        line: entry.line,
        ...block,
      });
    } else if (entry.kind === 'component') {
      const comp = entry.data as DiscordComponent;
      const block = { embeds: [], components: [wrapStandaloneComponent(comp)], files: [] };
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

function evaluateBuilderArg(
  arg: ts.Expression,
  fallbackClassName: string | undefined,
  symbols: SymbolEntry[],
  pos: number
): unknown {
  if (fallbackClassName && (ts.isArrowFunction(arg) || ts.isFunctionExpression(arg))) {
    const param = arg.parameters[0];
    const paramName = param && ts.isIdentifier(param.name) ? param.name.text : undefined;
    if (paramName) {
      let bodyExpr: ts.Expression | undefined;
      if (ts.isBlock(arg.body)) {
        const ret = arg.body.statements.find(ts.isReturnStatement);
        bodyExpr = ret?.expression;
      } else {
        bodyExpr = arg.body;
      }
      if (bodyExpr && ts.isCallExpression(bodyExpr)) {
        const built = extractBuilderChain(bodyExpr, symbols, pos, {
          paramName,
          className: fallbackClassName,
        });
        if (built) return built.data;
      }
    }
  }
  return astToValue(arg, symbols, pos);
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
        } else if (value === undefined && (key === 'color' || key === 'accent_color' || key === 'default')) {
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
    if (target === 'MenuActionItemStyle' && key in MENU_ACTION_ITEM_STYLES) return MENU_ACTION_ITEM_STYLES[key];
    if (target === 'ThumbnailSize' && key in THUMBNAIL_SIZES) return THUMBNAIL_SIZES[key];
    if (target === 'TextInputStyle' && key in TEXT_INPUT_STYLES) return TEXT_INPUT_STYLES[key];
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
  pos: number,
  callbackRoot?: CallbackRoot
): BuilderResult | null {
  const rawCalls: Array<{ method: string; rawArgs: readonly ts.Expression[] }> = [];
  let current: ts.Expression = node;

  while (ts.isCallExpression(current) && ts.isPropertyAccessExpression(current.expression)) {
    rawCalls.unshift({
      method: current.expression.name.text,
      rawArgs: current.arguments,
    });
    current = current.expression.expression;
  }

  let className: string | undefined;
  let newExpr: ts.NewExpression | undefined;

  if (ts.isNewExpression(current)) {
    className = current.expression.getText();
    newExpr = current;
  } else if (callbackRoot && ts.isIdentifier(current) && current.text === callbackRoot.paramName) {
    className = callbackRoot.className;
  } else {
    return null;
  }

  const calls = rawCalls.map(({ method, rawArgs }) => {
    const fallbackClass = inferCallbackClass(className!, method);
    const args = rawArgs.map((arg) => evaluateBuilderArg(arg, fallbackClass, symbols, pos));
    return { method, rawArgs, args };
  });

  if (className === 'AttachmentBuilder') {
    const base = newExpr ? extractNewExpression(newExpr, symbols, pos) : null;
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

  if (className === 'ModalBuilder') {
    const modal: DiscordModal = { title: 'Modal', components: [] };
    for (const { method, rawArgs, args } of calls) {
      if (method === 'setTitle') modal.title = astToText(rawArgs[0], symbols, pos) ?? 'Modal';
      if (method === 'setCustomId') modal.custom_id = astToText(rawArgs[0], symbols, pos);
      if (method === 'addComponents' || method === 'addLabelComponents' || method === 'addTextDisplayComponents') {
        const flat = args.flat().filter((item): item is DiscordComponent => isLikelyComponent(item));
        for (const item of flat) {
          if (item.type === 4) {
            modal.components.push({ type: 1, components: [item] });
          } else if (item.type === 28) {
            modal.components.push({ type: 18, label: item.label ?? 'Cor', component: item });
          } else {
            modal.components.push(item);
          }
        }
      }
    }
    return { kind: 'modal', data: modal };
  }

  if (className === 'LabelBuilder') {
    const labelComp: DiscordComponent = { type: 18 };
    for (const { method, rawArgs, args } of calls) {
      if (method === 'setLabel') labelComp.label = astToText(rawArgs[0], symbols, pos);
      if (method === 'setDescription') labelComp.description = astToText(rawArgs[0], symbols, pos);
      if (method.endsWith('Component') && isLikelyComponent(args[0])) {
        labelComp.component = args[0];
      }
    }
    return { kind: 'component', data: labelComp };
  }

  if (className === 'ColorPickerBuilder') {
    const picker: DiscordComponent = { type: 28 };
    for (const { method, rawArgs, args } of calls) {
      if (method === 'setCustomId') picker.custom_id = astToText(rawArgs[0], symbols, pos);
      if (method === 'setDefault' || method === 'setDefaultColor' || method === 'setValue') {
        picker.default = astToColor(rawArgs[0], symbols, pos);
      }
      if (method === 'setRequired' && typeof args[0] === 'boolean') picker.required = args[0];
    }
    return { kind: 'component', data: picker };
  }

  if (className === 'TextInputBuilder') {
    const inp: DiscordComponent = { type: 4, style: 1 };
    for (const { method, rawArgs, args } of calls) {
      if (method === 'setCustomId') inp.custom_id = astToText(rawArgs[0], symbols, pos);
      if (method === 'setLabel') inp.label = astToText(rawArgs[0], symbols, pos);
      if (method === 'setStyle' && typeof args[0] === 'number') inp.style = args[0];
      if (method === 'setPlaceholder') inp.placeholder = astToText(rawArgs[0], symbols, pos);
      if (method === 'setValue') inp.value = astToText(rawArgs[0], symbols, pos);
      if (method === 'setRequired' && typeof args[0] === 'boolean') inp.required = args[0];
      if (method === 'setMinLength' && typeof args[0] === 'number') inp.min_length = args[0];
      if (method === 'setMaxLength' && typeof args[0] === 'number') inp.max_length = args[0];
    }
    return { kind: 'component', data: inp };
  }

  if (className === 'StringSelectMenuOptionBuilder') {
    const opt: DiscordSelectOption = { label: '' };
    for (const { method, rawArgs, args } of calls) {
      if (method === 'setLabel') opt.label = astToText(rawArgs[0], symbols, pos) ?? '';
      if (method === 'setValue') opt.value = astToText(rawArgs[0], symbols, pos);
      if (method === 'setDescription') opt.description = astToText(rawArgs[0], symbols, pos);
      if (method === 'setEmoji') opt.emoji = astToText(rawArgs[0], symbols, pos);
      if (method === 'setDefault' && typeof args[0] === 'boolean') opt.default = args[0];
    }
    return { kind: 'option', data: opt };
  }

  if (className in SELECT_BUILDER_TYPES) {
    const sel: DiscordComponent = { type: SELECT_BUILDER_TYPES[className] };
    for (const { method, rawArgs, args } of calls) {
      if (method === 'setCustomId') sel.custom_id = astToText(rawArgs[0], symbols, pos);
      if (method === 'setPlaceholder') sel.placeholder = astToText(rawArgs[0], symbols, pos);
      if (method === 'setMinValues' && typeof args[0] === 'number') sel.min_values = args[0];
      if (method === 'setMaxValues' && typeof args[0] === 'number') sel.max_values = args[0];
      if (method === 'setDisabled' && typeof args[0] === 'boolean') sel.disabled = args[0];
      if (method === 'addOptions' || method === 'setOptions') {
        const flat = args
          .flat()
          .filter((item): item is DiscordSelectOption => Boolean(item && typeof item === 'object' && 'label' in item));
        sel.options = method === 'setOptions' ? flat : [...(sel.options ?? []), ...flat];
      }
    }
    return { kind: 'component', data: sel };
  }

  if (className === 'CollapsibleItemBuilder') {
    const item: DiscordCollapsibleItem = { label: 'Detalhes', components: [] };
    for (const { method, rawArgs, args } of calls) {
      if (method === 'setLabel') item.label = astToText(rawArgs[0], symbols, pos) ?? 'Detalhes';
      if (method === 'setDescription') item.description = astToText(rawArgs[0], symbols, pos);
      if (method === 'setExpanded' && typeof args[0] === 'boolean') item.expanded = args[0];
      if (method.startsWith('add')) {
        const flat = args.flat().filter((c): c is DiscordComponent => isLikelyComponent(c));
        item.components.push(...flat);
      }
    }
    return { kind: 'collapsibleItem', data: item };
  }

  if (className === 'CollapsibleBuilder') {
    const collapsible: DiscordComponent = { type: 24, items: [] };
    for (const { method, args } of calls) {
      if (method === 'addItems' || method === 'setItems') {
        const flat = args.flat().filter((it): it is DiscordCollapsibleItem => isCollapsibleItem(it));
        collapsible.items = method === 'setItems' ? flat : [...(collapsible.items ?? []), ...flat];
      }
    }
    return { kind: 'component', data: collapsible };
  }

  if (className === 'MenuActionItemBuilder') {
    const item: DiscordComponent = { type: 26, style: 1 };
    for (const { method, rawArgs, args } of calls) {
      if (method === 'setLabel') item.label = astToText(rawArgs[0], symbols, pos);
      if (method === 'setDescription') item.description = astToText(rawArgs[0], symbols, pos);
      if (method === 'setStyle' && typeof args[0] === 'number') item.style = args[0];
      if (method === 'setCustomId') item.custom_id = astToText(rawArgs[0], symbols, pos);
      if (method === 'setURL') {
        item.url = astToText(rawArgs[0], symbols, pos);
        item.style = 3;
      }
      if (method === 'setEmoji') item.emoji = astToText(rawArgs[0], symbols, pos);
      if (method === 'setDisabled' && typeof args[0] === 'boolean') item.disabled = args[0];
    }
    return { kind: 'component', data: item };
  }

  if (className === 'OverflowMenuGroupBuilder' || className === 'MenuActionGroupBuilder') {
    const group: DiscordOverflowMenuGroup = { components: [] };
    for (const { method, rawArgs, args } of calls) {
      if (method === 'setLabel') group.label = astToText(rawArgs[0], symbols, pos);
      if (method === 'addItems' || method === 'setItems' || method === 'addComponents' || method === 'addMenuActionItems') {
        const flat = args.flat().filter((c): c is DiscordComponent => isLikelyComponent(c));
        group.components = method === 'setItems' ? flat : [...group.components, ...flat];
      }
    }
    return { kind: 'overflowGroup', data: group };
  }

  if (className === 'OverflowMenuBuilder') {
    const menu: DiscordComponent = { type: 25, groups: [] };
    for (const { method, args } of calls) {
      if (method === 'setDisabled' && typeof args[0] === 'boolean') menu.disabled = args[0];
      if (method === 'addGroups' || method === 'setGroups' || method === 'addMenuActionGroups') {
        const flat = args.flat().filter(isOverflowMenuGroup);
        menu.groups = method === 'setGroups' ? flat : [...(menu.groups ?? []), ...flat];
      }
      if (method === 'addItems' || method === 'setItems' || method === 'addMenuActionItems') {
        const items = args.flat().filter((c): c is DiscordComponent => isLikelyComponent(c));
        if (items.length) {
          menu.groups = [...(menu.groups ?? []), { components: items }];
        }
      }
    }
    return { kind: 'component', data: menu };
  }

  if (className === 'MediaGalleryItemBuilder') {
    const item: DiscordMediaGalleryItem = { media: { url: '' } };
    for (const { method, rawArgs, args } of calls) {
      if (method === 'setURL') item.media = { url: astToText(rawArgs[0], symbols, pos) ?? '' };
      if (method === 'setDescription') item.description = astToText(rawArgs[0], symbols, pos);
      if (method === 'setSpoiler' && typeof args[0] === 'boolean') item.spoiler = args[0];
    }
    return { kind: 'galleryItem', data: item };
  }

  if (className === 'MediaGalleryBuilder') {
    const gallery: DiscordComponent = { type: 12, items: [] };
    for (const { method, args } of calls) {
      if (method === 'addItems' || method === 'setItems') {
        const flat = args.flat().filter((it): it is DiscordMediaGalleryItem => isMediaGalleryItem(it));
        gallery.items = method === 'setItems' ? flat : [...(gallery.items ?? []), ...flat];
      }
    }
    return { kind: 'component', data: gallery };
  }

  if (className === 'SectionBuilder') {
    const section: DiscordComponent = { type: 9, components: [] };
    for (const { method, args } of calls) {
      if (method === 'addTextDisplayComponents') {
        const flat = args.flat().filter((item): item is DiscordComponent => isLikelyComponent(item));
        section.components?.push(...flat);
      } else if (
        method === 'setButtonAccessory' ||
        method === 'setThumbnailAccessory' ||
        method === 'setOverflowMenuAccessory'
      ) {
        if (isLikelyComponent(args[0])) section.accessory = args[0];
      }
    }
    return { kind: 'component', data: section };
  }

  if (className === 'ThumbnailBuilder') {
    const thumb: DiscordComponent = { type: 11 };
    for (const { method, rawArgs, args } of calls) {
      if (method === 'setURL') {
        const url = astToText(rawArgs[0], symbols, pos);
        if (url) thumb.media = { url };
      }
      if (method === 'setDescription') thumb.description = astToText(rawArgs[0], symbols, pos);
      if (method === 'setSize' && typeof args[0] === 'number') thumb.size = args[0];
      if (method === 'setSpoiler' && typeof args[0] === 'boolean') thumb.spoiler = args[0];
    }
    return { kind: 'component', data: thumb };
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
      if (method === 'addComponents' || method === 'setComponents') {
        const flat = args.flat().filter((item): item is DiscordComponent => isLikelyComponent(item));
        row.components = method === 'setComponents' ? flat : [...(row.components ?? []), ...flat];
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
      if (method === 'setSKUId' || method === 'setSkuId') {
        btn.sku_id = astToText(rawArgs[0], symbols, pos);
        btn.style = 6;
      }
      if (method === 'setURL') {
        btn.url = astToText(rawArgs[0], symbols, pos);
        btn.style = 5;
      }
      if (method === 'setDisabled' && typeof args[0] === 'boolean') btn.disabled = args[0];
      if (method === 'setEmoji') btn.emoji = astToText(rawArgs[0], symbols, pos);
    }
    return { kind: 'component', data: btn };
  }

  return null;
}