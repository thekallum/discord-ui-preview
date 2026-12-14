// src/parsers/engines/builderEngine.ts
import {
  DiscordComponent,
  DiscordEmbed,
  DiscordMessageBlock,
  DiscordModal,
  ParsedPreview,
} from '../../types';
import {
  BuilderCall,
  BuilderKind,
  extractLocalConstants,
  mapCallsToComponent,
  mapCallsToEmbed,
  mapCallsToModal,
} from '../discordMapper';
import { BuilderProfile, ConstructorPattern } from '../profiles/builders';
import {
  deriveBlockLabel,
  finalizePreview,
  findMatchingDelimiter,
  getLineNumber,
  splitTopLevel,
} from '../shared';

interface RawBuilderMatch {
  pattern: ConstructorPattern;
  start: number;
  matchEnd: number;
  end: number;
  line: number;
  varName?: string;
  calls: BuilderCall[];
  consumed: boolean;
}

function detectAssignedVarName(text: string, matchStart: number): string | undefined {
  const lineStart = text.lastIndexOf('\n', matchStart - 1) + 1;
  const prefix = text.slice(lineStart, matchStart);
  const m = prefix.match(/\b([A-Za-z_]\w*)\s*(?::[^=]+)?=\s*$/);
  return m ? m[1] : undefined;
}

function skipWhitespaceAndComments(text: string, start: number): number {
  let i = start;
  while (i < text.length) {
    if (/\s/.test(text[i])) {
      i++;
      continue;
    }
    if (text.startsWith('//', i)) {
      const nl = text.indexOf('\n', i);
      i = nl === -1 ? text.length : nl + 1;
      continue;
    }
    if (text.startsWith('/*', i)) {
      const end = text.indexOf('*/', i + 2);
      i = end === -1 ? text.length : end + 2;
      continue;
    }
    break;
  }
  return i;
}

function parseObjectInitializer(body: string, profile: BuilderProfile): BuilderCall[] {
  const calls: BuilderCall[] = [];
  for (const part of splitTopLevel(body, ',', profile.scanOptions)) {
    const eqIdx = part.indexOf('=');
    if (eqIdx === -1) continue;
    const key = part.slice(0, eqIdx).trim();
    const val = part.slice(eqIdx + 1).trim();
    if (key && val) {
      calls.push({ method: key, args: [val] });
    }
  }
  return calls;
}

function collectFluentChain(
  text: string,
  cursorStart: number,
  profile: BuilderProfile
): { calls: BuilderCall[]; end: number } {
  const calls: BuilderCall[] = [];
  let cursor = cursorStart;

  while (cursor < text.length) {
    const nextIdx = skipWhitespaceAndComments(text, cursor);
    let accessorLen = 0;

    if (text[nextIdx] === '.') accessorLen = 1;
    else if (text.startsWith('->', nextIdx)) accessorLen = 2;
    else break;

    const methodStart = skipWhitespaceAndComments(text, nextIdx + accessorLen);
    const methodMatch = text.slice(methodStart).match(/^([A-Za-z_]\w*)/);
    if (!methodMatch) break;

    const method = methodMatch[1];
    const afterMethod = skipWhitespaceAndComments(text, methodStart + method.length);
    if (text[afterMethod] !== '(') break;

    const closeParen = findMatchingDelimiter(text, afterMethod, '(', ')', profile.scanOptions);
    if (closeParen === -1) break;

    const rawArgs = text.slice(afterMethod + 1, closeParen).trim();
    const args = rawArgs ? splitTopLevel(rawArgs, ',', profile.scanOptions) : [];

    if (!/^(?:build|toData)$/i.test(method)) {
      calls.push({ method, args });
    }

    cursor = closeParen + 1;
  }

  return { calls, end: cursor };
}

