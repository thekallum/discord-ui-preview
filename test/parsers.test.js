// test/parsers.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { parseDocument } = require('../out/parser');
const { applyVariablesToPreview } = require('../out/parsers/shared');

test('TypeScript: resolve constantes locais, placeholders e EmbedBuilder', () => {
  const code = `
    const BOT_NAME = 'Discord UI Bot';
    const embed = new EmbedBuilder()
      .setTitle(\`Ticket #\${ticketId} — \${BOT_NAME}\`)
      .setColor(0x5865F2)
      .setDescription('Olá ' + usuarioMention);
  `;

  const result = parseDocument(code, 'typescript');
  assert.equal(result.messages.length, 1);
  assert.equal(result.messages[0].embeds.length, 1);
  assert.equal(result.messages[0].embeds[0].title, 'Ticket #{ticketId} — Discord UI Bot');
  assert.ok(result.placeholders.includes('ticketId'));

  const simulated = applyVariablesToPreview(result, { ticketId: '1042' });
  assert.equal(simulated.messages[0].embeds[0].title, 'Ticket #1042 — Discord UI Bot');
});

test('Python: concatenação implícita multilinha entre parênteses e isolamento de escopo', () => {
  const code = `
import discord

def cmd_a():
    embed = discord.Embed(
        title="Aviso A",
        description=("Linha 1\\n" "Linha 2")
    )

def cmd_b():
    embed = discord.Embed(title="Aviso B")
`;

  const result = parseDocument(code, 'python');
  assert.equal(result.messages.length, 2);
  assert.equal(result.messages[0].embeds[0].description, 'Linha 1\nLinha 2');
  assert.equal(result.messages[1].embeds[0].title, 'Aviso B');
});

test('JSON: Select Menu (type 3), MediaGallery (type 12) e validação de limites', () => {
  const json = JSON.stringify({
    type: 17,
    components: [
      {
        type: 12,
        items: [
          { media: { url: 'https://cdn.discordapp.com/embed/avatars/0.png' }, description: 'Capa' },
        ],
      },
      {
        type: 1,
        components: [
          {
            type: 3,
            placeholder: 'Escolha uma categoria',
            options: [{ label: 'Suporte', value: 'support' }],
          },
        ],
      },
    ],
  });

  const result = parseDocument(json, 'json');
  assert.equal(result.messages.length, 1);
  assert.equal(result.messages[0].components[0].type, 17);
  assert.equal(result.issues.length, 0);
});

test('Validação da API: alerta quando título do embed excede 256 caracteres', () => {
  const longTitle = 'A'.repeat(260);
  const json = JSON.stringify({ title: longTitle, description: 'ok' });
  const result = parseDocument(json, 'json');

  assert.ok(result.issues.some((i) => i.severity === 'error' && i.message.includes('256')));
});