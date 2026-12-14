// src/parsers/engines/structEngine.ts
import { DiscordMessageBlock, ParsedPreview } from '../../types';
import { extractBlocksFromData, extractLocalConstants } from '../discordMapper';
import { StructProfile } from '../profiles/structs';
import {
  PrimitiveConst,
  finalizePreview,
  findMatchingDelimiter,
  getLineNumber,
  parseColorValue,
  resolveDynamicText,
  splitTopLevel,
  unquoteString,
} from '../shared';

function findTopLevelSeparator(text: string, sep: string, profile: StructProfile): number {
  let paren = 0;
  let brace = 0;
  let bracket = 0;
  let i = 0;
  const opts = profile.scanOptions;

  while (i < text.length) {
    const ch = text[i];
    if (opts.dashComments && ch === '-' && text[i + 1] === '-') {
      const nl = text.indexOf('\n', i);
      i = nl === -1 ? text.length : nl + 1;
      continue;
    }
    if (opts.slashComments && ch === '/' && text[i + 1] === '/') {
      const nl = text.indexOf('\n', i);
      i = nl === -1 ? text.length : nl + 1;
      continue;
    }
    if (ch === '"' || ch === "'" || (opts.backtickRaw && ch === '`')) {
      const q = ch;
      i++;
      while (i < text.length) {
        if (text[i] === '\\' && q !== '`') {
          i += 2;
          continue;
        }
        if (text[i] === q) {
          i++;
          break;
        }
        i++;
      }
      continue;
    }

    if (ch === '(') paren++;
    else if (ch === ')') paren = Math.max(0, paren - 1);
    else if (ch === '{') brace++;
    else if (ch === '}') brace = Math.max(0, brace - 1);
    else if (ch === '[') bracket++;
    else if (ch === ']') bracket = Math.max(0, bracket - 1);
    else if (paren === 0 && brace === 0 && bracket === 0 && text.startsWith(sep, i)) {
      if (sep === '=' && (text[i + 1] === '=' || text[i - 1] === '!' || text[i - 1] === '<' || text[i - 1] === '>')) {
        i++;
        continue;
      }
      return i;
    }

    i++;
  }

  return -1;
}

function stripGoTypePrefix(raw: string): string {
  const trimmed = raw.trim();
  const match = trimmed.match(/^(?:&|\[\]\*?|\*?)(?:[A-Za-z_][\w.]*|map\[[^\]]+\][A-Za-z0-9_*[\]]+)\s*(?=\{)/);
  return match ? trimmed.slice(match[0].length) : trimmed;
}

