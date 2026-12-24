// src/parsers/discordMapper.ts
import {
  DiscordComponent,
  DiscordEmbed,
  DiscordMessageBlock,
  DiscordModal,
  DiscordSelectOption,
} from '../types';
import {
  BUTTON_STYLES,
  COMPONENT_TYPES,
  MENU_ACTION_ITEM_STYLES,
  PrimitiveConst,
  ScanOptions,
  TEXT_INPUT_STYLES,
  THUMBNAIL_SIZES,
  deriveBlockLabel,
  isLikelyComponent,
  isLikelyEmbed,
  isLikelyModal,
  isMessagePayload,
  parseColorValue,
  resolveDynamicText,
  splitTopLevel,
  toMessageBlock,
  unquoteString,
} from './shared';

export interface BuilderCall {
  method: string;
  args: string[];
}

export type BuilderKind =
  | 'embed'
  | 'button'
  | 'select'
  | 'textInput'
  | 'modal'
  | 'actionRow'
  | 'container'
  | 'textDisplay'
  | 'section'
  | 'thumbnail'
  | 'separator'
  | 'mediaGallery'
  | 'file'
  | 'label'
  | 'collapsible'
  | 'overflowMenu'
  | 'menuActionItem'
  | 'colorPicker';

export function normalizeMethodName(raw: string): string {
  const trimmed = raw.trim();
  const stripped = trimmed
    .replace(/^(?:set|with|add|append|put)_/i, '')
    .replace(/^(?:set|with|add|append|put)(?=[A-Z])/, '');
  return stripped.replace(/[_-]/g, '').toLowerCase();
}

export function stripNamedParam(arg: string): { name?: string; value: string } {
  const match = arg.trim().match(/^([a-zA-Z_][\w]*)\s*[:=]\s*([\s\S]+)$/);
  if (match && !arg.trim().startsWith('http://') && !arg.trim().startsWith('https://')) {
    return { name: match[1].toLowerCase(), value: match[2].trim() };
  }
  return { value: arg.trim() };
}

export function parseBoolArg(raw: string | undefined): boolean | undefined {
  if (!raw) return undefined;
  const v = stripNamedParam(raw).value.toLowerCase();
  if (v === 'true') return true;
  if (v === 'false') return false;
  return undefined;
}

export function parseStyleValue(
  raw: string | number | undefined,
  mode: 'button' | 'textInput' | 'menuActionItem' | boolean = 'button'
): number | undefined {
  if (typeof raw === 'number') return raw;
  if (!raw) return undefined;
  const s = stripNamedParam(String(raw)).value.trim();
  if (/^\d+$/.test(s)) return Number(s);

  const normalizedMode = mode === true ? 'textInput' : mode === false ? 'button' : mode;
  const token = (s.split(/[.:]/).pop() ?? s).replace(/[_-]/g, '').toLowerCase();

  if (normalizedMode === 'textInput') {
    if (token === 'paragraph' || token === 'multiline' || token === 'long') return TEXT_INPUT_STYLES.Paragraph;
    if (token === 'short' || token === 'singleline') return TEXT_INPUT_STYLES.Short;
    return undefined;
  }

  if (normalizedMode === 'menuActionItem') {
    for (const [k, v] of Object.entries(MENU_ACTION_ITEM_STYLES)) {
      if (k.toLowerCase() === token) return v;
    }
    return undefined;
  }

  for (const [k, v] of Object.entries(BUTTON_STYLES)) {
    if (k.toLowerCase() === token) return v;
  }
  if (token === 'blurple') return 1;
  if (token === 'grey' || token === 'gray') return 2;
  if (token === 'green') return 3;
  if (token === 'red') return 4;
  return undefined;
}

export function parseThumbnailSizeValue(raw: string | number | undefined): number | undefined {
  if (typeof raw === 'number') return raw;
  if (!raw) return undefined;
  const s = stripNamedParam(String(raw)).value.trim();
  if (/^\d+$/.test(s)) return Number(s);
  const token = (s.split(/[.:]/).pop() ?? s).replace(/[_-]/g, '').toLowerCase();
  for (const [k, v] of Object.entries(THUMBNAIL_SIZES)) {
    if (k.toLowerCase() === token) return v;
  }
  return undefined;
}

