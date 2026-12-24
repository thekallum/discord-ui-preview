// src/parsers/pythonParser.ts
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
} from '../types';
import {
  deriveBlockLabel,
  finalizePreview,
  findMatchingDelimiter,
  getLineNumber,
  isLikelyComponent,
  isLikelyEmbed,
  isLikelyModal,
  MENU_ACTION_ITEM_STYLES,
  normalizeAttachment,
  parseColorValue,
  PrimitiveConst,
  resolveDynamicText,
  ScanOptions,
  SELECT_COMPONENT_TYPES,
  splitTopLevel,
  THUMBNAIL_SIZES,
  unquoteString,
} from './shared';

const PY_OPTS: ScanOptions = { hashComments: true, tripleQuotes: true };

const PY_BUTTON_STYLES: Record<string, number> = {
  primary: 1,
  blurple: 1,
  secondary: 2,
  grey: 2,
  gray: 2,
  success: 3,
  green: 3,
  danger: 4,
  red: 4,
  link: 5,
  url: 5,
  premium: 6,
};

const PY_SELECT_TYPES: Record<string, number> = {
  Select: 3,
  StringSelect: 3,
  UserSelect: 5,
  RoleSelect: 6,
  MentionableSelect: 7,
  ChannelSelect: 8,
};

interface PyArgs {
  positional: string[];
  named: Record<string, string>;
}

interface PositionedEntry<T> {
  varName: string;
  pos: number;
  line: number;
  data: T;
  used: boolean;
}

function collectPythonConstants(text: string): Map<string, PrimitiveConst> {
  const constants = new Map<string, PrimitiveConst>();
  const lines = text.split('\n');

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const match = trimmed.match(/^([A-Za-z_]\w*)\s*(?::\s*[\w\[\], |]+)?\s*=\s*(.+)$/);
    if (!match) continue;

    const name = match[1];
    const rawVal = match[2].replace(/\s+#.*$/, '').trim();
    const strVal = unquoteString(rawVal);
    if (strVal !== undefined) {
      constants.set(name, strVal);
    } else if (/^0[xX][0-9a-fA-F_]+$/.test(rawVal)) {
      constants.set(name, parseInt(rawVal.slice(2).replace(/_/g, ''), 16));
    } else if (/^-?\d+(?:\.\d+)?$/.test(rawVal)) {
      constants.set(name, Number(rawVal));
    } else if (rawVal === 'True' || rawVal === 'False') {
      constants.set(name, rawVal === 'True');
    }
  }

  return constants;
}

function findNearestBefore<T>(
  list: PositionedEntry<T>[],
  varName: string,
  pos: number
): PositionedEntry<T> | undefined {
  let best: PositionedEntry<T> | undefined;
  for (const item of list) {
    if (item.varName === varName && item.pos < pos) {
      if (!best || item.pos > best.pos) best = item;
    }
  }
  return best;
}

function parsePyArgs(inner: string): PyArgs {
  const positional: string[] = [];
  const named: Record<string, string> = {};

  for (const part of splitTopLevel(inner, ',', PY_OPTS)) {
    const eqIdx = findTopLevelEquals(part);
    if (eqIdx !== -1) {
      named[part.slice(0, eqIdx).trim()] = part.slice(eqIdx + 1).trim();
    } else {
      positional.push(part);
    }
  }
  return { positional, named };
}

function findTopLevelEquals(expr: string): number {
  let paren = 0;
  let brace = 0;
  let bracket = 0;
  for (let i = 0; i < expr.length; i++) {
    const ch = expr[i];
    if (ch === '"' || ch === "'") break;
    if (ch === '(') paren++;
    else if (ch === ')') paren--;
    else if (ch === '{') brace++;
    else if (ch === '}') brace--;
    else if (ch === '[') bracket++;
    else if (ch === ']') bracket--;
    else if (
      ch === '=' &&
      expr[i + 1] !== '=' &&
      expr[i - 1] !== '!' &&
      paren === 0 &&
      brace === 0 &&
      bracket === 0
    ) {
      return i;
    }
  }
  return -1;
}

function parsePyBool(raw: string | undefined): boolean | undefined {
  if (!raw) return undefined;
  const s = raw.trim();
  if (s === 'True') return true;
  if (s === 'False') return false;
  return undefined;
}

function parsePyInt(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const s = raw.trim();
  if (/^-?\d+$/.test(s)) return Number(s);
  return undefined;
}

function parsePyButtonStyle(raw: string | undefined): number {
  if (!raw) return 1;
  const s = raw.trim();
  if (/^\d+$/.test(s)) return Number(s);
  const match = s.match(/\.([a-zA-Z_]+)$/);
  const key = (match ? match[1] : s).toLowerCase();
  return PY_BUTTON_STYLES[key] ?? 1;
}

