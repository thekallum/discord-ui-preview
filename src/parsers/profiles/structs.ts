// src/parsers/profiles/structs.ts
import { ScanOptions } from '../shared';

export interface StructProfile {
  id: string;
  scanOptions: ScanOptions;
  openDelim: '{' | '[';
  closeDelim: '}' | ']';
  kvSeparator: ':' | '=' | '=>';
  entryMode: 'comma' | 'dsl';
  concatOperator?: string;
  rootTriggers: RegExp[];
  constPatterns: RegExp[];
}

export const STRUCT_PROFILES: Record<'go' | 'lua' | 'php' | 'kotlin', StructProfile> = {
  go: {
    id: 'go',
    scanOptions: { slashComments: true, backtickRaw: true },
    openDelim: '{',
    closeDelim: '}',
    kvSeparator: ':',
    entryMode: 'comma',
    constPatterns: [
      /\b(?:const|var)\s+([A-Za-z_]\w*)(?:\s+[A-Za-z0-9_*[\]]+)?\s*=\s*([^\n]+)$/gm,
      /\b([A-Za-z_]\w*)\s*:=\s*(['"`][^'"`\n]+['"`]|0[xX][0-9a-fA-F_]+|\d+|true|false)\b/g,
    ],
    rootTriggers: [
      /(?:(\b[A-Za-z_]\w*)\s*:?=\s*)?&?(?:[A-Za-z_]\w*\.)?(?:MessageSend|WebhookParams|InteractionResponseData|MessageEmbed|Embed|ActionsRow|Button|SelectMenu|TextInput)\s*(?=\{)/g,
    ],
  },

  lua: {
    id: 'lua',
    scanOptions: { dashComments: true },
    openDelim: '{',
    closeDelim: '}',
    kvSeparator: '=',
    entryMode: 'comma',
    concatOperator: '..',
    constPatterns: [
      /\b(?:local\s+)?([A-Za-z_]\w*)\s*=\s*(['"][^'"\n]*['"]|0[xX][0-9a-fA-F]+|\d+|true|false)(?:\s*(?:--.*))?$/gm,
    ],
    rootTriggers: [
      /(?:local\s+)?([A-Za-z_][\w.]*)\s*=\s*(?=\{)/g,
      /(?:return|send|reply|PerformHttpRequest|PostAsync|encode)\s*\(?\s*(?=\{)/gi,
    ],
  },

  php: {
    id: 'php',
    scanOptions: { slashComments: true, hashComments: true },
    openDelim: '[',
    closeDelim: ']',
    kvSeparator: '=>',
    entryMode: 'comma',
    constPatterns: [
      /\$([A-Za-z_]\w*)\s*=\s*(['"][^'"\n]*['"]|0[xX][0-9a-fA-F]+|\d+|true|false)\s*;/g,
      /\bconst\s+([A-Za-z_]\w*)\s*=\s*([^;\n]+);/g,
    ],
    rootTriggers: [
      /\$([A-Za-z_]\w*)\s*=\s*(?=\[)/g,
      /(?:return|send|post|json)\s*\(?\s*(?=\[)/gi,
    ],
  },

  kotlin: {
    id: 'kotlin',
    scanOptions: { slashComments: true, tripleQuotes: true },
    openDelim: '{',
    closeDelim: '}',
    kvSeparator: '=',
    entryMode: 'dsl',
    constPatterns: [
      /\b(?:const\s+)?(?:val|var)\s+([A-Za-z_]\w*)(?:\s*:\s*[^=]+)?\s*=\s*([^\n]+)$/gm,
    ],
    rootTriggers: [
      /\b(embed|actionRow|modal)\s*(?:\([^)]*\))?\s*(?=\{)/g,
    ],
  },
};