export function parseComponentTypeValue(raw: string | number | undefined): number | undefined {
  if (typeof raw === 'number') return raw;
  if (!raw) return undefined;
  const s = String(raw).trim();
  if (/^\d+$/.test(s)) return Number(s);
  const token = (s.split(/[.:]/).pop() ?? s).replace(/^(?:cot_|component_)/i, '').replace(/[_-]/g, '').toLowerCase();
  for (const [k, v] of Object.entries(COMPONENT_TYPES)) {
    if (k.toLowerCase() === token) return v;
  }
  if (token === 'selectmenu') return 3;
  return undefined;
}

function extractNestedString(
  raw: string,
  constants: Map<string, PrimitiveConst>,
  opts: ScanOptions
): { first?: string; second?: string } {
  const s = stripNamedParam(raw).value;

  const ctorArgsMatch = s.match(/^[a-zA-Z_][\w:<>.\s]*\(([\s\S]*)\)/);
  if (ctorArgsMatch && !s.startsWith('(')) {
    const innerArgs = splitTopLevel(ctorArgsMatch[1], ',', opts);
    const first = innerArgs[0] ? resolveDynamicText(stripNamedParam(innerArgs[0]).value, constants, opts) : undefined;
    const second = innerArgs[1] ? resolveDynamicText(stripNamedParam(innerArgs[1]).value, constants, opts) : undefined;
    const iconCall = s.match(/\.(?:icon_url|WithIconUrl|setIconUrl|iconUrl)\s*\(([^)]+)\)/i);
    return {
      first,
      second: iconCall ? resolveDynamicText(iconCall[1], constants, opts) : second,
    };
  }

  const textAssign = s.match(/(?:Text|Name|WithText|WithName)\s*(?:=|\()\s*([^;)\n,}]+)/i);
  if (textAssign) {
    const iconAssign = s.match(/(?:IconUrl|WithIconUrl)\s*(?:=|\()\s*([^;)\n,}]+)/i);
    return {
      first: resolveDynamicText(textAssign[1], constants, opts),
      second: iconAssign ? resolveDynamicText(iconAssign[1], constants, opts) : undefined,
    };
  }

  return { first: resolveDynamicText(s, constants, opts) };
}

export function mapCallsToEmbed(
  calls: BuilderCall[],
  constants: Map<string, PrimitiveConst>,
  opts: ScanOptions
): DiscordEmbed {
  const embed: DiscordEmbed = {};

  for (const call of calls) {
    const key = normalizeMethodName(call.method);
    const args = call.args;

    if (key === 'title' && args[0]) {
      embed.title = resolveDynamicText(stripNamedParam(args[0]).value, constants, opts);
      if (args[1]) {
        embed.url = resolveDynamicText(stripNamedParam(args[1]).value, constants, opts);
      }
    } else if (key === 'description' && args[0]) {
      embed.description = resolveDynamicText(stripNamedParam(args[0]).value, constants, opts);
    } else if (key === 'url' && args[0]) {
      embed.url = resolveDynamicText(stripNamedParam(args[0]).value, constants, opts);
    } else if ((key === 'color' || key === 'colour') && args[0]) {
      embed.color = parseColorValue(stripNamedParam(args[0]).value, constants);
    } else if (key === 'timestamp' || key === 'currenttimestamp') {
      embed.timestamp = args[0]
        ? resolveDynamicText(stripNamedParam(args[0]).value, constants, opts) ?? true
        : true;
    } else if (key === 'thumbnail' && args[0]) {
      const url = extractNestedString(args[0], constants, opts).first;
      if (url) embed.thumbnail = { url };
    } else if (key === 'image' && args[0]) {
      const url = extractNestedString(args[0], constants, opts).first;
      if (url) embed.image = { url };
    } else if (key === 'footer' && args[0]) {
      if (args.length >= 2) {
        embed.footer = {
          text: resolveDynamicText(stripNamedParam(args[0]).value, constants, opts),
          icon_url: resolveDynamicText(stripNamedParam(args[1]).value, constants, opts),
        };
      } else {
        const parsed = extractNestedString(args[0], constants, opts);
        embed.footer = { text: parsed.first, icon_url: parsed.second };
      }
    } else if (key === 'author' && args[0]) {
      if (args.length >= 2) {
        const name = resolveDynamicText(stripNamedParam(args[0]).value, constants, opts);
        const second = resolveDynamicText(stripNamedParam(args[1]).value, constants, opts);
        const third = args[2] ? resolveDynamicText(stripNamedParam(args[2]).value, constants, opts) : undefined;
        embed.author = third
          ? { name, url: second, icon_url: third }
          : { name, icon_url: second };
      } else {
        const parsed = extractNestedString(args[0], constants, opts);
        embed.author = { name: parsed.first, icon_url: parsed.second };
      }
    } else if ((key === 'field' || key === 'blankfield') && (args.length > 0 || key === 'blankfield')) {
      if (!embed.fields) embed.fields = [];
      if (key === 'blankfield') {
        embed.fields.push({ name: '\u200b', value: '\u200b', inline: parseBoolArg(args[0]) });
      } else if (args.length >= 2) {
        embed.fields.push({
          name: resolveDynamicText(stripNamedParam(args[0]).value, constants, opts) ?? '',
          value: resolveDynamicText(stripNamedParam(args[1]).value, constants, opts) ?? '',
          inline: parseBoolArg(args[2]),
        });
      }
    }
  }

  return embed;
}