function parseCommaValue(
  raw: string,
  constants: Map<string, PrimitiveConst>,
  profile: StructProfile
): unknown {
  const s = profile.id === 'go' ? stripGoTypePrefix(raw) : raw.trim();
  if (!s || s === 'nil' || s === 'null') return undefined;
  if (s === 'true') return true;
  if (s === 'false') return false;

  if (profile.id === 'php' && /^array\s*\(/i.test(s) && s.endsWith(')')) {
    const inner = s.slice(s.indexOf('(') + 1, -1);
    return parseCommaContainer(inner, constants, profile);
  }

  if (s.startsWith(profile.openDelim) && s.endsWith(profile.closeDelim)) {
    const closeIdx = findMatchingDelimiter(s, 0, profile.openDelim, profile.closeDelim, profile.scanOptions);
    if (closeIdx === s.length - 1) {
      return parseCommaContainer(s.slice(1, -1), constants, profile);
    }
  }

  if (profile.concatOperator && s.includes(profile.concatOperator)) {
    const parts = splitTopLevel(s, profile.concatOperator, profile.scanOptions);
    if (parts.length > 1) {
      return parts.map((p) => resolveDynamicText(p, constants, profile.scanOptions) ?? `{${p.trim()}}`).join('');
    }
  }

  if (/^0[xX][0-9a-fA-F_]+$/.test(s)) {
    return parseInt(s.slice(2).replace(/_/g, ''), 16);
  }
  if (/^-?\d+(?:\.\d+)?$/.test(s)) {
    return Number(s);
  }

  const str = resolveDynamicText(s, constants, profile.scanOptions);
  return str;
}

function parseCommaContainer(
  body: string,
  constants: Map<string, PrimitiveConst>,
  profile: StructProfile
): Record<string, unknown> | unknown[] {
  const entries = splitTopLevel(body, ',', profile.scanOptions);
  if (!entries.length) return [];

  const hasKeyValue = entries.some((entry) => findTopLevelSeparator(entry, profile.kvSeparator, profile) !== -1);
  if (!hasKeyValue) {
    return entries.map((entry) => parseCommaValue(entry, constants, profile));
  }

  const obj: Record<string, unknown> = {};
  for (const entry of entries) {
    const sepIdx = findTopLevelSeparator(entry, profile.kvSeparator, profile);
    if (sepIdx === -1) continue;

    let rawKey = entry.slice(0, sepIdx).trim();
    if (rawKey.startsWith('[') && rawKey.endsWith(']')) {
      rawKey = rawKey.slice(1, -1).trim();
    }
    const key = unquoteString(rawKey, profile.scanOptions) ?? rawKey;
    const rawVal = entry.slice(sepIdx + profile.kvSeparator.length).trim();
    if (!key) continue;

    obj[key] = parseCommaValue(rawVal, constants, profile);
  }
  return obj;
}

function parseKotlinDslBlock(
  kind: string,
  headerArgs: string,
  body: string,
  constants: Map<string, PrimitiveConst>,
  profile: StructProfile
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  const opts = profile.scanOptions;

  if (kind === 'modal' && headerArgs) {
    const args = splitTopLevel(headerArgs, ',', opts);
    if (args[0]) out.title = resolveDynamicText(args[0], constants, opts);
    if (args[1]) out.custom_id = resolveDynamicText(args[1], constants, opts);
    out.components = [];
  } else if (kind === 'actionRow') {
    out.type = 1;
    out.components = [];
  }

  let i = 0;
  while (i < body.length) {
    while (i < body.length && /[\s;]/.test(body[i])) i++;
    if (i >= body.length) break;

    if (body.startsWith('//', i)) {
      const nl = body.indexOf('\n', i);
      i = nl === -1 ? body.length : nl + 1;
      continue;
    }
    if (body.startsWith('/*', i)) {
      const end = body.indexOf('*/', i + 2);
      i = end === -1 ? body.length : end + 2;
      continue;
    }

    const rest = body.slice(i);

    const subBlockMatch = rest.match(/^([A-Za-z_]\w*)\s*(?:\(([^)]*)\))?\s*\{/);
    if (subBlockMatch) {
      const subName = subBlockMatch[1];
      const subArgs = subBlockMatch[2] ?? '';
      const openIdx = i + subBlockMatch[0].length - 1;
      const closeIdx = findMatchingDelimiter(body, openIdx, '{', '}', opts);
      if (closeIdx === -1) break;
      const subBody = body.slice(openIdx + 1, closeIdx);

      if (subName === 'field') {
        const fields = Array.isArray(out.fields) ? out.fields : [];
        const parsedField = parseKotlinDslBlock('field', '', subBody, constants, profile);
        const args = subArgs ? splitTopLevel(subArgs, ',', opts) : [];
        if (args[0] && !parsedField.name) parsedField.name = resolveDynamicText(args[0], constants, opts);
        if (args[1] && parsedField.inline === undefined) parsedField.inline = args[1].trim() === 'true';
        if (!parsedField.value) {
          const singleBodyVal = resolveDynamicText(subBody.trim(), constants, opts);
          if (singleBodyVal) parsedField.value = singleBodyVal;
        }
        fields.push(parsedField);
        out.fields = fields;
      } else if (subName === 'author' || subName === 'footer' || subName === 'thumbnail') {
        out[subName] = parseKotlinDslBlock(subName, subArgs, subBody, constants, profile);
      } else if (subName === 'interactionButton' || subName === 'linkButton') {
        const comps = Array.isArray(out.components) ? out.components : [];
        const btn = parseKotlinDslBlock('button', '', subBody, constants, profile);
        const args = subArgs ? splitTopLevel(subArgs, ',', opts) : [];
        btn.type = 2;
        if (subName === 'linkButton') {
          btn.style = 5;
          if (args[0]) btn.url = resolveDynamicText(args[0], constants, opts);
        } else {
          if (args[0]) btn.style = args[0].trim();
          if (args[1]) btn.custom_id = resolveDynamicText(args[1], constants, opts);
        }
        comps.push(btn);
        out.components = comps;
      } else if (subName === 'textInput') {
        const comps = Array.isArray(out.components) ? out.components : [];
        const inp = parseKotlinDslBlock('textInput', '', subBody, constants, profile);
        const args = subArgs ? splitTopLevel(subArgs, ',', opts) : [];
        inp.type = 4;
        if (args[0]) inp.style = args[0].trim();
        if (args[1]) inp.custom_id = resolveDynamicText(args[1], constants, opts);
        if (args[2]) inp.label = resolveDynamicText(args[2], constants, opts);
        comps.push({ type: 1, components: [inp] });
        out.components = comps;
      } else if (subName === 'actionRow') {
        const comps = Array.isArray(out.components) ? out.components : [];
        comps.push(parseKotlinDslBlock('actionRow', '', subBody, constants, profile));
        out.components = comps;
      }

      i = closeIdx + 1;
      continue;
    }

    const nl = body.indexOf('\n', i);
    const lineEnd = nl === -1 ? body.length : nl;
    const lineText = body.slice(i, lineEnd).trim();
    const eqIdx = findTopLevelSeparator(lineText, '=', profile);

    if (eqIdx !== -1) {
      const key = lineText.slice(0, eqIdx).trim();
      const rawVal = lineText.slice(eqIdx + 1).trim();
      if (key === 'color' || key === 'colour') {
        out.color = parseColorValue(rawVal, constants);
      } else if (rawVal === 'true' || rawVal === 'false') {
        out[key] = rawVal === 'true';
      } else {
        out[key] = resolveDynamicText(rawVal, constants, opts);
      }
    }

    i = lineEnd + 1;
  }

  return out;
}

export function parseWithStructEngine(text: string, profile: StructProfile): ParsedPreview {
  const constants = extractLocalConstants(text, profile.constPatterns, profile.scanOptions);
  const candidates: Array<{ start: number; end: number; openIdx: number; varName?: string; dslKind?: string; headerArgs?: string }> = [];

  for (const baseRegex of profile.rootTriggers) {
    const regex = new RegExp(
      baseRegex.source,
      baseRegex.flags.includes('g') ? baseRegex.flags : `${baseRegex.flags}g`
    );
    let match: RegExpExecArray | null;
    while ((match = regex.exec(text)) !== null) {
      const openIdx = match.index + match[0].length;
      if (text[openIdx] !== profile.openDelim) continue;

      const closeIdx = findMatchingDelimiter(
        text,
        openIdx,
        profile.openDelim,
        profile.closeDelim,
        profile.scanOptions
      );
      if (closeIdx === -1) continue;

      const headerArgsMatch = profile.entryMode === 'dsl' ? match[0].match(/\(([^)]*)\)/) : null;
      candidates.push({
        start: match.index,
        end: closeIdx + 1,
        openIdx,
        varName: profile.entryMode === 'dsl' ? undefined : match[1],
        dslKind: profile.entryMode === 'dsl' ? match[1] : undefined,
        headerArgs: headerArgsMatch?.[1],
      });
    }
  }

  candidates.sort((a, b) => a.start - b.start || b.end - a.end);

  const blocks: DiscordMessageBlock[] = [];
  const consumedSpans: Array<{ start: number; end: number }> = [];

  for (const cand of candidates) {
    if (consumedSpans.some((s) => cand.start >= s.start && cand.end <= s.end)) {
      continue;
    }

    const body = text.slice(cand.openIdx + 1, cand.end - 1);
    const line = getLineNumber(text, cand.start);

    const parsedObj =
      profile.entryMode === 'dsl'
        ? parseKotlinDslBlock(cand.dslKind ?? 'embed', cand.headerArgs ?? '', body, constants, profile)
        : parseCommaContainer(body, constants, profile);

    const extracted = extractBlocksFromData(parsedObj, line, cand.varName);
    if (extracted.length > 0) {
      blocks.push(...extracted);
      consumedSpans.push({ start: cand.start, end: cand.end });
    }
  }

  return finalizePreview(blocks);
}