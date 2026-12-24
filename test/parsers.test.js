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

test('TypeScript: Collapsible, OverflowMenu, ThumbnailSize, Premium Button e ColorPicker em Modal', () => {
  const code = `
    const container = new ContainerBuilder()
      .addSectionComponents((section) =>
        section
          .addTextDisplayComponents((td) => td.setContent('## Perfil'))
          .setThumbnailAccessory((thumb) =>
            thumb
              .setURL('https://cdn.discordapp.com/embed/avatars/0.png')
              .setSize(ThumbnailSize.Small)
          )
      )
      .addCollapsibleComponents((col) =>
        col.addItems((item) =>
          item
            .setLabel('Detalhes de {secao}')
            .setExpanded(true)
            .addTextDisplayComponents((td) => td.setContent('Conteúdo interno'))
        )
      )
      .addActionRowComponents((row) =>
        row.addComponents(
          new ButtonBuilder().setSKUId('123456789012345678'),
          new OverflowMenuBuilder().addGroups((group) =>
            group
              .setLabel('Gerenciar')
              .addItems(
                (item) =>
                  item
                    .setLabel('Excluir')
                    .setStyle(MenuActionItemStyle.Danger)
                    .setCustomId('delete_item'),
                (item) =>
                  item
                    .setLabel('Documentação')
                    .setURL('https://discord.com/developers')
              )
          )
        )
      );

    const colorModal = new ModalBuilder()
      .setCustomId('theme_modal')
      .setTitle('Configurar Cor')
      .addLabelComponents((label) =>
        label
          .setLabel('Cor do Cargo')
          .setDescription('Escolha a cor principal')
          .setColorPickerComponent((picker) =>
            picker.setCustomId('role_color').setDefault(corPadrao).setRequired(true)
          )
      );
  `;

  const result = parseDocument(code, 'typescript');
  assert.equal(result.messages.length, 2);
  assert.equal(result.issues.length, 0);

  const v2 = result.messages[0].components[0];
  assert.equal(v2.type, 17);
  assert.equal(v2.components[0].accessory.type, 11);
  assert.equal(v2.components[0].accessory.size, 4);

  const collapsible = v2.components[1];
  assert.equal(collapsible.type, 24);
  assert.equal(collapsible.items[0].label, 'Detalhes de {secao}');
  assert.equal(collapsible.items[0].expanded, true);

  const actionRow = v2.components[2];
  assert.equal(actionRow.components[0].style, 6);
  assert.equal(actionRow.components[0].sku_id, '123456789012345678');

  const overflow = actionRow.components[1];
  assert.equal(overflow.type, 25);
  assert.equal(overflow.groups[0].label, 'Gerenciar');
  assert.equal(overflow.groups[0].components[0].style, 2);
  assert.equal(overflow.groups[0].components[1].style, 3);

  const modal = result.messages[1].modals[0];
  assert.equal(modal.components[0].type, 18);
  assert.equal(modal.components[0].component.type, 28);
  assert.equal(modal.components[0].component.default, '{corPadrao}');

  const simulated = applyVariablesToPreview(result, { secao: 'Assinatura', corPadrao: '#57F287' });
  assert.equal(simulated.messages[0].components[0].components[1].items[0].label, 'Detalhes de Assinatura');
  assert.equal(simulated.messages[1].modals[0].components[0].component.default, '#57F287');
});