function collectVariableMutations(
  text: string,
  varName: string,
  afterIndex: number,
  profile: BuilderProfile
): BuilderCall[] {
  const calls: BuilderCall[] = [];
  const escaped = varName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const redeclRegex = new RegExp(`\\b(?:var|val|let|const|auto|EmbedBuilder|ModalBuilder)\\s+${escaped}\\b`, 'g');
  redeclRegex.lastIndex = afterIndex;
  const redecl = redeclRegex.exec(text);
  const limit = redecl ? redecl.index : text.length;

  const mutRegex = new RegExp(`\\b${escaped}\\s*(?:\\.|->)\\s*([A-Za-z_]\\w*)\\s*\\(`, 'g');
  mutRegex.lastIndex = afterIndex;
  let match: RegExpExecArray | null;

  while ((match = mutRegex.exec(text)) !== null && match.index < limit) {
    const openParen = match.index + match[0].length - 1;
    const closeParen = findMatchingDelimiter(text, openParen, '(', ')', profile.scanOptions);
    if (closeParen === -1) break;

    const method = match[1];
    const rawArgs = text.slice(openParen + 1, closeParen).trim();
    const args = rawArgs ? splitTopLevel(rawArgs, ',', profile.scanOptions) : [];
    if (!/^(?:build|toData)$/i.test(method)) {
      calls.push({ method, args });
    }
    mutRegex.lastIndex = closeParen + 1;
  }

  return calls;
}

