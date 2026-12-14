// test/parsers.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { parseDocument } = require('../out/parser');
const { applyVariablesToPreview } = require('../out/parsers/shared');

test('TypeScript: constantes locais, EmbedBuilder, SelectMenuBuilder e ModalBuilder', () => {
  const code = `
    const BOT_NAME = 'Discord UI Bot';
    const embed = new EmbedBuilder()
      .setTitle(\`Ticket #\${ticketId} — \${BOT_NAME}\`)
      .setColor(0x5865F2)
      .setDescription('Olá ' + usuarioMention);

    const select = new StringSelectMenuBuilder()
      .setCustomId('cat')
      .setPlaceholder('Escolha uma opção')
      .addOptions(
        new StringSelectMenuOptionBuilder()
          .setLabel('Suporte')
          .setValue('sup')
          .setDescription('Ajuda técnica')
      );

    const modal = new ModalBuilder()
      .setCustomId('ticket_modal')
      .setTitle('Abrir Ticket #{ticketId}')
      .addComponents(
        new ActionRowBuilder().addComponents(
          new TextInputBuilder()
            .setCustomId('assunto')
            .setLabel('Assunto')
            .setStyle(TextInputStyle.Short)
            .setRequired(true)
        )
      );
  `;

  const result = parseDocument(code, 'typescript');
  assert.equal(result.messages.length, 3);
  assert.equal(result.messages[0].embeds[0].title, 'Ticket #{ticketId} — Discord UI Bot');
  assert.equal(result.messages[1].components[0].components[0].type, 3);
  assert.equal(result.messages[1].components[0].components[0].options[0].label, 'Suporte');
  assert.equal(result.messages[2].modals[0].title, 'Abrir Ticket #{ticketId}');
  assert.ok(result.placeholders.includes('ticketId'));

  const simulated = applyVariablesToPreview(result, { ticketId: '1042' });
  assert.equal(simulated.messages[0].embeds[0].title, 'Ticket #1042 — Discord UI Bot');
  assert.equal(simulated.messages[2].modals[0].title, 'Abrir Ticket #1042');
});

test('Python: concatenação implícita multilinha, escopo isolado e discord.ui.Modal', () => {
  const code = `
import discord

def cmd_a():
    embed = discord.Embed(
        title="Aviso A",
        description=("Linha 1\\n" "Linha 2")
    )

def cmd_b():
    embed = discord.Embed(title="Aviso B")

class TicketModal(discord.ui.Modal, title="Novo Ticket"):
    assunto = discord.ui.TextInput(label="Assunto", placeholder="Resumo do problema")
    detalhes = discord.ui.TextInput(label="Detalhes", style=discord.TextStyle.paragraph)
`;

  const result = parseDocument(code, 'python');
  assert.equal(result.messages.length, 3);
  assert.equal(result.messages[0].embeds[0].description, 'Linha 1\nLinha 2');
  assert.equal(result.messages[1].embeds[0].title, 'Aviso B');
  assert.equal(result.messages[2].modals[0].title, 'Novo Ticket');
  assert.equal(result.messages[2].modals[0].components.length, 2);
  assert.equal(result.messages[2].modals[0].components[1].components[0].style, 2);
});

test('DataEngine (JSON): Container V2, MediaGallery, Select Menu e Modal JSON', () => {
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

  const modalJson = JSON.stringify({
    title: 'Feedback #{id}',
    custom_id: 'fb_modal',
    components: [
      {
        type: 1,
        components: [
          { type: 4, custom_id: 'msg', label: 'Mensagem', style: 2, required: true },
        ],
      },
    ],
  });
  const modalRes = parseDocument(modalJson, 'json');
  assert.equal(modalRes.messages[0].modals[0].title, 'Feedback #{id}');
  assert.equal(modalRes.issues.length, 0);
});

test('DataEngine (YAML): templates nomeados, descrição multilinha e fields', () => {
  const yaml = `
welcome:
  content: "Bem-vindo {user}!"
  embeds:
    - title: "Servidor Oficial"
      color: "#5865F2"
      description: |
        Linha 1
        Linha 2
      fields:
        - name: "Regras"
          value: "Leia o canal"
          inline: true
`;

  const result = parseDocument(yaml, 'yaml');
  assert.equal(result.messages.length, 1);
  assert.equal(result.messages[0].embeds[0].title, 'Servidor Oficial');
  assert.equal(result.messages[0].embeds[0].description, 'Linha 1\nLinha 2');
  assert.equal(result.messages[0].embeds[0].fields[0].inline, true);
});