test('Python: concatenação implícita, escopo isolado, Modal com ColorPicker e novos Components V2', () => {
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
    cor = discord.ui.Label(
        label="Cor do Ticket",
        component=discord.ui.ColorPicker(custom_id="ticket_color", default=0x5865F2)
    )

accordion = discord.ui.Collapsible(
    discord.ui.CollapsibleItem(
        label="Perguntas Frequentes",
        expanded=True,
        components=[discord.ui.TextDisplay("Resposta rápida")]
    )
)

menu = discord.ui.OverflowMenu(
    groups=[
        discord.ui.OverflowMenuGroup(
            label="Ações",
            items=[
                discord.ui.MenuActionItem(label="Banir", style=discord.MenuActionItemStyle.danger, custom_id="ban_user")
            ]
        )
    ]
)

premium_btn = discord.ui.Button(sku_id="998877665544332211")
`;

  const result = parseDocument(code, 'python');
  assert.equal(result.messages.length, 6);
  assert.equal(result.messages[0].embeds[0].description, 'Linha 1\nLinha 2');
  assert.equal(result.messages[1].embeds[0].title, 'Aviso B');

  const modal = result.messages[2].modals[0];
  assert.equal(modal.title, 'Novo Ticket');
  assert.equal(modal.components.length, 3);
  assert.equal(modal.components[1].components[0].style, 2);
  assert.equal(modal.components[2].type, 18);
  assert.equal(modal.components[2].component.type, 28);
  assert.equal(modal.components[2].component.default, 0x5865f2);

  assert.equal(result.messages[3].components[0].type, 24);
  assert.equal(result.messages[3].components[0].items[0].label, 'Perguntas Frequentes');

  assert.equal(result.messages[4].components[0].components[0].type, 25);
  assert.equal(result.messages[4].components[0].components[0].groups[0].components[0].style, 2);

  assert.equal(result.messages[5].components[0].components[0].style, 6);
  assert.equal(result.messages[5].components[0].components[0].sku_id, '998877665544332211');
});

test('DataEngine (JSON): Container V2, Collapsible, OverflowMenu, ThumbnailSize e Modal com ColorPicker', () => {
  const json = JSON.stringify({
    type: 17,
    components: [
      {
        type: 9,
        components: [{ type: 10, content: 'Resumo' }],
        accessory: {
          type: 11,
          media: { url: 'https://cdn.discordapp.com/embed/avatars/0.png' },
          size: 3,
        },
      },
      {
        type: 24,
        items: [
          {
            label: 'Logs',
            expanded: false,
            components: [{ type: 10, content: 'Sem erros' }],
          },
        ],
      },
      {
        type: 1,
        components: [
          {
            type: 25,
            groups: [
              {
                label: 'Opções',
                components: [{ type: 26, label: 'Abrir', style: 1, custom_id: 'open_act' }],
              },
            ],
          },
        ],
      },
    ],
  });

  const result = parseDocument(json, 'json');
  assert.equal(result.messages.length, 1);
  assert.equal(result.messages[0].components[0].type, 17);
  assert.equal(result.messages[0].components[0].components[0].accessory.size, 3);
  assert.equal(result.messages[0].components[0].components[1].type, 24);
  assert.equal(result.messages[0].components[0].components[2].components[0].type, 25);
  assert.equal(result.issues.length, 0);

  const modalJson = JSON.stringify({
    title: 'Feedback #{id}',
    custom_id: 'fb_modal',
    components: [
      {
        type: 18,
        label: 'Cor do destaque',
        component: { type: 28, custom_id: 'accent', default: '#5865F2' },
      },
    ],
  });
  const modalRes = parseDocument(modalJson, 'json');
  assert.equal(modalRes.messages[0].modals[0].title, 'Feedback #{id}');
  assert.equal(modalRes.messages[0].modals[0].components[0].component.type, 28);
  assert.equal(modalRes.issues.length, 0);
});

test('DataEngine (YAML): templates nomeados, enums textuais e novos componentes', () => {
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
menu_block:
  type: OverflowMenu
  groups:
    - label: "Ações Rápidas"
      components:
        - type: MenuActionItem
          label: "Remover"
          style: Danger
          custom_id: "remove_btn"
`;

  const result = parseDocument(yaml, 'yaml');
  assert.equal(result.messages.length, 2);
  assert.equal(result.messages[0].embeds[0].title, 'Servidor Oficial');
  assert.equal(result.messages[0].embeds[0].description, 'Linha 1\nLinha 2');
  assert.equal(result.messages[0].embeds[0].fields[0].inline, true);
  assert.equal(result.messages[1].components[0].type, 25);
  assert.equal(result.messages[1].components[0].groups[0].components[0].type, 26);
  assert.equal(result.messages[1].components[0].groups[0].components[0].style, 2);
});