export function mapCallsToComponent(
  kind: BuilderKind,
  calls: BuilderCall[],
  constants: Map<string, PrimitiveConst>,
  opts: ScanOptions,
  children: DiscordComponent[] = [],
  defaultStyle?: number,
  defaultComponentType?: number
): DiscordComponent {
  const defaultTypeByKind: Record<BuilderKind, number> = {
    embed: 1,
    actionRow: 1,
    button: 2,
    select: 3,
    textInput: 4,
    modal: 1,
    section: 9,
    textDisplay: 10,
    thumbnail: 11,
    mediaGallery: 12,
    file: 13,
    separator: 14,
    container: 17,
    label: 18,
    collapsible: 24,
    overflowMenu: 25,
    menuActionItem: 26,
    colorPicker: 28,
  };

  const comp: DiscordComponent = {
    type: defaultComponentType ?? defaultTypeByKind[kind],
  };

  if (defaultStyle !== undefined) {
    comp.style = defaultStyle;
  }

  for (const call of calls) {
    const key = normalizeMethodName(call.method);
    const args = call.args;

    if (key === 'type' && args[0]) {
      const parsedType = parseComponentTypeValue(stripNamedParam(args[0]).value);
      if (parsedType !== undefined) comp.type = parsedType;
    } else if (key === 'label' && args[0]) {
      comp.label = resolveDynamicText(stripNamedParam(args[0]).value, constants, opts);
    } else if (key === 'description' && args[0]) {
      comp.description = resolveDynamicText(stripNamedParam(args[0]).value, constants, opts);
    } else if (key === 'customid' && args[0]) {
      comp.custom_id = resolveDynamicText(stripNamedParam(args[0]).value, constants, opts);
    } else if (key === 'skuid' && args[0]) {
      comp.sku_id = resolveDynamicText(stripNamedParam(args[0]).value, constants, opts);
      if (comp.type === 2) comp.style = 6;
    } else if (key === 'style' && args[0]) {
      const mode = comp.type === 4 ? 'textInput' : comp.type === 26 ? 'menuActionItem' : 'button';
      const parsedStyle = parseStyleValue(args[0], mode);
      if (parsedStyle !== undefined) comp.style = parsedStyle;
    } else if (key === 'url' && args[0]) {
      const url = resolveDynamicText(stripNamedParam(args[0]).value, constants, opts);
      if (comp.type === 11 && url) {
        comp.media = { url };
      } else {
        comp.url = url;
        if (comp.type === 2 && !comp.style) comp.style = 5;
        if (comp.type === 26 && !comp.style) comp.style = 3;
      }
    } else if (key === 'size' && args[0]) {
      const parsedSize = parseThumbnailSizeValue(args[0]);
      if (parsedSize !== undefined) comp.size = parsedSize;
    } else if (key === 'emoji' && args[0]) {
      comp.emoji = extractNestedString(args[0], constants, opts).first;
    } else if (key === 'disabled') {
      comp.disabled = args[0] ? (parseBoolArg(args[0]) ?? true) : true;
    } else if (key === 'placeholder' && args[0]) {
      comp.placeholder = resolveDynamicText(stripNamedParam(args[0]).value, constants, opts);
    } else if (key === 'minvalues' && args[0]) {
      const n = Number(stripNamedParam(args[0]).value);
      if (!Number.isNaN(n)) comp.min_values = n;
    } else if (key === 'maxvalues' && args[0]) {
      const n = Number(stripNamedParam(args[0]).value);
      if (!Number.isNaN(n)) comp.max_values = n;
    } else if (key === 'value' && args[0]) {
      if (comp.type === 28) {
        comp.default = parseColorValue(stripNamedParam(args[0]).value, constants);
      } else {
        comp.value = resolveDynamicText(stripNamedParam(args[0]).value, constants, opts);
      }
    } else if ((key === 'default' || key === 'defaultcolor' || key === 'color' || key === 'colour') && args[0]) {
      if (comp.type === 28) {
        comp.default = parseColorValue(stripNamedParam(args[0]).value, constants);
      }
    } else if (key === 'required') {
      comp.required = args[0] ? (parseBoolArg(args[0]) ?? true) : true;
    } else if (key === 'content' && args[0]) {
      comp.content = resolveDynamicText(stripNamedParam(args[0]).value, constants, opts);
    } else if (key === 'accentcolor' && args[0]) {
      comp.accent_color = parseColorValue(stripNamedParam(args[0]).value, constants);
    } else if (key === 'divider' && args[0]) {
      comp.divider = parseBoolArg(args[0]);
    } else if (key === 'spacing' && args[0]) {
      const s = stripNamedParam(args[0]).value.toLowerCase();
      comp.spacing = s.includes('large') || s === '2' ? 2 : 1;
    } else if (key === 'spoiler') {
      comp.spoiler = args[0] ? (parseBoolArg(args[0]) ?? true) : true;
    } else if ((key === 'option' || key === 'selectoption') && args[0]) {
      if (!comp.options) comp.options = [];
      const opt: DiscordSelectOption = {
        label: resolveDynamicText(stripNamedParam(args[0]).value, constants, opts) ?? '',
        value: args[1] ? resolveDynamicText(stripNamedParam(args[1]).value, constants, opts) : undefined,
        description: args[2] ? resolveDynamicText(stripNamedParam(args[2]).value, constants, opts) : undefined,
      };
      if (opt.label) comp.options.push(opt);
    } else if ((key === 'item' || key === 'mediaitem' || key === 'media') && args[0]) {
      if (comp.type === 24) {
        if (!comp.items) comp.items = [];
        const label = resolveDynamicText(stripNamedParam(args[0]).value, constants, opts) ?? 'Detalhes';
        const desc = args[1] ? resolveDynamicText(stripNamedParam(args[1]).value, constants, opts) : undefined;
        comp.items.push({ label, description: desc, components: [] });
      } else {
        const url = extractNestedString(args[0], constants, opts).first;
        if (comp.type === 12 && url) {
          if (!comp.items) comp.items = [];
          comp.items.push({
            media: { url },
            description: args[1] ? resolveDynamicText(stripNamedParam(args[1]).value, constants, opts) : undefined,
          });
        } else if (url) {
          comp.media = { url };
        }
      }
    } else if (key === 'file' && args[0]) {
      const url = extractNestedString(args[0], constants, opts).first;
      if (url) comp.file = { url };
    }
  }

  if (children.length > 0) {
    if (comp.type === 9) {
      const accessory = children.find((c) => c.type === 2 || c.type === 11 || c.type === 25);
      const texts = children.filter((c) => c !== accessory);
      comp.components = texts;
      if (accessory) comp.accessory = accessory;
    } else if (comp.type === 18) {
      comp.component = children[0];
    } else if (comp.type === 25) {
      const actions = children.filter((c) => c.type === 26);
      if (actions.length) {
        comp.groups = [...(comp.groups ?? []), { components: actions }];
      }
    } else if (comp.type === 24) {
      if (!comp.items?.length) {
        comp.items = [{ label: 'Detalhes', expanded: true, components: children }];
      }
    } else {
      comp.components = [...(comp.components ?? []), ...children];
    }
  }

  if (comp.type === 2 && !comp.style) {
    comp.style = comp.sku_id ? 6 : comp.url ? 5 : 1;
  }
  if (comp.type === 4 && !comp.style) {
    comp.style = 1;
  }
  if (comp.type === 26 && !comp.style) {
    comp.style = comp.url ? 3 : 1;
  }

  return comp;
}

