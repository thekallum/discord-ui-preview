// src/aiVariableFiller.ts
import * as vscode from 'vscode';
import { DiscordComponent, DiscordMessageBlock, VariableMap } from './types';

export type AiFillResult =
  | { status: 'ok'; variables: VariableMap; modelName: string }
  | { status: 'no_model' }
  | { status: 'cancelled' }
  | { status: 'error'; message: string };

const MAX_CONTEXT_CHARS = 3500;

function collectComponentLines(comp: DiscordComponent, out: string[]): void {
  if (comp.type === 10 && comp.content) {
    out.push(`TextDisplay: ${comp.content}`);
  } else if (comp.type === 2 && comp.label) {
    out.push(`Button: ${comp.label}${comp.url ? ` (${comp.url})` : ''}`);
  } else if (comp.type === 13 && comp.file?.url) {
    out.push(`File: ${comp.file.url}`);
  }
  if (comp.components) {
    for (const child of comp.components) collectComponentLines(child, out);
  }
  if (comp.accessory) {
    collectComponentLines(comp.accessory, out);
  }
}

export function buildContextSnippet(blocks: DiscordMessageBlock[]): string {
  const lines: string[] = [];

  for (const block of blocks) {
    lines.push(`--- Bloco: ${block.label} ---`);
    if (block.content) lines.push(`Content: ${block.content}`);

    for (const embed of block.embeds) {
      if (embed.author?.name) lines.push(`Author: ${embed.author.name}`);
      if (embed.title) lines.push(`Title: ${embed.title}`);
      if (embed.description) lines.push(`Description: ${embed.description}`);
      if (embed.color) lines.push(`Color: ${embed.color}`);
      if (embed.fields?.length) {
        for (const f of embed.fields) {
          lines.push(`Field "${f.name}": ${f.value}`);
        }
      }
      if (embed.footer?.text) lines.push(`Footer: ${embed.footer.text}`);
    }

    for (const comp of block.components) {
      collectComponentLines(comp, lines);
    }

    for (const file of block.files) {
      lines.push(`Attachment: ${file.name}`);
    }
  }

  const joined = lines.join('\n');
  return joined.length > MAX_CONTEXT_CHARS
    ? `${joined.slice(0, MAX_CONTEXT_CHARS)}\n...`
    : joined;
}

function parseJsonVariableMap(raw: string, allowedKeys: string[]): VariableMap | null {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();

  const match = cleaned.match(/\{[\s\S]*\}/);
  if (!match) return null;

  try {
    const parsed = JSON.parse(match[0]) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;

    const allowed = new Set(allowedKeys);
    const result: VariableMap = {};

    for (const [key, value] of Object.entries(parsed)) {
      if (!allowed.has(key)) continue;
      if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
        const strVal = String(value).trim();
        if (strVal !== '') {
          result[key] = strVal;
        }
      }
    }

    return Object.keys(result).length > 0 ? result : null;
  } catch {
    return null;
  }
}

export async function fillVariablesWithVsCodeLm(
  keys: string[],
  contextSnippet: string,
  token?: vscode.CancellationToken
): Promise<AiFillResult> {
  if (!keys.length) {
    return { status: 'error', message: 'Nenhuma variável detectada para preencher.' };
  }

  if (!vscode.lm || typeof vscode.lm.selectChatModels !== 'function') {
    return { status: 'no_model' };
  }

  try {
    const models = await vscode.lm.selectChatModels();
    const model = models[0];
    if (!model) {
      return { status: 'no_model' };
    }

    const prompt = [
      'Você gera dados fictícios realistas para pré-visualizar mensagens, Embeds e Components V2 do Discord.',
      'Analise o contexto abaixo e preencha TODAS as chaves solicitadas no mesmo idioma dos textos do embed.',
      'Regras obrigatórias:',
      '- Retorne EXCLUSIVAMENTE um objeto JSON válido (sem markdown, sem blocos ``` e sem explicações).',
      '- Use exatamente os mesmos nomes de chaves fornecidos.',
      '- Todos os valores devem ser strings curtas, naturais e coerentes entre si.',
      '- Chaves de cor (color, cor, accent) devem ser hexadecimais no formato "#RRGGBB".',
      '- Chaves de URL/imagem/avatar/link devem ser URLs https:// válidas (para avatares use "[https://cdn.discordapp.com/embed/avatars/0.png](https://cdn.discordapp.com/embed/avatars/0.png)").',
      '- Chaves de menção (mention) devem começar com "@".',
      '- Chaves de ID do Discord (user.id, channel.id, guild.id) devem conter 18 dígitos numéricos.',
      '- Não repita o nome da variável com chaves { } no valor.',
      '',
      `Chaves para preencher: ${JSON.stringify(keys)}`,
      '',
      'Contexto da UI do Discord:',
      contextSnippet || '(sem contexto adicional)',
    ].join('\n');

    const messages = [vscode.LanguageModelChatMessage.User(prompt)];
    const response = await model.sendRequest(messages, {}, token);

    let raw = '';
    for await (const fragment of response.text) {
      if (token?.isCancellationRequested) {
        return { status: 'cancelled' };
      }
      raw += fragment;
    }

    const parsed = parseJsonVariableMap(raw, keys);
    if (!parsed) {
      return {
        status: 'error',
        message: 'O modelo respondeu em um formato inesperado. Tente novamente.',
      };
    }

    return {
      status: 'ok',
      variables: parsed,
      modelName: model.name || model.id,
    };
  } catch (err) {
    if (err instanceof vscode.CancellationError || token?.isCancellationRequested) {
      return { status: 'cancelled' };
    }
    if (err instanceof vscode.LanguageModelError) {
      return {
        status: 'error',
        message: `Erro do modelo de IA (${err.code}): ${err.message}`,
      };
    }
    const message = err instanceof Error ? err.message : 'Falha desconhecida ao consultar o modelo de IA.';
    return { status: 'error', message };
  }
}