test('BuilderEngine (Rust, Java, C#, C++): Embed e Modal com TextInput', () => {
  const rust = `
    let embed = CreateEmbed::new()
      .title("Status Rust")
      .color(0x57F287)
      .field("Ping", "12ms", true);
  `;
  const rRes = parseDocument(rust, 'rust');
  assert.equal(rRes.messages.length, 1);
  assert.equal(rRes.messages[0].embeds[0].title, 'Status Rust');
  assert.equal(rRes.messages[0].embeds[0].fields[0].name, 'Ping');

  const java = `
    Modal modal = Modal.create("ticket_id", "Abrir Ticket")
      .addActionRow(TextInput.create("subj", "Assunto", TextInputStyle.SHORT).build())
      .build();
  `;
  const jRes = parseDocument(java, 'java');
  assert.equal(jRes.messages.length, 1);
  assert.equal(jRes.messages[0].modals[0].title, 'Abrir Ticket');
  assert.equal(jRes.messages[0].modals[0].components[0].components[0].label, 'Assunto');

  const csharp = `
    var embed = new EmbedBuilder { Title = "C# Init" }
      .WithDescription("Detalhes")
      .WithColor(0x5865F2);
  `;
  const csRes = parseDocument(csharp, 'csharp');
  assert.equal(csRes.messages[0].embeds[0].title, 'C# Init');

  const cpp = `
    dpp::embed e = dpp::embed()
      .set_title("Alerta C++")
      .set_color(0xED4245);
  `;
  const cppRes = parseDocument(cpp, 'cpp');
  assert.equal(cppRes.messages[0].embeds[0].title, 'Alerta C++');
});

test('StructEngine (Go, Lua, PHP, Kotlin DSL): structs, tabelas e DSL', () => {
  const goCode = `
    embed := &discordgo.MessageEmbed{
      Title: "Relatório Go",
      Color: 0x5865F2,
      Fields: []*discordgo.MessageEmbedField{
        {Name: "Online", Value: "120", Inline: true},
      },
    }
  `;
  const goRes = parseDocument(goCode, 'go');
  assert.equal(goRes.messages[0].embeds[0].title, 'Relatório Go');
  assert.equal(goRes.messages[0].embeds[0].fields[0].name, 'Online');

  const luaCode = `
    local payload = {
      content = "Log de " .. playerName,
      embeds = {
        {
          title = "Punição FiveM",
          color = 0xED4245,
          fields = {
            { name = "Motivo", value = "RDM", inline = true }
          }
        }
      }
    }
  `;
  const luaRes = parseDocument(luaCode, 'lua');
  assert.equal(luaRes.messages[0].content, 'Log de {playerName}');
  assert.equal(luaRes.messages[0].embeds[0].title, 'Punição FiveM');

  const phpCode = `
    $payload = [
      'embeds' => [
        [
          'title' => 'Pedido PHP',
          'color' => 0x57F287,
        ],
      ],
    ];
  `;
  const phpRes = parseDocument(phpCode, 'php');
  assert.equal(phpRes.messages[0].embeds[0].title, 'Pedido PHP');

  const kotlinCode = `
    embed {
      title = "Kord DSL"
      description = "Online"
      field {
        name = "Uptime"
        value = "99.9%"
        inline = true
      }
    }
  `;
  const ktRes = parseDocument(kotlinCode, 'kotlin');
  assert.equal(ktRes.messages[0].embeds[0].title, 'Kord DSL');
  assert.equal(ktRes.messages[0].embeds[0].fields[0].name, 'Uptime');
});

test('Validação da API: limites de Embed e Modal/TextInput', () => {
  const longTitle = 'A'.repeat(260);
  const embedRes = parseDocument(JSON.stringify({ title: longTitle, description: 'ok' }), 'json');
  assert.ok(embedRes.issues.some((i) => i.severity === 'error' && i.message.includes('256')));

  const badModal = JSON.stringify({
    title: 'M'.repeat(50),
    components: [
      {
        type: 1,
        components: [{ type: 4, label: 'L'.repeat(50), style: 1 }],
      },
    ],
  });
  const modalRes = parseDocument(badModal, 'json');
  assert.ok(modalRes.issues.some((i) => i.severity === 'error' && i.message.includes('45')));
});