function parsePyMenuActionStyle(raw: string | undefined): number {
  if (!raw) return 1;
  const s = raw.trim();
  if (/^\d+$/.test(s)) return Number(s);
  const token = (s.split('.').pop() ?? s).replace(/[_-]/g, '').toLowerCase();
  for (const [k, v] of Object.entries(MENU_ACTION_ITEM_STYLES)) {
    if (k.toLowerCase() === token) return v;
  }
  return 1;
}

function parsePyThumbnailSize(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const s = raw.trim();
  if (/^\d+$/.test(s)) return Number(s);
  const token = (s.split('.').pop() ?? s).replace(/[_-]/g, '').toLowerCase();
  for (const [k, v] of Object.entries(THUMBNAIL_SIZES)) {
    if (k.toLowerCase() === token) return v;
  }
  return undefined;
}

function parsePyTextStyle(raw: string | undefined): number {
  if (!raw) return 1;
  const s = raw.trim().toLowerCase();
  if (s === '2' || s.includes('paragraph') || s.includes('long')) return 2;
  return 1;
}

function splitListOrPositional(rawList: string | undefined, positional: string[]): string[] {
  const trimmed = rawList?.trim();
  if (trimmed && trimmed.startsWith('[') && trimmed.endsWith(']')) {
    return splitTopLevel(trimmed.slice(1, -1), ',', PY_OPTS);
  }
  return positional;
}

