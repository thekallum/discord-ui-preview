// src/parsers/engines/dataEngine.ts
import { DiscordMessageBlock, ParsedPreview } from '../../types';
import { extractBlocksFromData } from '../discordMapper';
import {
  finalizePreview,
  findMatchingDelimiter,
  getLineNumber,
  splitTopLevel,
  stripJsonComments,
  unquoteString,
} from '../shared';

interface YamlLine {
  indent: number;
  content: string;
  raw: string;
  lineNo: number;
}

function stripYamlComment(line: string): string {
  let inSingle = false;
  let inDouble = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '\\' && inDouble) {
      i++;
      continue;
    }
    if (ch === "'" && !inDouble) inSingle = !inSingle;
    else if (ch === '"' && !inSingle) inDouble = !inDouble;
    else if (ch === '#' && !inSingle && !inDouble && (i === 0 || /\s/.test(line[i - 1]))) {
      return line.slice(0, i).trimEnd();
    }
  }
  return line.trimEnd();
}

function findUnquotedColon(text: string): number {
  let inSingle = false;
  let inDouble = false;
  let bracket = 0;
  let brace = 0;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '\\' && inDouble) {
      i++;
      continue;
    }
    if (ch === "'" && !inDouble) inSingle = !inSingle;
    else if (ch === '"' && !inSingle) inDouble = !inDouble;
    else if (!inSingle && !inDouble) {
      if (ch === '[') bracket++;
      else if (ch === ']') bracket = Math.max(0, bracket - 1);
      else if (ch === '{') brace++;
      else if (ch === '}') brace = Math.max(0, brace - 1);
      else if (ch === ':' && bracket === 0 && brace === 0) {
        const next = text[i + 1];
        if (next === undefined || /\s/.test(next)) {
          return i;
        }
      }
    }
  }
  return -1;
}

function parseYamlScalar(raw: string): unknown {
  const s = raw.trim();
  if (!s || s === 'null' || s === '~') return null;
  if (s === 'true' || s === 'True' || s === 'TRUE') return true;
  if (s === 'false' || s === 'False' || s === 'FALSE') return false;

  if (/^0[xX][0-9a-fA-F_]+$/.test(s)) {
    return parseInt(s.slice(2).replace(/_/g, ''), 16);
  }
  if (/^-?\d+(?:\.\d+)?$/.test(s)) {
    return Number(s);
  }

  if (s.startsWith('[') && s.endsWith(']')) {
    const inner = s.slice(1, -1).trim();
    if (!inner) return [];
    return splitTopLevel(inner, ',', { hashComments: true }).map((item) => parseYamlScalar(item));
  }

  if (s.startsWith('{') && s.endsWith('}')) {
    const inner = s.slice(1, -1).trim();
    if (!inner) return {};
    const obj: Record<string, unknown> = {};
    for (const part of splitTopLevel(inner, ',', { hashComments: true })) {
      const colonIdx = findUnquotedColon(part);
      if (colonIdx === -1) continue;
      const rawKey = part.slice(0, colonIdx).trim();
      const key = unquoteString(rawKey) ?? rawKey;
      obj[key] = parseYamlScalar(part.slice(colonIdx + 1));
    }
    return obj;
  }

  const unquoted = unquoteString(s, { hashComments: true });
  if (unquoted !== undefined) return unquoted;

  return s;
}

function collectBlockScalar(
  rawLines: string[],
  startLineIdx: number,
  parentIndent: number,
  folded: boolean
): { value: string; nextLineIdx: number } {
  const collected: string[] = [];
  let blockIndent: number | null = null;
  let i = startLineIdx;

  while (i < rawLines.length) {
    const raw = rawLines[i];
    if (!raw.trim()) {
      collected.push('');
      i++;
      continue;
    }
    const indent = raw.search(/\S/);
    if (indent <= parentIndent) break;
    if (blockIndent === null) blockIndent = indent;
    collected.push(raw.slice(Math.min(indent, blockIndent)));
    i++;
  }

  while (collected.length > 0 && collected[collected.length - 1] === '') {
    collected.pop();
  }

  const value = folded ? collected.join(' ').replace(/\s+/g, ' ').trim() : collected.join('\n');
  return { value, nextLineIdx: i };
}