export function mapCallsToModal(
  calls: BuilderCall[],
  constants: Map<string, PrimitiveConst>,
  opts: ScanOptions,
  children: DiscordComponent[] = []
): DiscordModal {
  const modal: DiscordModal = {
    title: 'Modal',
    components: [],
  };

  for (const call of calls) {
    const key = normalizeMethodName(call.method);
    const args = call.args;

    if (key === 'title' && args[0]) {
      modal.title = resolveDynamicText(stripNamedParam(args[0]).value, constants, opts) ?? 'Modal';
    } else if (key === 'customid' && args[0]) {
      modal.custom_id = resolveDynamicText(stripNamedParam(args[0]).value, constants, opts);
    } else if (key === 'textinput' && args.length >= 2) {
      const label = resolveDynamicText(stripNamedParam(args[0]).value, constants, opts) ?? 'Campo';
      const customId = resolveDynamicText(stripNamedParam(args[1]).value, constants, opts);
      const style = parseStyleValue(args[2], 'textInput') ?? 1;
      const placeholder = args[3] ? resolveDynamicText(stripNamedParam(args[3]).value, constants, opts) : undefined;
      modal.components.push({
        type: 1,
        components: [
          {
            type: 4,
            label,
            custom_id: customId,
            style,
            placeholder,
            required: true,
          },
        ],
      });
    }
  }

  for (const child of children) {
    if (child.type === 4) {
      modal.components.push({ type: 1, components: [child] });
    } else if (child.type === 28) {
      modal.components.push({ type: 18, label: child.label ?? 'Cor', component: child });
    } else {
      modal.components.push(child);
    }
  }

  return modal;
}