export function parseWithBuilderEngine(text: string, profile: BuilderProfile): ParsedPreview {
  const constants = extractLocalConstants(text, profile.constPatterns, profile.scanOptions);
  const rawMatches: RawBuilderMatch[] = [];

  for (const pattern of profile.constructors) {
    const regex = new RegExp(
      pattern.regex.source,
      pattern.regex.flags.includes('g') ? pattern.regex.flags : `${pattern.regex.flags}g`
    );
    let match: RegExpExecArray | null;
    while ((match = regex.exec(text)) !== null) {
      const start = match.index;
      const matchEnd = start + match[0].length;
      let cursor = matchEnd;
      const calls: BuilderCall[] = [];

      const afterCtor = skipWhitespaceAndComments(text, cursor);
      if (text[afterCtor] === '(') {
        const closeParen = findMatchingDelimiter(text, afterCtor, '(', ')', profile.scanOptions);
        if (closeParen !== -1) {
          const rawArgs = text.slice(afterCtor + 1, closeParen).trim();
          const ctorArgs = rawArgs ? splitTopLevel(rawArgs, ',', profile.scanOptions) : [];
          if (pattern.positionalArgs) {
            pattern.positionalArgs.forEach((methodName, idx) => {
              if (ctorArgs[idx]) {
                calls.push({ method: methodName, args: [ctorArgs[idx]] });
              }
            });
          } else if (pattern.kind === 'textDisplay' && ctorArgs[0]) {
            calls.push({ method: 'content', args: [ctorArgs[0]] });
          }
          cursor = closeParen + 1;
        }
      }

      if (profile.supportsObjectInitializer) {
        const afterArgs = skipWhitespaceAndComments(text, cursor);
        if (text[afterArgs] === '{') {
          const closeBrace = findMatchingDelimiter(text, afterArgs, '{', '}', profile.scanOptions);
          if (closeBrace !== -1) {
            calls.push(...parseObjectInitializer(text.slice(afterArgs + 1, closeBrace), profile));
            cursor = closeBrace + 1;
          }
        }
      }

      const fluent = collectFluentChain(text, cursor, profile);
      calls.push(...fluent.calls);
      cursor = fluent.end;

      const varName = detectAssignedVarName(text, start);
      if (profile.supportsVariableMutations && varName) {
        calls.push(...collectVariableMutations(text, varName, cursor, profile));
      }

      rawMatches.push({
        pattern,
        start,
        matchEnd,
        end: cursor,
        line: getLineNumber(text, start),
        varName,
        calls,
        consumed: false,
      });
    }
  }

  rawMatches.sort((a, b) => a.start - b.start || b.end - a.end);

  const uniqueMatches: RawBuilderMatch[] = [];
  for (const m of rawMatches) {
    if (!uniqueMatches.some((u) => u.start === m.start)) {
      uniqueMatches.push(m);
    }
  }

  const builtComponents = new Map<RawBuilderMatch, DiscordComponent>();
  const builtEmbeds = new Map<RawBuilderMatch, DiscordEmbed>();
  const builtModals = new Map<RawBuilderMatch, DiscordModal>();
  const componentsByVar = new Map<string, { item: RawBuilderMatch; comp: DiscordComponent }>();

  const byInnerFirst = [...uniqueMatches].sort((a, b) => b.start - a.start);
  for (const m of byInnerFirst) {
    const nestedChildren: DiscordComponent[] = [];

    for (const candidate of uniqueMatches) {
      if (candidate === m || candidate.consumed) continue;
      if (candidate.start > m.start && candidate.end <= m.end) {
        const childComp = builtComponents.get(candidate);
        if (childComp) {
          nestedChildren.push(childComp);
          candidate.consumed = true;
        }
      }
    }

    for (const call of m.calls) {
      for (const arg of call.args) {
        const cleanVar = arg.trim().replace(/^&/, '');
        const found = componentsByVar.get(cleanVar);
        if (found && found.item !== m && !found.item.consumed) {
          nestedChildren.push(found.comp);
          found.item.consumed = true;
        }
      }
    }

    const kind: BuilderKind = m.pattern.kind;
    if (kind === 'embed') {
      const embed = mapCallsToEmbed(m.calls, constants, profile.scanOptions);
      if (
        embed.title ||
        embed.description ||
        embed.fields?.length ||
        embed.footer?.text ||
        embed.author?.name ||
        embed.image?.url
      ) {
        builtEmbeds.set(m, embed);
      }
    } else if (kind === 'modal') {
      const modal = mapCallsToModal(m.calls, constants, profile.scanOptions, nestedChildren);
      builtModals.set(m, modal);
    } else {
      const comp = mapCallsToComponent(
        kind,
        m.calls,
        constants,
        profile.scanOptions,
        nestedChildren,
        m.pattern.defaultStyle,
        m.pattern.defaultComponentType
      );
      builtComponents.set(m, comp);
      if (m.varName) {
        componentsByVar.set(m.varName, { item: m, comp });
      }
    }
  }

  const blocks: DiscordMessageBlock[] = [];
  let blockCounter = 1;

  for (const m of uniqueMatches) {
    if (m.consumed) continue;

    const embed = builtEmbeds.get(m);
    if (embed) {
      const block = { embeds: [embed], components: [], files: [] };
      blocks.push({
        id: `msg-${m.line}-${blockCounter}`,
        label: deriveBlockLabel(block, m.varName, blockCounter),
        line: m.line,
        ...block,
      });
      blockCounter++;
      continue;
    }

    const modal = builtModals.get(m);
    if (modal) {
      const block = { embeds: [], components: [], files: [], modals: [modal] };
      blocks.push({
        id: `msg-${m.line}-${blockCounter}`,
        label: deriveBlockLabel(block, m.varName, blockCounter),
        line: m.line,
        ...block,
      });
      blockCounter++;
      continue;
    }

    const comp = builtComponents.get(m);
    if (comp) {
      const wrapped =
        comp.type === 2 || [3, 5, 6, 7, 8].includes(comp.type)
          ? { type: 1, components: [comp] }
          : comp;
      const block = { embeds: [], components: [wrapped], files: [] };
      blocks.push({
        id: `msg-${m.line}-${blockCounter}`,
        label: deriveBlockLabel(block, m.varName, blockCounter),
        line: m.line,
        ...block,
      });
      blockCounter++;
    }
  }

  return finalizePreview(blocks);
}