test('BuilderEngine (Rust, Java, C#, C++): Embed, Modal e Botão Premium', () => {
  const rust = `
    let embed = CreateEmbed::new()
      .title("Status Rust")
      .color(0x57F287)
      .field("Ping", "12ms", true);
    let sub = CreateButton::new_premium("123456789");
  `;
  const rRes = parseDocument(rust, 'rust');
  assert.equal(rRes.messages.length, 2);
  assert.equal(rRes.messages[0].embeds[0].title, 'Status Rust');
  assert.equal(rRes.messages[1].components[0].components[0].style, 6);
  assert.equal(rRes.messages[1].components[0].components[0].sku_id, '123456789');

  const java = `
    Modal modal = Modal.create("ticket_id", "Abrir Ticket")
      .addActionRow(TextInput.create("subj", "Assunto", TextInputStyle.SHORT).build())
      .build();
    Button premium = Button.premium("987654321");
  `;
  const jRes = parseDocument(java, 'java');
  assert.equal(jRes.messages.length, 2);
  assert.equal(jRes.messages[0].modals[0].title, 'Abrir Ticket');
  assert.equal(jRes.messages[0].modals[0].components[0].components[0].label, 'Assunto');
  assert.equal(jRes.messages[1].components[0].components[0].style, 6);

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

test('Validação da API: limites de Embed, Modal, Link/Premium Button, Select max_values e novos V2', () => {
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
      {
        type: 18,
        label: 'Cor',
        component: { type: 28, custom_id: 'c'.repeat(105) },
      },
    ],
  });
  const modalRes = parseDocument(badModal, 'json');
  assert.ok(modalRes.issues.some((i) => i.severity === 'error' && i.message.includes('45')));
  assert.ok(modalRes.issues.some((i) => i.severity === 'error' && i.message.includes('ColorPicker')));

  const badButtonsAndSelect = JSON.stringify({
    components: [
      {
        type: 1,
        components: [
          { type: 2, style: 5, label: 'Docs', url: 'https://example.com/' + 'a'.repeat(510), custom_id: 'invalido' },
          { type: 2, style: 6, label: 'Proibido' },
        ],
      },
      {
        type: 1,
        components: [
          {
            type: 3,
            custom_id: 'sel',
            min_values: 3,
            max_values: 2,
            options: [{ label: 'Única', value: '1' }],
          },
        ],
      },
    ],
  });
  const btnSelRes = parseDocument(badButtonsAndSelect, 'json');
  assert.ok(btnSelRes.issues.some((i) => i.message.includes('512')));
  assert.ok(btnSelRes.issues.some((i) => i.message.includes('custom_id')));
  assert.ok(btnSelRes.issues.some((i) => i.message.includes('sku_id')));
  assert.ok(btnSelRes.issues.some((i) => i.message.includes('Botões Premium')));
  assert.ok(btnSelRes.issues.some((i) => i.message.includes('min_values')));
  assert.ok(btnSelRes.issues.some((i) => i.message.includes('max_values')));

  const badV2 = JSON.stringify({
    type: 17,
    components: [
      { type: 11, media: { url: 'https://cdn.discordapp.com/embed/avatars/0.png' }, size: 9 },
      { type: 24, items: [] },
      {
        type: 25,
        groups: [
          {
            label: 'Muitos',
            components: Array.from({ length: 9 }, (_, i) => ({
              type: 26,
              label: `Item ${i}`,
              style: 1,
              custom_id: `id_${i}`,
            })),
          },
        ],
      },
    ],
  });
  const v2Res = parseDocument(badV2, 'json');
  assert.ok(v2Res.issues.some((i) => i.message.includes('ThumbnailSize')));
  assert.ok(v2Res.issues.some((i) => i.message.includes('Collapsible')));
  assert.ok(v2Res.issues.some((i) => i.message.includes('OverflowMenu')));
});