const KEY_ALIASES: Record<string, string> = {
  title: 'title',
  description: 'description',
  desc: 'description',
  url: 'url',
  color: 'color',
  colour: 'color',
  timestamp: 'timestamp',
  author: 'author',
  footer: 'footer',
  thumbnail: 'thumbnail',
  image: 'image',
  fields: 'fields',
  name: 'name',
  value: 'value',
  inline: 'inline',
  text: 'text',
  iconurl: 'icon_url',
  icon_url: 'icon_url',
  proxyiconurl: 'proxy_icon_url',
  content: 'content',
  embeds: 'embeds',
  embed: 'embed',
  components: 'components',
  component: 'component',
  files: 'files',
  attachments: 'attachments',
  modals: 'modals',
  modal: 'modal',
  type: 'type',
  style: 'style',
  label: 'label',
  emoji: 'emoji',
  customid: 'custom_id',
  custom_id: 'custom_id',
  skuid: 'sku_id',
  sku_id: 'sku_id',
  disabled: 'disabled',
  placeholder: 'placeholder',
  options: 'options',
  minvalues: 'min_values',
  maxvalues: 'max_values',
  required: 'required',
  minlength: 'min_length',
  maxlength: 'max_length',
  accentcolor: 'accent_color',
  accent_color: 'accent_color',
  accessory: 'accessory',
  media: 'media',
  size: 'size',
  items: 'items',
  groups: 'groups',
  expanded: 'expanded',
  default: 'default',
  file: 'file',
  spoiler: 'spoiler',
  divider: 'divider',
  spacing: 'spacing',
  flags: 'flags',
};

export function normalizeRawObject(val: unknown): unknown {
  if (Array.isArray(val)) {
    return val.map((item) => normalizeRawObject(item));
  }
  if (!val || typeof val !== 'object') {
    return val;
  }

  const input = val as Record<string, unknown>;
  const out: Record<string, unknown> = {};

  for (const [rawKey, rawValue] of Object.entries(input)) {
    const lookup = rawKey.replace(/[_-]/g, '').toLowerCase();
    const key = KEY_ALIASES[lookup] ?? rawKey;
    const normalizedVal = normalizeRawObject(rawValue);

    if ((key === 'thumbnail' || key === 'image') && typeof normalizedVal === 'string') {
      out[key] = { url: normalizedVal };
    } else if (key === 'footer' && typeof normalizedVal === 'string') {
      out[key] = { text: normalizedVal };
    } else if (key === 'author' && typeof normalizedVal === 'string') {
      out[key] = { name: normalizedVal };
    } else if (key === 'color' || key === 'accent_color') {
      if (typeof normalizedVal === 'string') {
        out[key] = parseColorValue(normalizedVal) ?? normalizedVal;
      } else {
        out[key] = normalizedVal;
      }
    } else if (key === 'default' && (out.type === 28 || input.type === 28 || String(input.type ?? '').toLowerCase().includes('color'))) {
      out[key] = typeof normalizedVal === 'string' ? (parseColorValue(normalizedVal) ?? normalizedVal) : normalizedVal;
    } else if (key === 'type' && typeof normalizedVal === 'string') {
      out[key] = parseComponentTypeValue(normalizedVal) ?? normalizedVal;
    } else if (key === 'size' && typeof normalizedVal === 'string') {
      out[key] = parseThumbnailSizeValue(normalizedVal) ?? normalizedVal;
    } else if (key === 'style' && typeof normalizedVal === 'string') {
      const rawType = out.type ?? input.type;
      const typeStr = String(rawType ?? '').toLowerCase();
      const mode =
        rawType === 4 || typeStr.includes('text')
          ? 'textInput'
          : rawType === 26 || typeStr.includes('menuaction')
            ? 'menuActionItem'
            : 'button';
      out[key] = parseStyleValue(normalizedVal, mode) ?? normalizedVal;
    } else if (key === 'embed' && normalizedVal && typeof normalizedVal === 'object') {
      const existing = Array.isArray(out.embeds) ? out.embeds : [];
      out.embeds = [...existing, normalizedVal];
    } else {
      out[key] = normalizedVal;
    }
  }

  if (out.type === 12 && Array.isArray(out.items)) {
    out.items = out.items.map((item) => {
      if (typeof item === 'string') return { media: { url: item } };
      if (item && typeof item === 'object') {
        const it = item as Record<string, unknown>;
        if (typeof it.url === 'string' && !it.media) {
          return { ...it, media: { url: it.url } };
        }
      }
      return item;
    });
  }

  return out;
}

