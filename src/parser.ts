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
  ValidationIssue,
} from './types';

const COMPONENT_TYPES: Record<string, number> = {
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

const BUTTON_STYLES: Record<string, number> = {
  Primary: 1,
  Secondary: 2,
  Success: 3,
  Danger: 4,
  Link: 5,
};

const DISCORD_COLORS: Record<string, number> = {
  Blurple: 0x5865f2,
  Green: 0x57f287,
  Yellow: 0xfee75c,
  Fuchsia: 0xeb459e,
  Red: 0xed4245,
  White: 0xffffff,
  DarkButNotBlack: 0x2c2f33,
  Purple: 0x9b59b6,
};

const V2_TYPES = new Set([9, 10, 11, 12, 13, 14, 17]);

interface SymbolEntry {
  kind: 'embed' | 'component' | 'attachment' | 'embedArray' | 'componentArray' | 'attachmentArray';
  data: unknown;
  node: ts.Expression;
  used: boolean;
}

export function parseDocument(text: string, languageId: string): ParsedPreview {
  if (languageId === 'json') {
    return parseJsonDocument(text);
  }

  const sourceFile = ts.createSourceFile(
    'preview.ts',
    text,
    ts.ScriptTarget.Latest,
    true,
    languageId === 'javascript' ? ts.ScriptKind.JS : ts.ScriptKind.TS
  );

  const symbols = new Map<string, SymbolEntry>();
  const symbolInitializerNodes = new Set<ts.Node>();

  // Passagem 1: registra variáveis locais de embeds, componentes e anexos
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

  // Passagem 2: extrai payloads de mensagens completas e expressões inline
  const visit = (node: ts.Node) => {
    if (symbolInitializerNodes.has(node)) {
      return;
    }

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

  // Inclui símbolos declarados que não foram referenciados em nenhum payload explícito
  for (const entry of symbols.values()) {
    if (entry.used) {
      continue;
    }
    if (entry.kind === 'embed') {
      standaloneEmbeds.push(entry.data as DiscordEmbed);
    } else if (entry.kind === 'component') {
      standaloneComponents.push(entry.data as DiscordComponent);
    } else if (entry.kind === 'attachment') {
      standaloneFiles.push(entry.data as DiscordAttachment);
    } else if (entry.kind === 'embedArray') {
      standaloneEmbeds.push(...(entry.data as DiscordEmbed[]));
    } else if (entry.kind === 'componentArray') {
      standaloneComponents.push(...(entry.data as DiscordComponent[]));
    } else if (entry.kind === 'attachmentArray') {
      standaloneFiles.push(...(entry.data as DiscordAttachment[]));
    }
  }

  if (standaloneEmbeds.length || standaloneComponents.length || standaloneFiles.length) {
    messages.push({
      embeds: standaloneEmbeds,
      components: standaloneComponents,
      files: standaloneFiles,
    });
  }

  return finalizePreview(messages);
}

function parseJsonDocument(text: string): ParsedPreview {
  try {
    const parsed = JSON.parse(text);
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

function finalizePreview(messages: DiscordMessageBlock[]): ParsedPreview {
  const embeds = messages.flatMap((m) => m.embeds);
  const components = messages.flatMap((m) => m.components);
  const issues = validateMessages(messages);
  return { messages, embeds, components, issues };
}

function isMessagePayload(val: unknown): val is Record<string, unknown> {
  if (!val || typeof val !== 'object' || Array.isArray(val)) {
    return false;
  }
  const obj = val as Record<string, unknown>;
  if (typeof obj.type === 'number') {
    return false;
  }
  return Boolean(
    Array.isArray(obj.embeds) ||
      Array.isArray(obj.components) ||
      Array.isArray(obj.files) ||
      Array.isArray(obj.attachments)
  );
}

function toMessageBlock(obj: Record<string, unknown>): DiscordMessageBlock | null {
  const content = typeof obj.content === 'string' ? obj.content : undefined;
  const embeds = Array.isArray(obj.embeds) ? obj.embeds.flat().filter(isLikelyEmbed) : [];
  const components = Array.isArray(obj.components) ? obj.components.flat().filter(isLikelyComponent) : [];
  const rawFiles = [
    ...(Array.isArray(obj.files) ? obj.files : []),
    ...(Array.isArray(obj.attachments) ? obj.attachments : []),
  ];
  const files = rawFiles.map(normalizeAttachment).filter((f): f is DiscordAttachment => f !== null);

  if (!content && !embeds.length && !components.length && !files.length) {
    return null;
  }
  return { content, embeds, components, files };
}

function normalizeAttachment(item: unknown): DiscordAttachment | null {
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

function isLikelyAttachment(obj: unknown): obj is DiscordAttachment {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
    return false;
  }
  const a = obj as Record<string, unknown>;
  return typeof a.name === 'string' && !('title' in a) && !('type' in a) && !('value' in a);
}

function isLikelyComponent(obj: unknown): obj is DiscordComponent {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
    return false;
  }
  const c = obj as Record<string, unknown>;
  return typeof c.type === 'number' && [1, 2, 9, 10, 11, 13, 14, 17].includes(c.type);
}

function isLikelyEmbed(obj: unknown): obj is DiscordEmbed {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
    return false;
  }
  const e = obj as Record<string, unknown>;
  if (typeof e.type === 'number') {
    return false;
  }
  if (Array.isArray(e.embeds) || Array.isArray(e.components)) {
    return false;
  }
  return Boolean(
    typeof e.title === 'string' ||
      typeof e.description === 'string' ||
      Array.isArray(e.fields) ||
      (e.footer && typeof e.footer === 'object') ||
      (e.author && typeof e.author === 'object') ||
      (e.image && typeof e.image === 'object')
  );
}

function astToValue(node: ts.Expression, symbols: Map<string, SymbolEntry>): unknown {
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
    return node.text;
  }

  if (ts.isTemplateExpression(node)) {
    let result = node.head.text;
    for (const span of node.templateSpans) {
      result += `{${span.expression.getText()}}${span.literal.text}`;
    }
    return result;
  }

  if (ts.isNumericLiteral(node)) {
    return Number(node.text);
  }

  if (node.kind === ts.SyntaxKind.TrueKeyword) {
    return true;
  }

  if (node.kind === ts.SyntaxKind.FalseKeyword) {
    return false;
  }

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
        if (Array.isArray(spreadVal)) {
          items.push(...spreadVal);
        }
      } else {
        const v = astToValue(el, symbols);
        if (v !== undefined) {
          items.push(v);
        }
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
        if (value !== undefined) {
          obj[key] = value;
        }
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
    if (target === 'ComponentType' && key in COMPONENT_TYPES) {
      return COMPONENT_TYPES[key];
    }
    if (target === 'ButtonStyle' && key in BUTTON_STYLES) {
      return BUTTON_STYLES[key];
    }
    if (target === 'Colors' && key in DISCORD_COLORS) {
      return DISCORD_COLORS[key];
    }
    if (target === 'SeparatorSpacingSize') {
      return key === 'Large' ? 2 : 1;
    }
  }

  if (ts.isNewExpression(node)) {
    const built = extractNewExpression(node, symbols);
    if (built) {
      return built.data;
    }
  }

  if (ts.isCallExpression(node)) {
    const built = extractBuilderChain(node, symbols);
    if (built) {
      return built.data;
    }
  }

  return undefined;
}

function extractNewExpression(
  node: ts.NewExpression,
  symbols: Map<string, SymbolEntry>
): { kind: 'attachment'; data: DiscordAttachment } | null {
  const className = node.expression.getText();
  if (className === 'AttachmentBuilder') {
    const args = (node.arguments ?? []).map((a) => astToValue(a, symbols));
    const source = typeof args[0] === 'string' ? args[0] : 'arquivo';
    const opts = typeof args[1] === 'object' && args[1] ? (args[1] as Record<string, unknown>) : {};
    const attachment = normalizeAttachment({
      attachment: source,
      name: typeof opts.name === 'string' ? opts.name : undefined,
      spoiler: Boolean(opts.spoiler),
    });
    if (attachment) {
      return { kind: 'attachment', data: attachment };
    }
  }
  return null;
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

  if (!ts.isNewExpression(current)) {
    return null;
  }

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
      if (method === 'setSpoiler' && typeof args[0] === 'boolean') {
        container.spoiler = args[0];
      }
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

function validateMessages(messages: DiscordMessageBlock[]): ValidationIssue[] {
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