function parseSimpleYaml(text: string): unknown {
  const rawLines = text.replace(/\r\n/g, '\n').split('\n');
  const lines: YamlLine[] = [];

  for (let idx = 0; idx < rawLines.length; idx++) {
    const stripped = stripYamlComment(rawLines[idx]);
    if (!stripped.trim() || stripped.trim() === '---' || stripped.trim() === '...') continue;
    const indent = stripped.search(/\S/);
    lines.push({
      indent,
      content: stripped.slice(indent),
      raw: rawLines[idx],
      lineNo: idx + 1,
    });
  }

  if (!lines.length) return null;

  function parseBlock(startIdx: number, expectedIndent: number): { value: unknown; nextIdx: number } {
    if (startIdx >= lines.length) return { value: null, nextIdx: startIdx };

    if (lines[startIdx].content === '-' || lines[startIdx].content.startsWith('- ')) {
      const arr: unknown[] = [];
      let i = startIdx;

      while (i < lines.length && lines[i].indent === expectedIndent) {
        const line = lines[i];
        if (line.content !== '-' && !line.content.startsWith('- ')) break;

        const rest = line.content.slice(1).trim();
        if (!rest) {
          if (i + 1 < lines.length && lines[i + 1].indent > expectedIndent) {
            const nested = parseBlock(i + 1, lines[i + 1].indent);
            arr.push(nested.value);
            i = nested.nextIdx;
          } else {
            arr.push(null);
            i++;
          }
          continue;
        }

        const colonIdx = findUnquotedColon(rest);
        if (colonIdx !== -1 && !rest.startsWith('{') && !rest.startsWith('[')) {
          const itemObj: Record<string, unknown> = {};
          const rawKey = rest.slice(0, colonIdx).trim();
          const key = unquoteString(rawKey) ?? rawKey;
          const valStr = rest.slice(colonIdx + 1).trim();
          const virtualIndent = expectedIndent + 2;

          if (/^[|>][+-]?$/.test(valStr)) {
            const scalar = collectBlockScalar(rawLines, line.lineNo, expectedIndent, valStr.startsWith('>'));
            itemObj[key] = scalar.value;
            i++;
            while (i < lines.length && lines[i].lineNo <= scalar.nextLineIdx) i++;
          } else if (!valStr) {
            if (i + 1 < lines.length && lines[i + 1].indent > virtualIndent) {
              const nested = parseBlock(i + 1, lines[i + 1].indent);
              itemObj[key] = nested.value;
              i = nested.nextIdx;
            } else {
              itemObj[key] = null;
              i++;
            }
          } else {
            itemObj[key] = parseYamlScalar(valStr);
            i++;
          }

          if (i < lines.length && lines[i].indent > expectedIndent) {
            const extra = parseBlock(i, lines[i].indent);
            if (extra.value && typeof extra.value === 'object' && !Array.isArray(extra.value)) {
              Object.assign(itemObj, extra.value);
            }
            i = extra.nextIdx;
          }

          arr.push(itemObj);
        } else {
          arr.push(parseYamlScalar(rest));
          i++;
        }
      }

      return { value: arr, nextIdx: i };
    }

    const obj: Record<string, unknown> = {};
    let i = startIdx;

    while (i < lines.length && lines[i].indent === expectedIndent) {
      const line = lines[i];
      if (line.content === '-' || line.content.startsWith('- ')) break;

      const colonIdx = findUnquotedColon(line.content);
      if (colonIdx === -1) {
        i++;
        continue;
      }

      const rawKey = line.content.slice(0, colonIdx).trim();
      const key = unquoteString(rawKey) ?? rawKey;
      const valStr = line.content.slice(colonIdx + 1).trim();

      if (/^[|>][+-]?$/.test(valStr)) {
        const scalar = collectBlockScalar(rawLines, line.lineNo, expectedIndent, valStr.startsWith('>'));
        obj[key] = scalar.value;
        i++;
        while (i < lines.length && lines[i].lineNo <= scalar.nextLineIdx) i++;
      } else if (!valStr) {
        const nextLine = lines[i + 1];
        if (
          nextLine &&
          (nextLine.indent > expectedIndent ||
            (nextLine.indent === expectedIndent &&
              (nextLine.content === '-' || nextLine.content.startsWith('- '))))
        ) {
          const nested = parseBlock(i + 1, nextLine.indent);
          obj[key] = nested.value;
          i = nested.nextIdx;
        } else {
          obj[key] = null;
          i++;
        }
      } else {
        obj[key] = parseYamlScalar(valStr);
        i++;
      }
    }

    return { value: obj, nextIdx: i };
  }

  return parseBlock(0, lines[0].indent).value;
}

function parseJsonWithFallback(text: string): DiscordMessageBlock[] {
  const cleaned = stripJsonComments(text).trim();
  if (!cleaned) return [];

  try {
    const parsed = JSON.parse(cleaned);
    return extractBlocksFromData(parsed, 1);
  } catch {
    const blocks: DiscordMessageBlock[] = [];
    let i = 0;
    while (i < text.length) {
      const openIdx = text.indexOf('{', i);
      if (openIdx === -1) break;
      const closeIdx = findMatchingDelimiter(text, openIdx, '{', '}', { slashComments: true });
      if (closeIdx === -1) break;
      const slice = stripJsonComments(text.slice(openIdx, closeIdx + 1));
      try {
        const obj = JSON.parse(slice);
        blocks.push(...extractBlocksFromData(obj, getLineNumber(text, openIdx)));
      } catch {
        // Ignora blocos inválidos
      }
      i = closeIdx + 1;
    }
    return blocks;
  }
}

export function parseWithDataEngine(text: string, format: 'json' | 'yaml'): ParsedPreview {
  if (!text.trim()) return finalizePreview([]);

  if (format === 'json') {
    return finalizePreview(parseJsonWithFallback(text));
  }

  try {
    const parsed = parseSimpleYaml(text);
    const blocks = extractBlocksFromData(parsed, 1);
    return finalizePreview(blocks);
  } catch {
    return finalizePreview([]);
  }
}