export function extractBlocksFromData(
  raw: unknown,
  line = 1,
  varName?: string,
  depth = 0
): DiscordMessageBlock[] {
  if (depth > 4 || raw === null || raw === undefined) return [];
  const normalized = depth === 0 ? normalizeRawObject(raw) : raw;

  if (Array.isArray(normalized)) {
    const embeds = normalized.filter(isLikelyEmbed);
    if (embeds.length === normalized.length && embeds.length > 0) {
      return [
        {
          id: `msg-${line}-1`,
          label: deriveBlockLabel({ embeds, components: [], files: [] }, varName, 1),
          line,
          embeds,
          components: [],
          files: [],
        },
      ];
    }

    const components = normalized.filter(isLikelyComponent);
    if (components.length === normalized.length && components.length > 0) {
      return [
        {
          id: `msg-${line}-1`,
          label: deriveBlockLabel({ embeds: [], components, files: [] }, varName, 1),
          line,
          embeds: [],
          components,
          files: [],
        },
      ];
    }

    const blocks: DiscordMessageBlock[] = [];
    normalized.forEach((item, idx) => {
      blocks.push(...extractBlocksFromData(item, line, varName ? `${varName} #${idx + 1}` : undefined, depth + 1));
    });
    return blocks;
  }

  if (typeof normalized !== 'object') return [];
  const obj = normalized as Record<string, unknown>;

  if (isMessagePayload(obj) || isLikelyModal(obj)) {
    const block = toMessageBlock(obj, line, 1, varName);
    return block ? [block] : [];
  }

  if (isLikelyComponent(obj)) {
    const block = { embeds: [], components: [obj], files: [] };
    return [
      {
        id: `msg-${line}-1`,
        label: deriveBlockLabel(block, varName, 1),
        line,
        ...block,
      },
    ];
  }

  if (isLikelyEmbed(obj)) {
    const block = { embeds: [obj], components: [], files: [] };
    return [
      {
        id: `msg-${line}-1`,
        label: deriveBlockLabel(block, varName, 1),
        line,
        ...block,
      },
    ];
  }

  const nested: DiscordMessageBlock[] = [];
  for (const [key, value] of Object.entries(obj)) {
    if (value && typeof value === 'object') {
      nested.push(...extractBlocksFromData(value, line, key, depth + 1));
    }
  }
  return nested;
}

export function extractLocalConstants(
  text: string,
  patterns: RegExp[],
  opts: ScanOptions
): Map<string, PrimitiveConst> {
  const constants = new Map<string, PrimitiveConst>();
  for (const baseRegex of patterns) {
    const regex = new RegExp(baseRegex.source, baseRegex.flags.includes('g') ? baseRegex.flags : `${baseRegex.flags}g`);
    let match: RegExpExecArray | null;
    while ((match = regex.exec(text)) !== null) {
      const name = match[1]?.trim();
      const rawVal = match[2]?.trim();
      if (!name || !rawVal) continue;

      const str = unquoteString(rawVal, opts);
      if (str !== undefined) {
        constants.set(name, str);
        continue;
      }
      if (/^0[xX][0-9a-fA-F_]+$/.test(rawVal)) {
        constants.set(name, parseInt(rawVal.slice(2).replace(/_/g, ''), 16));
        continue;
      }
      if (/^\d+$/.test(rawVal)) {
        constants.set(name, Number(rawVal));
        continue;
      }
      if (rawVal === 'true' || rawVal === 'false') {
        constants.set(name, rawVal === 'true');
      }
    }
  }
  return constants;
}