function parsePySelectOption(expr: string, constants: Map<string, PrimitiveConst>): DiscordSelectOption | null {
  const s = expr.trim();
  const m = s.match(/^(?:[a-zA-Z_][\w.]*\.)?SelectOption\s*\(/);
  if (!m) return null;
  const openIdx = s.indexOf('(');
  const closeIdx = findMatchingDelimiter(s, openIdx, '(', ')', PY_OPTS);
  if (closeIdx === -1) return null;

  const args = parsePyArgs(s.slice(openIdx + 1, closeIdx));
  const label = resolveDynamicText(args.named.label ?? args.positional[0], constants, PY_OPTS);
  if (!label) return null;
  return {
    label,
    value: resolveDynamicText(args.named.value, constants, PY_OPTS),
    description: resolveDynamicText(args.named.description, constants, PY_OPTS),
    emoji: resolveDynamicText(args.named.emoji, constants, PY_OPTS),
    default: parsePyBool(args.named.default),
  };
}

function parsePyGalleryItem(expr: string, constants: Map<string, PrimitiveConst>): DiscordMediaGalleryItem | null {
  const s = expr.trim();
  const m = s.match(/^(?:[a-zA-Z_][\w.]*\.)?MediaGalleryItem\s*\(/);
  if (!m) return null;
  const openIdx = s.indexOf('(');
  const closeIdx = findMatchingDelimiter(s, openIdx, '(', ')', PY_OPTS);
  if (closeIdx === -1) return null;

  const args = parsePyArgs(s.slice(openIdx + 1, closeIdx));
  const url = resolveDynamicText(args.named.media ?? args.named.url ?? args.positional[0], constants, PY_OPTS);
  if (!url) return null;
  return {
    media: { url },
    description: resolveDynamicText(args.named.description, constants, PY_OPTS),
    spoiler: parsePyBool(args.named.spoiler),
  };
}

function parsePyCollapsibleItem(
  expr: string,
  constants: Map<string, PrimitiveConst>
): DiscordCollapsibleItem | null {
  const s = expr.trim();
  const m = s.match(/^(?:[a-zA-Z_][\w.]*\.)?CollapsibleItem\s*\(/);
  if (!m) return null;
  const openIdx = s.indexOf('(');
  const closeIdx = findMatchingDelimiter(s, openIdx, '(', ')', PY_OPTS);
  if (closeIdx === -1) return null;

  const args = parsePyArgs(s.slice(openIdx + 1, closeIdx));
  const label = resolveDynamicText(args.named.label ?? args.positional[0], constants, PY_OPTS) ?? 'Detalhes';
  const description = resolveDynamicText(args.named.description, constants, PY_OPTS);
  const expanded = parsePyBool(args.named.expanded);

  const compExprs = args.named.components
    ? splitListOrPositional(args.named.components, [])
    : args.positional.slice(args.named.label ? 0 : 1);

  const components = compExprs
    .map((p) => parsePyComponent(p, constants))
    .filter((c): c is DiscordComponent => c !== null);

  return { label, description, expanded, components };
}

function parsePyOverflowMenuGroup(
  expr: string,
  constants: Map<string, PrimitiveConst>
): DiscordOverflowMenuGroup | null {
  const s = expr.trim();
  const m = s.match(/^(?:[a-zA-Z_][\w.]*\.)?(?:OverflowMenuGroup|MenuActionGroup)\s*\(/);
  if (!m) return null;
  const openIdx = s.indexOf('(');
  const closeIdx = findMatchingDelimiter(s, openIdx, '(', ')', PY_OPTS);
  if (closeIdx === -1) return null;

  const args = parsePyArgs(s.slice(openIdx + 1, closeIdx));
  const label = resolveDynamicText(args.named.label, constants, PY_OPTS);
  const rawItems = splitListOrPositional(args.named.items ?? args.named.components, args.positional);
  const components = rawItems
    .map((p) => parsePyComponent(p, constants))
    .filter((c): c is DiscordComponent => c !== null);

  return { label, components };
}

function parsePyComponent(expr: string, constants: Map<string, PrimitiveConst>): DiscordComponent | null {
  const s = expr.trim();
  const ctorMatch = s.match(
    /^(?:[a-zA-Z_][\w.]*\.)?(Container|TextDisplay|Separator|Section|ActionRow|Button|Thumbnail|File|TextInput|Select|StringSelect|UserSelect|RoleSelect|MentionableSelect|ChannelSelect|MediaGallery|Label|Collapsible|OverflowMenu|MenuActionItem|ColorPicker)\s*\(/
  );
  if (!ctorMatch) return null;

  const name = ctorMatch[1];
  const openIdx = s.indexOf('(');
  const closeIdx = findMatchingDelimiter(s, openIdx, '(', ')', PY_OPTS);
  if (closeIdx === -1) return null;

  const args = parsePyArgs(s.slice(openIdx + 1, closeIdx));

  if (name === 'TextDisplay') {
    const rawContent = args.named.content ?? args.positional[0];
    return { type: 10, content: resolveDynamicText(rawContent, constants, PY_OPTS) ?? '' };
  }

  if (name === 'Separator') {
    const divider = parsePyBool(args.named.divider);
    const spacingRaw = args.named.spacing ?? '';
    const spacing = /large|2/i.test(spacingRaw) ? 2 : 1;
    return { type: 14, divider: divider ?? true, spacing };
  }

  if (name === 'Thumbnail') {
    const rawUrl = args.named.media ?? args.named.url ?? args.positional[0];
    const url = resolveDynamicText(rawUrl, constants, PY_OPTS);
    return {
      type: 11,
      media: url ? { url } : undefined,
      description: resolveDynamicText(args.named.description, constants, PY_OPTS),
      size: parsePyThumbnailSize(args.named.size),
      spoiler: parsePyBool(args.named.spoiler),
    };
  }

  if (name === 'MediaGallery') {
    const rawItems = splitListOrPositional(args.named.items, args.positional);
    const items = rawItems
      .map((item) => parsePyGalleryItem(item, constants))
      .filter((it): it is DiscordMediaGalleryItem => it !== null);
    return { type: 12, items };
  }

  if (name === 'File') {
    const rawUrl = args.named.media ?? args.named.url ?? args.positional[0];
    const url = resolveDynamicText(rawUrl, constants, PY_OPTS);
    return { type: 13, file: url ? { url } : undefined, spoiler: parsePyBool(args.named.spoiler) };
  }

  if (name === 'Button') {
    const label = resolveDynamicText(args.named.label, constants, PY_OPTS);
    const emoji = resolveDynamicText(args.named.emoji, constants, PY_OPTS);
    const url = resolveDynamicText(args.named.url, constants, PY_OPTS);
    const customId = resolveDynamicText(args.named.custom_id, constants, PY_OPTS);
    const skuId = resolveDynamicText(args.named.sku_id, constants, PY_OPTS);
    const style = skuId ? 6 : url ? 5 : parsePyButtonStyle(args.named.style);
    return {
      type: 2,
      style,
      label,
      emoji,
      url,
      custom_id: customId,
      sku_id: skuId,
      disabled: parsePyBool(args.named.disabled),
    };
  }

  if (name === 'TextInput') {
    return {
      type: 4,
      label: resolveDynamicText(args.named.label ?? args.positional[0], constants, PY_OPTS),
      style: parsePyTextStyle(args.named.style),
      custom_id: resolveDynamicText(args.named.custom_id, constants, PY_OPTS),
      placeholder: resolveDynamicText(args.named.placeholder, constants, PY_OPTS),
      value: resolveDynamicText(args.named.default ?? args.named.value, constants, PY_OPTS),
      required: parsePyBool(args.named.required),
      min_length: parsePyInt(args.named.min_length),
      max_length: parsePyInt(args.named.max_length),
    };
  }

  if (name === 'ColorPicker') {
    const rawDefault = args.named.default ?? args.named.default_color ?? args.named.value;
    return {
      type: 28,
      custom_id: resolveDynamicText(args.named.custom_id ?? args.positional[0], constants, PY_OPTS),
      default: rawDefault ? parseColorValue(rawDefault, constants) : undefined,
      required: parsePyBool(args.named.required),
    };
  }

  if (name === 'Label') {
    const rawInner = args.named.component ?? args.positional[1];
    const innerComp = rawInner ? parsePyComponent(rawInner, constants) ?? undefined : undefined;
    return {
      type: 18,
      label: resolveDynamicText(args.named.text ?? args.named.label ?? args.positional[0], constants, PY_OPTS),
      description: resolveDynamicText(args.named.description, constants, PY_OPTS),
      component: innerComp,
    };
  }

  if (name === 'Collapsible') {
    const rawItems = splitListOrPositional(args.named.items, args.positional);
    const items = rawItems
      .map((item) => parsePyCollapsibleItem(item, constants))
      .filter((it): it is DiscordCollapsibleItem => it !== null);
    return { type: 24, items };
  }

  if (name === 'MenuActionItem') {
    const url = resolveDynamicText(args.named.url, constants, PY_OPTS);
    return {
      type: 26,
      label: resolveDynamicText(args.named.label ?? args.positional[0], constants, PY_OPTS),
      description: resolveDynamicText(args.named.description, constants, PY_OPTS),
      emoji: resolveDynamicText(args.named.emoji, constants, PY_OPTS),
      url,
      custom_id: resolveDynamicText(args.named.custom_id, constants, PY_OPTS),
      style: url ? 3 : parsePyMenuActionStyle(args.named.style),
      disabled: parsePyBool(args.named.disabled),
    };
  }

  if (name === 'OverflowMenu') {
    const rawGroups = splitListOrPositional(args.named.groups, args.positional);
    const groups: DiscordOverflowMenuGroup[] = [];
    const looseItems: DiscordComponent[] = [];

    for (const entry of rawGroups) {
      const grp = parsePyOverflowMenuGroup(entry, constants);
      if (grp) {
        groups.push(grp);
      } else {
        const comp = parsePyComponent(entry, constants);
        if (comp && comp.type === 26) looseItems.push(comp);
      }
    }

    if (args.named.items) {
      for (const entry of splitListOrPositional(args.named.items, [])) {
        const comp = parsePyComponent(entry, constants);
        if (comp && comp.type === 26) looseItems.push(comp);
      }
    }

    if (looseItems.length) {
      groups.push({ components: looseItems });
    }

    return {
      type: 25,
      groups,
      disabled: parsePyBool(args.named.disabled),
    };
  }

  if (name in PY_SELECT_TYPES) {
    const comp: DiscordComponent = {
      type: PY_SELECT_TYPES[name],
      placeholder: resolveDynamicText(args.named.placeholder, constants, PY_OPTS),
      custom_id: resolveDynamicText(args.named.custom_id, constants, PY_OPTS),
      min_values: parsePyInt(args.named.min_values),
      max_values: parsePyInt(args.named.max_values),
      disabled: parsePyBool(args.named.disabled),
    };
    const rawOpts = args.named.options?.trim();
    if (rawOpts && rawOpts.startsWith('[') && rawOpts.endsWith(']')) {
      comp.options = splitTopLevel(rawOpts.slice(1, -1), ',', PY_OPTS)
        .map((item) => parsePySelectOption(item, constants))
        .filter((opt): opt is DiscordSelectOption => opt !== null);
    }
    return comp;
  }

  if (name === 'ActionRow') {
    const children = args.positional
      .map((p) => parsePyComponent(p, constants))
      .filter((c): c is DiscordComponent => c !== null);
    return { type: 1, components: children };
  }

  if (name === 'Section') {
    const children = args.positional
      .map((p) => parsePyComponent(p, constants))
      .filter((c): c is DiscordComponent => c !== null);
    const accessory = args.named.accessory
      ? parsePyComponent(args.named.accessory, constants) ?? undefined
      : undefined;
    return { type: 9, components: children, accessory };
  }

  if (name === 'Container') {
    const accent = args.named.accent_colour ?? args.named.accent_color;
    const children = args.positional
      .map((p) => parsePyComponent(p, constants))
      .filter((c): c is DiscordComponent => c !== null);
    return {
      type: 17,
      accent_color: accent ? parseColorValue(accent, constants) : undefined,
      spoiler: parsePyBool(args.named.spoiler),
      components: children,
    };
  }

  return null;
}

function parsePyDict(expr: string, constants: Map<string, PrimitiveConst>): Record<string, unknown> | null {
  const s = expr.trim();
  if (!s.startsWith('{') || !s.endsWith('}')) return null;
  const obj: Record<string, unknown> = {};

  for (const entry of splitTopLevel(s.slice(1, -1), ',', PY_OPTS)) {
    const colonIdx = entry.indexOf(':');
    if (colonIdx === -1) continue;
    const key = unquoteString(entry.slice(0, colonIdx));
    if (!key) continue;
    const val = parsePyLiteral(entry.slice(colonIdx + 1), constants);
    if (val !== undefined) obj[key] = val;
  }

  return obj;
}

function parsePyLiteral(raw: string, constants: Map<string, PrimitiveConst>): unknown {
  const s = raw.trim();
  if (s === 'True') return true;
  if (s === 'False') return false;
  if (/^0[xX][0-9a-fA-F_]+$/.test(s)) return parseInt(s.slice(2).replace(/_/g, ''), 16);
  if (/^\d+$/.test(s)) return Number(s);
  if (s.startsWith('{') && s.endsWith('}')) return parsePyDict(s, constants);
  if (s.startsWith('[') && s.endsWith(']')) {
    return splitTopLevel(s.slice(1, -1), ',', PY_OPTS)
      .map((item) => parsePyLiteral(item, constants))
      .filter((v) => v !== undefined);
  }
  const str = resolveDynamicText(s, constants, PY_OPTS);
  if (str !== undefined) return str;
  return parseColorValue(s, constants);
}

function wrapStandalonePyComponent(comp: DiscordComponent): DiscordComponent {
  if (comp.type === 2 || comp.type === 25 || SELECT_COMPONENT_TYPES.has(comp.type)) {
    return { type: 1, components: [comp] };
  }
  return comp;
}

function extractPythonModals(
  text: string,
  constants: Map<string, PrimitiveConst>
): Array<{ line: number; className: string; modal: DiscordModal; startIdx: number; endIdx: number }> {
  const results: Array<{ line: number; className: string; modal: DiscordModal; startIdx: number; endIdx: number }> = [];
  const classRegex = /^([ \t]*)class\s+([A-Za-z_]\w*)\s*\(([^)]*(?:discord\.)?ui\.Modal[^)]*)\)\s*:/gm;
  let match: RegExpExecArray | null;

  while ((match = classRegex.exec(text)) !== null) {
    const baseIndent = match[1].length;
    const className = match[2];
    const basesInner = match[3];
    const line = getLineNumber(text, match.index);

    const bodyStart = match.index + match[0].length;
    const restLines = text.slice(bodyStart).split('\n');
    let bodyLen = 0;
    for (let i = 1; i < restLines.length; i++) {
      const l = restLines[i];
      if (l.trim() && l.search(/\S/) <= baseIndent) break;
      bodyLen += l.length + 1;
    }
    const classBody = text.slice(bodyStart, bodyStart + bodyLen);

    const headerArgs = parsePyArgs(basesInner);
    let title = headerArgs.named.title
      ? resolveDynamicText(headerArgs.named.title, constants, PY_OPTS)
      : undefined;

    if (!title) {
      const superMatch = classBody.match(/super\(\)\.__init__\s*\(/);
      if (superMatch && superMatch.index !== undefined) {
        const openIdx = superMatch.index + superMatch[0].length - 1;
        const closeIdx = findMatchingDelimiter(classBody, openIdx, '(', ')', PY_OPTS);
        if (closeIdx !== -1) {
          const superArgs = parsePyArgs(classBody.slice(openIdx + 1, closeIdx));
          const rawTitle = superArgs.named.title ?? superArgs.positional[0];
          title = resolveDynamicText(rawTitle, constants, PY_OPTS);
        }
      }
    }

    const modalComponents: DiscordComponent[] = [];
    const consumedSpans: Array<{ start: number; end: number }> = [];

    const itemRegex = /(?:[a-zA-Z_][\w.]*\.)?(Label|TextInput|ColorPicker)\s*\(/g;
    let inMatch: RegExpExecArray | null;
    while ((inMatch = itemRegex.exec(classBody)) !== null) {
      if (consumedSpans.some((s) => inMatch!.index >= s.start && inMatch!.index <= s.end)) {
        continue;
      }
      const openIdx = inMatch.index + inMatch[0].length - 1;
      const closeIdx = findMatchingDelimiter(classBody, openIdx, '(', ')', PY_OPTS);
      if (closeIdx === -1) continue;

      const expr = classBody.slice(inMatch.index, closeIdx + 1);
      const comp = parsePyComponent(expr, constants);
      if (!comp) continue;

      consumedSpans.push({ start: inMatch.index, end: closeIdx });
      if (comp.type === 18) {
        modalComponents.push(comp);
      } else if (comp.type === 4) {
        modalComponents.push({ type: 1, components: [comp] });
      } else if (comp.type === 28) {
        modalComponents.push({ type: 18, label: comp.label ?? 'Cor', component: comp });
      }
    }

    results.push({
      line,
      className,
      modal: {
        title: title ?? className,
        components: modalComponents,
      },
      startIdx: match.index,
      endIdx: bodyStart + bodyLen,
    });
  }

  return results;
}

export function parsePythonDocument(text: string): ParsedPreview {
  const constants = collectPythonConstants(text);
  const embedDecls: PositionedEntry<DiscordEmbed>[] = [];
  const componentDecls: PositionedEntry<DiscordComponent>[] = [];
  const fileDecls: PositionedEntry<DiscordAttachment>[] = [];
  const messages: DiscordMessageBlock[] = [];
  let seq = 1;

  // 0. Coleta classes discord.ui.Modal
  const modalSpans: Array<{ start: number; end: number }> = [];
  const pyModals = extractPythonModals(text, constants);
  for (const item of pyModals) {
    const block = { embeds: [], components: [], files: [], modals: [item.modal] };
    messages.push({
      id: `py-modal-${item.line}-${seq}`,
      label: deriveBlockLabel(block, item.className, seq++),
      line: item.line,
      ...block,
    });
    modalSpans.push({ start: item.startIdx, end: item.endIdx });
  }

  // 1. Coleta discord.Embed(...) / Embed(...) preservando posição de cada declaração
  const embedRegex = /(?:(\b[a-zA-Z_]\w*)\s*=\s*)?(?:[a-zA-Z_][\w.]*\.)?Embed\s*\(/g;
  let match: RegExpExecArray | null;

  while ((match = embedRegex.exec(text)) !== null) {
    const varName = match[1];
    const openIdx = match.index + match[0].length - 1;
    const closeIdx = findMatchingDelimiter(text, openIdx, '(', ')', PY_OPTS);
    if (closeIdx === -1) continue;

    const line = getLineNumber(text, match.index);
    const args = parsePyArgs(text.slice(openIdx + 1, closeIdx));
    const embed: DiscordEmbed = {};
    if (args.named.title) embed.title = resolveDynamicText(args.named.title, constants, PY_OPTS);
    if (args.named.description) embed.description = resolveDynamicText(args.named.description, constants, PY_OPTS);
    if (args.named.url) embed.url = resolveDynamicText(args.named.url, constants, PY_OPTS);
    const rawColor = args.named.color ?? args.named.colour;
    if (rawColor) embed.color = parseColorValue(rawColor, constants);
    if (args.named.timestamp) embed.timestamp = new Date().toISOString();

    if (varName) {
      embedDecls.push({ varName, pos: match.index, line, data: embed, used: false });
    } else {
      const block = { embeds: [embed], components: [], files: [] };
      messages.push({
        id: `py-embed-${line}-${seq}`,
        label: deriveBlockLabel(block, undefined, seq++),
        line,
        ...block,
      });
    }
  }

  // 2. Aplica mutações na declaração mais recente anterior daquela variável
  const methodRegex = /\b([a-zA-Z_]\w*)\.(add_field|set_footer|set_author|set_image|set_thumbnail)\s*\(/g;
  while ((match = methodRegex.exec(text)) !== null) {
    const entry = findNearestBefore(embedDecls, match[1], match.index);
    if (!entry) continue;

    const method = match[2];
    const openIdx = match.index + match[0].length - 1;
    const closeIdx = findMatchingDelimiter(text, openIdx, '(', ')', PY_OPTS);
    if (closeIdx === -1) continue;

    const args = parsePyArgs(text.slice(openIdx + 1, closeIdx));

    if (method === 'add_field') {
      const name = resolveDynamicText(args.named.name ?? args.positional[0], constants, PY_OPTS) ?? '';
      const value = resolveDynamicText(args.named.value ?? args.positional[1], constants, PY_OPTS) ?? '';
      const inline = parsePyBool(args.named.inline ?? args.positional[2]);
      entry.data.fields = [...(entry.data.fields ?? []), { name, value, inline }];
    } else if (method === 'set_footer') {
      const footerText = resolveDynamicText(args.named.text ?? args.positional[0], constants, PY_OPTS) ?? '';
      const iconUrl = resolveDynamicText(args.named.icon_url, constants, PY_OPTS);
      entry.data.footer = { text: footerText, icon_url: iconUrl };
    } else if (method === 'set_author') {
      const authorName = resolveDynamicText(args.named.name ?? args.positional[0], constants, PY_OPTS) ?? '';
      const iconUrl = resolveDynamicText(args.named.icon_url, constants, PY_OPTS);
      entry.data.author = { name: authorName, icon_url: iconUrl };
    } else if (method === 'set_image') {
      const url = resolveDynamicText(args.named.url ?? args.positional[0], constants, PY_OPTS);
      if (url) entry.data.image = { url };
    } else if (method === 'set_thumbnail') {
      const url = resolveDynamicText(args.named.url ?? args.positional[0], constants, PY_OPTS);
      if (url) entry.data.thumbnail = { url };
    }
  }

  // 3. Coleta discord.File(...)
  const fileRegex = /(?:(\b[a-zA-Z_]\w*)\s*=\s*)?discord\.File\s*\(/g;
  while ((match = fileRegex.exec(text)) !== null) {
    const varName = match[1];
    const openIdx = match.index + match[0].length - 1;
    const closeIdx = findMatchingDelimiter(text, openIdx, '(', ')', PY_OPTS);
    if (closeIdx === -1) continue;

    const line = getLineNumber(text, match.index);
    const args = parsePyArgs(text.slice(openIdx + 1, closeIdx));
    const fp = resolveDynamicText(args.named.fp ?? args.positional[0], constants, PY_OPTS);
    const filename = resolveDynamicText(args.named.filename ?? args.positional[1], constants, PY_OPTS);
    const att = normalizeAttachment({
      attachment: fp ?? filename ?? 'arquivo',
      name: filename,
      spoiler: parsePyBool(args.named.spoiler),
    });
    if (att) {
      if (varName) {
        fileDecls.push({ varName, pos: match.index, line, data: att, used: false });
      } else {
        const block = { embeds: [], components: [], files: [att] };
        messages.push({
          id: `py-file-${line}-${seq}`,
          label: deriveBlockLabel(block, undefined, seq++),
          line,
          ...block,
        });
      }
    }
  }

  // 4. Coleta Components V2, botões, Select Menus, Collapsible, OverflowMenu e ColorPicker
  const uiRegex =
    /(?:(\b[a-zA-Z_]\w*)\s*=\s*)?(?:discord\.)?ui\.(Container|ActionRow|Section|TextDisplay|Thumbnail|Separator|Button|MediaGallery|Select|StringSelect|UserSelect|RoleSelect|MentionableSelect|ChannelSelect|Label|Collapsible|OverflowMenu|MenuActionItem|ColorPicker)\s*\(/g;
  let lastEnd = -1;
  while ((match = uiRegex.exec(text)) !== null) {
    if (match.index < lastEnd) continue;
    if (modalSpans.some((s) => match!.index >= s.start && match!.index <= s.end)) continue;

    const varName = match[1];
    const openIdx = match.index + match[0].length - 1;
    const closeIdx = findMatchingDelimiter(text, openIdx, '(', ')', PY_OPTS);
    if (closeIdx === -1) continue;

    const line = getLineNumber(text, match.index);
    const expr = text.slice(match.index + (varName ? match[0].indexOf('ui.') : 0), closeIdx + 1);
    const comp = parsePyComponent(expr, constants);
    if (comp) {
      lastEnd = closeIdx;
      if (varName) {
        componentDecls.push({ varName, pos: match.index, line, data: comp, used: false });
      } else {
        const block = { embeds: [], components: [wrapStandalonePyComponent(comp)], files: [] };
        messages.push({
          id: `py-comp-${line}-${seq}`,
          label: deriveBlockLabel(block, undefined, seq++),
          line,
          ...block,
        });
      }
    }
  }

  // 5. Coleta decoradores @discord.ui.button(...)
  const decBtnRegex = /@(?:[a-zA-Z_][\w.]*\.)?ui\.button\s*\(/g;
  const decoratorButtons: Array<{ line: number; btn: DiscordComponent }> = [];
  while ((match = decBtnRegex.exec(text)) !== null) {
    const openIdx = match.index + match[0].length - 1;
    const closeIdx = findMatchingDelimiter(text, openIdx, '(', ')', PY_OPTS);
    if (closeIdx === -1) continue;
    const btn = parsePyComponent(`Button(${text.slice(openIdx + 1, closeIdx)})`, constants);
    if (btn) decoratorButtons.push({ line: getLineNumber(text, match.index), btn });
  }
  for (let i = 0; i < decoratorButtons.length; i += 5) {
    const chunk = decoratorButtons.slice(i, i + 5);
    const line = chunk[0].line;
    const block = { embeds: [], components: [{ type: 1, components: chunk.map((c) => c.btn) }], files: [] };
    messages.push({
      id: `py-decbtn-${line}-${seq}`,
      label: `Botões (View) #${seq++}`,
      line,
      ...block,
    });
  }

  // 6. Coleta chamadas .send(...) / .send_message(...) vinculando às variáveis mais próximas anteriores
  const sendRegex = /\.(?:send|send_message|reply|edit_message)\s*\(/g;
  while ((match = sendRegex.exec(text)) !== null) {
    const openIdx = match.index + match[0].length - 1;
    const closeIdx = findMatchingDelimiter(text, openIdx, '(', ')', PY_OPTS);
    if (closeIdx === -1) continue;

    const line = getLineNumber(text, match.index);
    const args = parsePyArgs(text.slice(openIdx + 1, closeIdx));
    const msgEmbeds: DiscordEmbed[] = [];
    const msgFiles: DiscordAttachment[] = [];
    let firstVarName: string | undefined;

    const content = args.named.content
      ? resolveDynamicText(args.named.content, constants, PY_OPTS)
      : args.positional[0]
        ? unquoteString(args.positional[0])
        : undefined;

    if (args.named.embed) {
      const refName = args.named.embed.trim();
      const entry = findNearestBefore(embedDecls, refName, match.index);
      if (entry) {
        entry.used = true;
        firstVarName = refName;
        msgEmbeds.push(entry.data);
      }
    }
    if (args.named.embeds) {
      const rawList = args.named.embeds.trim();
      if (rawList.startsWith('[') && rawList.endsWith(']')) {
        for (const item of splitTopLevel(rawList.slice(1, -1), ',', PY_OPTS)) {
          const refName = item.trim();
          const entry = findNearestBefore(embedDecls, refName, match.index);
          if (entry) {
            entry.used = true;
            firstVarName = firstVarName ?? refName;
            msgEmbeds.push(entry.data);
          }
        }
      }
    }
    if (args.named.file) {
      const entry = findNearestBefore(fileDecls, args.named.file.trim(), match.index);
      if (entry) {
        entry.used = true;
        msgFiles.push(entry.data);
      }
    }
    if (args.named.files) {
      const rawList = args.named.files.trim();
      if (rawList.startsWith('[') && rawList.endsWith(']')) {
        for (const item of splitTopLevel(rawList.slice(1, -1), ',', PY_OPTS)) {
          const entry = findNearestBefore(fileDecls, item.trim(), match.index);
          if (entry) {
            entry.used = true;
            msgFiles.push(entry.data);
          }
        }
      }
    }

    if (msgEmbeds.length || msgFiles.length) {
      const block = { content, embeds: msgEmbeds, components: [], files: msgFiles };
      messages.push({
        id: `py-send-${line}-${seq}`,
        label: deriveBlockLabel(block, firstVarName, seq++),
        line,
        ...block,
      });
    }
  }

  // 7. Dicts literais soltos com payload de Embed, Component V2 ou Modal
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '{') {
      const closeIdx = findMatchingDelimiter(text, i, '{', '}', PY_OPTS);
      if (closeIdx === -1) continue;
      const obj = parsePyDict(text.slice(i, closeIdx + 1), constants);
      if (obj) {
        const line = getLineNumber(text, i);
        if (isLikelyModal(obj)) {
          const block = { embeds: [], components: [], files: [], modals: [obj] };
          messages.push({
            id: `py-dict-modal-${line}-${seq}`,
            label: deriveBlockLabel(block, undefined, seq++),
            line,
            ...block,
          });
          i = closeIdx;
        } else if (isLikelyComponent(obj)) {
          const block = { embeds: [], components: [wrapStandalonePyComponent(obj)], files: [] };
          messages.push({
            id: `py-dict-comp-${line}-${seq}`,
            label: deriveBlockLabel(block, undefined, seq++),
            line,
            ...block,
          });
          i = closeIdx;
        } else if (isLikelyEmbed(obj)) {
          const block = { embeds: [obj], components: [], files: [] };
          messages.push({
            id: `py-dict-embed-${line}-${seq}`,
            label: deriveBlockLabel(block, undefined, seq++),
            line,
            ...block,
          });
          i = closeIdx;
        }
      }
    }
  }

  // 8. Declarações não consumidas por .send(...) viram blocos individuais
  for (const entry of embedDecls) {
    if (entry.used) continue;
    const block = { embeds: [entry.data], components: [], files: [] };
    messages.push({
      id: `py-var-embed-${entry.line}-${seq}`,
      label: deriveBlockLabel(block, entry.varName, seq++),
      line: entry.line,
      ...block,
    });
  }

  for (const entry of componentDecls) {
    if (entry.used) continue;
    const block = { embeds: [], components: [wrapStandalonePyComponent(entry.data)], files: [] };
    messages.push({
      id: `py-var-comp-${entry.line}-${seq}`,
      label: deriveBlockLabel(block, entry.varName, seq++),
      line: entry.line,
      ...block,
    });
  }

  for (const entry of fileDecls) {
    if (entry.used) continue;
    const block = { embeds: [], components: [], files: [entry.data] };
    messages.push({
      id: `py-var-file-${entry.line}-${seq}`,
      label: deriveBlockLabel(block, entry.varName, seq++),
      line: entry.line,
      ...block,
    });
  }

  return finalizePreview(messages);
}