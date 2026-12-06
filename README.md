<div align="center">
  <img src="./media/icon.png" width="160" alt="Logo Discord UI Live Preview" />

# 🎨 Discord UI Live Preview

[![VS Code Marketplace](https://img.shields.io/badge/VS_Code_Marketplace-Instalar-007ACC?style=for-the-badge)](https://marketplace.visualstudio.com/items?itemName=thekallum.embed-ui-preview)
[![Versão](https://img.shields.io/github/package-json/v/thekallum/discord-ui-preview?label=Vers%C3%A3o&logo=github&style=for-the-badge&color=5865F2)](https://marketplace.visualstudio.com/items?itemName=thekallum.embed-ui-preview)
![Suporte](https://img.shields.io/badge/Linguagens-TS%20%7C%20JS%20%7C%20PY%20%7C%20Go%20%7C%20C%23%20%7C%20Java%20%7C%20JSON-3178C6?style=for-the-badge)
![License: MPL 2.0](https://img.shields.io/badge/License-MPL_2.0-8A2BE2?logo=mozilla&logoColor=white&style=for-the-badge)

**Visualize e simule seus Embeds e Components V2 do Discord sem sair do VS Code.**
<br>
Veja em tempo real como suas mensagens, botões, containers e anexos vão aparecer no Discord enquanto você escreve o código — com **Simulador de Variáveis**, preview individual por bloco, navegação direta até a linha no código e suporte a múltiplas linguagens.

[📥 Instalar no VS Code](https://marketplace.visualstudio.com/items?itemName=thekallum.embed-ui-preview) • [🐛 Reportar Bug](https://github.com/thekallum/discord-ui-preview/issues) • [💡 Sugerir Melhoria](https://github.com/thekallum/discord-ui-preview/issues)

</div>

---

## 📑 Índice

- [📸 Sobre a Extensão](#-sobre-a-extensão)
  - [Principais Recursos](#principais-recursos)
- [🌐 Linguagens e Bibliotecas Suportadas](#-linguagens-e-bibliotecas-suportadas)
- [📥 Como Instalar](#-como-instalar)
- [✨ Como Usar](#-como-usar)
- [🧪 Simulador de Variáveis e Placeholders](#-simulador-de-variáveis-e-placeholders)
- [🎛️ Controles do Painel e do Editor](#️-controles-do-painel-e-do-editor)
- [🧩 Exemplos Suportados](#-exemplos-suportados)
- [🛡️ Validações Automáticas da API](#️-validações-automáticas-da-api)
- [❓ Perguntas Frequentes (FAQ)](#-perguntas-frequentes-faq)
- [⚖️ Licença](#licenca)

---

## 📸 Sobre a Extensão

O **Discord UI Live Preview** foi criado para acabar com o vai e volta entre o editor e um servidor de testes só para conferir cores, alinhamento de fields, variáveis dinâmicas ou hierarquia de **Components V2**.

A extensão analisa diretamente o seu código de forma 100% estática (sem executar o seu bot) e renderiza um preview fiel ao cliente desktop atual do Discord ao lado do editor — permitindo **simular dados reais nas variáveis**, inspecionar **um único embed via CodeLens** ou navegar por **dezenas de embeds organizados em cards separados**.

### Principais Recursos
- **⚡ Atualização Instantânea:** Edite textos, cores, emojis ou botões e veja o resultado em tempo real.
- **🧪 Simulador de Variáveis (`{x}`):** Detecta automaticamente variáveis dinâmicas (`{variavel}`, `${expr}`, `f"..."`, cores dinâmicas) e permite preenchê-las em tempo real — com clique direto no badge dentro do embed, preenchimento automático de exemplos e presets em `.discord-preview.json`.
- **🎯 Preview Individual direto no Código (CodeLens):** Um botão **`Preview individual`** aparece automaticamente acima de cada Embed ou Component no editor para focar apenas naquele bloco.
- **📍 Cards Separados com Localização Clicável:** Ao abrir a lista completa do arquivo, cada embed ou componente aparece separado com índice, nome/variável, badge **`arquivo:linha`** clicável (leva o cursor direto para o código), botão **`Focar`** e **filtro rápido**.
- **🌐 Suporte Multi-linguagem:** Funciona em **TypeScript**, **JavaScript**, **TSX/JSX**, **JSON/JSONC**, **Python**, **Go**, **C#** e **Java**, resolvendo constantes locais automaticamente.
- **🧩 Embeds & Components V2:** Compatível com Embeds tradicionais, `Container`, `TextDisplay`, `Section`, `Thumbnail`, `Separator`, `File`, `ActionRow`, `Button`, conteúdo textual (`content`) e anexos.
- **🗂️ Múltiplos Arquivos:** Monitore vários arquivos do seu projeto ao mesmo tempo através de abas estilo canais ou visualize tudo junto no modo **`Todos`**.
- **🎨 Visual Fiel ao Discord Desktop:** Suporte a Markdown do Discord (`# títulos`, `**negrito**`, `*itálico*`, `` `código` ``, `-# subtexto`, listas, links e `@menções`), modo claro/escuro e destaque de menção.
- **🛡️ Alerta de Limites antes do Erro:** Receba avisos visuais imediatos quando algum campo ultrapassar os limites oficiais da API do Discord — recalculados inclusive com os valores simulados.

<!-- Adicione seu print ou GIF em media/preview.png e descomente a linha abaixo -->
<!-- <div align="center"><img src="./media/preview.png" width="800" alt="Demonstração do Discord UI Live Preview"></div> -->

---

## 🌐 Linguagens e Bibliotecas Suportadas

| Linguagem | Extensões | Bibliotecas / Formatos Reconhecidos |
| :--- | :--- | :--- |
| **TypeScript / JavaScript** | `.ts`, `.tsx`, `.js`, `.jsx` | `discord.js` (`EmbedBuilder`, `ContainerBuilder`, `TextDisplayBuilder`, `SeparatorBuilder`, `FileBuilder`, `ActionRowBuilder`, `ButtonBuilder`, `AttachmentBuilder`) e objetos literais |
| **Python** | `.py` | `discord.py`, `py-cord`, `nextcord` (`Embed`, `add_field`, `set_footer`, `ui.Container`, `ui.TextDisplay`, `ui.Separator`, `ui.Section`, `ui.ActionRow`, `ui.Button`, `@ui.button`, `File` e `dict`) |
| **Go** | `.go` | `discordgo` (`MessageEmbed`, `MessageSend`, `ActionsRow`, `Button`, `ComponentEmoji`) |
| **C#** | `.cs` | `Discord.Net` (`EmbedBuilder.With*`, `ButtonBuilder.With*`, `ComponentBuilder`) |
| **Java** | `.java` | `JDA` (`EmbedBuilder.set*`, `addField`, `Button.primary/secondary/success/danger/link`) |
| **JSON / JSONC** | `.json`, `.jsonc` | Payloads crus de Embeds, mensagens completas e Components V2 (com ou sem comentários) |

---

## 📥 Como Instalar

Escolha a forma mais prática para instalar no seu Visual Studio Code:

### 1. Pelo VS Code Marketplace (Recomendado)
Acesse diretamente a [**página oficial no Marketplace**](https://marketplace.visualstudio.com/items?itemName=thekallum.embed-ui-preview) e clique em **Install**.

### 2. Dentro do VS Code (Quick Open)
Pressione `Ctrl+P` (ou `Cmd+P` no macOS), cole o comando abaixo e pressione **Enter**:
```text
ext install thekallum.embed-ui-preview
```

### 3. Pelo Terminal
```bash
code --install-extension thekallum.embed-ui-preview
```

---

## ✨ Como Usar

### Modo 1 — Preview individual de um Embed (CodeLens)
1. Abra qualquer arquivo suportado (`.ts`, `.js`, `.py`, `.go`, `.cs`, `.java`, `.json`, etc.).
2. Clique no botão **`Preview individual`** exibido automaticamente logo acima da definição do Embed ou Component no editor.
3. O painel abre focado somente naquele bloco — edite à vontade e clique em **`Ver todos`** quando quiser voltar à visão completa do arquivo.

### Modo 2 — Lista completa do arquivo e múltiplos arquivos
1. Clique no ícone de **Abrir Live Preview** no canto superior direito do editor (ou pressione `Ctrl+Shift+P` e execute **`Discord UI: Abrir Live Preview`**).
2. Cada Embed ou Component encontrado aparece em um card identificado com o número da linha no código.
3. Clique no badge **`arquivo:linha`** para ir direto àquela linha no editor ou em **`Focar`** para isolar apenas aquele card.

> [!TIP]
> Trabalhando com vários painéis ao mesmo tempo? Clique no botão **`+`** na barra de abas do preview para selecionar múltiplos arquivos do seu workspace e alterne entre as abas individuais ou a visão **`Todos`**.

---

## 🧪 Simulador de Variáveis e Placeholders

Quando o seu código usa variáveis dinâmicas (como `${ticketId}`, `f"{usuario.mention}"` ou uma cor dinâmica `cor_status`), a extensão resolve automaticamente constantes locais declaradas no mesmo arquivo e transforma o que for dinâmico em **badges clicáveis** dentro do preview:

1. **Clique direto no embed:** clique sobre qualquer badge `{variavel}` dentro do preview para abrir o simulador já focado naquele campo.
2. **Preenchimento em 1 clique:** abra a gaveta **`{x}`** na barra superior e clique em **Preencher exemplos** para gerar valores realistas (menções, IDs, datas, URLs, cores hex, notas, etc.).
3. **Presets no projeto:** clique em **Salvar .json** para gravar seus dados de teste em `.discord-preview.json` na raiz do workspace e reutilizá-los sempre que abrir o projeto.

```json
{
  "variables": {
    "ticketId": "1042",
    "usuario.mention": "@Kallum",
    "corStatus": "#57f287",
    "statusTicket": "🟢 Em atendimento"
  }
}
```

---

## 🎛️ Controles do Painel e do Editor

| Controle | Onde fica | Ação |
| :--- | :--- | :--- |
| **`Preview individual`** | Acima do código (CodeLens) | Abre o preview isolando apenas aquele Embed ou Component específico. |
| **Botão `{x}`** | Barra superior | Abre/fecha a gaveta do **Simulador de Variáveis** (com auto-preenchimento e presets `.json`). |
| **Badge `{variavel}`** | Dentro do Embed / Component | Clique direto no placeholder para preencher o valor simulado daquela variável. |
| **Badge `arquivo:linha`** | Cabeçalho de cada card | Abre o arquivo e move o cursor diretamente para a linha onde o bloco foi definido. |
| **Botão `Focar` / `Ver todos`** | Card / Barra de foco | Alterna entre a visualização individual de um bloco e a lista completa do arquivo. |
| **Barra de filtro** | Topo da lista do arquivo | Filtra rapidamente os blocos por título, nome de variável ou número da linha. |
| **☀️ / 🌙** | Barra superior | Alterna o preview entre o **modo escuro** e o **modo claro** do Discord. |
| **`@`** | Barra superior | Ativa ou desativa a simulação de **destaque de menção** (faixa lateral amarela). |
| **`+`** | Barra de abas | Abre um seletor rápido para adicionar múltiplos arquivos do workspace ao preview. |
| **Aba `Todos`** | Barra de abas | Exibe todos os arquivos monitorados em um único feed contínuo. |
| **Duplo clique na aba / `×`** | Barra de abas | Duplo clique abre o arquivo no editor; `×` remove o arquivo do preview. |

---

## 🧩 Exemplos de Embeds

Clique em qualquer linguagem abaixo para expandir um exemplo pronto para testar na extensão:

<details>
<summary><strong>🟦 TypeScript / JavaScript (<code>discord.js</code>) — Embed, Botões, Variáveis e Anexo</strong></summary>

```ts
const NOME_BOT = 'Discord UI Bot';
const MAX_ALERTAS = 3;

const embedTicket = new EmbedBuilder()
  .setAuthor({ name: `${NOME_BOT} • Central de Tickets` })
  .setTitle(`🎫 Ticket #${ticketId} — ${topico}`)
  .setColor(corStatus)
  .setDescription(
    `Olá ${usuario.mention}, seu atendimento foi registrado!\n\n` +
    `**Motivo:** ${motivo}\n` +
    `**Alertas:** \`${alertas}/${MAX_ALERTAS}\``
  )
  .addFields(
    { name: '👤 Usuário', value: `${usuario.mention} (\`${usuario.id}\`)`, inline: true },
    { name: '🛡️ Responsável', value: staffNome, inline: true },
    { name: '📊 Status', value: statusTicket, inline: true }
  )
  .setFooter({ text: `Atualizado em ${atualizadoEm}` })
  .setTimestamp();

const botoes = new ActionRowBuilder().addComponents(
  new ButtonBuilder().setEmoji('✅').setLabel('Assumir').setStyle(ButtonStyle.Success).setCustomId('claim'),
  new ButtonBuilder().setEmoji('🔒').setLabel(`Fechar #${ticketId}`).setStyle(ButtonStyle.Danger).setCustomId('close')
);

const mensagem = {
  content: `${usuario.mention} nova atualização no ticket **#${ticketId}**!`,
  embeds: [embedTicket],
  components: [botoes],
  files: [`transcricao-ticket-${ticketId}.txt`],
};
```

</details>

<details>
<summary><strong>🐍 Python (<code>discord.py</code> / <code>py-cord</code> / <code>nextcord</code>) — Embeds, f-strings e Components V2</strong></summary>

```python
import discord

MAX_ALERTAS_IA = 3

embed = discord.Embed(
    title=f"🎫 Ticket #{ticket_id} — {topico}",
    description=f"Atendimento aberto por {usuario.mention}.\n**Motivo:** {motivo}",
    color=cor_status,
)
embed.add_field(name="Usuário", value=f"{usuario.mention}\n(`{usuario.id}`)", inline=True)
embed.add_field(name="Alertas", value=f"`{alertas}/{MAX_ALERTAS_IA}`", inline=True)
embed.add_field(name="Responsável", value=staff_nome, inline=True)
embed.set_footer(text=f"Última atualização: {atualizado_em}")

container = discord.ui.Container(
    discord.ui.TextDisplay("## Ações Rápidas\n-# Clique em um botão abaixo"),
    discord.ui.Separator(divider=True),
    discord.ui.ActionRow(
        discord.ui.Button(label="Abrir Ticket", style=discord.ButtonStyle.success, emoji="📩"),
        discord.ui.Button(label="Documentação", url="https://discord.com"),
    ),
    accent_color=0x9B59B6,
)
```

</details>

<details>
<summary><strong>🐹 Go (<code>discordgo</code>) — <code>MessageSend</code>, <code>MessageEmbed</code> e <code>ActionsRow</code></strong></summary>

```go
const BotName = "Discord UI Bot"

embed := &discordgo.MessageEmbed{
	Title:       "🚀 Deploy Concluído",
	Description: "A nova versão foi publicada com sucesso em produção.",
	Color:       0x57F287,
	Author: &discordgo.MessageEmbedAuthor{
		Name: BotName,
	},
	Fields: []*discordgo.MessageEmbedField{
		{Name: "Versão", Value: versaoAtual, Inline: true},
		{Name: "Ambiente", Value: "Produção", Inline: true},
		{Name: "Responsável", Value: autorDeploy, Inline: true},
	},
	Footer: &discordgo.MessageEmbedFooter{
		Text: "Pipeline CI/CD",
	},
}

msg := &discordgo.MessageSend{
	Content: "@devops Deploy finalizado!",
	Embed:   embed,
	Components: []discordgo.MessageComponent{
		discordgo.ActionsRow{
			Components: []discordgo.MessageComponent{
				discordgo.Button{
					Label:    "Ver Logs",
					Style:    discordgo.PrimaryButton,
					CustomID: "view_logs",
					Emoji:    &discordgo.ComponentEmoji{Name: "📄"},
				},
				discordgo.Button{
					Label: "Abrir Release",
					Style: discordgo.LinkButton,
					URL:   "https://github.com/thekallum/discord-ui-preview/releases",
				},
			},
		},
	},
}
```

</details>

<details>
<summary><strong>🟣 C# (<code>Discord.Net</code>) — <code>EmbedBuilder</code> e <code>ComponentBuilder</code></strong></summary>

```csharp
const string NomeSistema = "Painel de Moderação";

var embed = new EmbedBuilder()
    .WithAuthor(NomeSistema)
    .WithTitle($"🛡️ Alerta Registrado (#{alertaId})")
    .WithColor(0xED4245)
    .WithDescription($"O usuário **{usuarioNome}** recebeu um novo alerta.\n**Motivo:** {motivo}")
    .AddField("Moderador", staffNome, inline: true)
    .AddField("Total de Alertas", $"{qtdAlertas}/3", inline: true)
    .WithFooter("Sistema Automático")
    .WithCurrentTimestamp();

var components = new ComponentBuilder()
    .WithButton("Revisar Caso", "review_case", ButtonStyle.Primary)
    .WithButton("Remover Alerta", "remove_warn", ButtonStyle.Danger);
```

</details>

<details>
<summary><strong>☕ Java (<code>JDA</code>) — <code>EmbedBuilder</code> e <code>Button</code></strong></summary>

```java
final String nomeLoja = "Loja Oficial";

EmbedBuilder embed = new EmbedBuilder()
    .setAuthor(nomeLoja)
    .setTitle("🛒 Pedido Confirmado #" + pedidoId)
    .setColor(0x5865F2)
    .setDescription("Obrigado pela compra, **" + clienteNome + "**!\nSeu produto já está liberado.")
    .addField("Plano", planoSelecionado, true)
    .addField("Valor", valorTotal, true)
    .setFooter("Atendimento 24h");

Button btnAtivar = Button.success("activate_key", "Ativar Licença");
Button btnSuporte = Button.link("https://discord.com", "Falar com Suporte");
```

</details>

<details>
<summary><strong>📦 JSON / JSONC — Components V2 (Container, TextDisplay, Separator e Section)</strong></summary>

```jsonc
{
  // Container principal (Components V2)
  "type": 17,
  "accent_color": 10181046,
  "components": [
    {
      "type": 10,
      "content": "## Central de Atendimento\nSelecione uma opção abaixo para abrir seu ticket.\n-# Horário: 09h às 18h"
    },
    { "type": 14, "divider": true, "spacing": 1 },
    {
      "type": 9,
      "components": [
        { "type": 10, "content": "**Suporte Técnico**\nDúvidas sobre infraestrutura ou deploy." }
      ],
      "accessory": {
        "type": 2,
        "style": 1,
        "label": "Abrir Ticket",
        "custom_id": "open_support"
      }
    }
  ]
}
```

</details>

---

## 🛡️ Validações Automáticas da API

Enquanto você edita (ou simula valores nas variáveis), a extensão alerta no topo do painel caso alguma regra oficial do Discord seja violada:

| Regra Verificada | Limite da API do Discord |
| :--- | :--- |
| **Embeds por mensagem** | Máximo de **10 embeds** |
| **Título do Embed** | Máximo de **256 caracteres** |
| **Descrição do Embed** | Máximo de **4.096 caracteres** |
| **Quantidade de Fields** | Máximo de **25 fields** por embed |
| **Nome / Valor do Field** | Máximo de **256** / **1.024 caracteres** |
| **Total de texto nos Embeds** | Soma máxima de **6.000 caracteres** por mensagem |
| **Botões por `ActionRow`** | Máximo de **5 botões** por linha e **80 caracteres** no label |
| **Conflito Components V2** | Alerta ao misturar `IS_COMPONENTS_V2` com `embeds` legados na mesma mensagem |

---

## ❓ Perguntas Frequentes (FAQ)

### 🔒 A extensão executa o meu código para gerar o preview?
**Não.** Todo o reconhecimento é feito por análise estática do código-fonte. Nenhum trecho do seu projeto é executado e nenhuma credencial ou token de bot é acessado.

### 🧪 Como simulo variáveis que vêm de banco de dados ou parâmetros de função?
Clique em **`{x}`** na barra superior do preview (ou clique direto em qualquer badge `{variavel}` dentro do embed) para preencher os valores simulados. Você pode usar **Preencher exemplos** para popular tudo em um clique ou salvar um preset em `.discord-preview.json`.

### 🔍 O painel abriu, mas diz que nenhum Embed ou Component foi detectado
Verifique os pontos abaixo:
1. O arquivo aberto deve estar em uma das linguagens suportadas (**TypeScript**, **JavaScript**, **JSON/JSONC**, **Python**, **Go**, **C#** ou **Java**) no canto inferior direito do VS Code.
2. Em arquivos `.json`, garanta que a sintaxe esteja válida.

### 🎯 O botão `Preview individual` (CodeLens) não está aparecendo acima do código
Confirme nas configurações do VS Code (`Ctrl+,`) se a opção **`Editor: Code Lens`** (`editor.codeLens`) está habilitada.

### ⚠️ Por que apareceu um aviso sobre `IS_COMPONENTS_V2` e embeds legados?
Na API do Discord, mensagens enviadas com a flag `IS_COMPONENTS_V2` (`Container`, `TextDisplay`, `Section`, `Separator`, `File`) não aceitam `embeds` tradicionais na mesma resposta. O aviso ajuda a evitar erros `400 Bad Request` quando o bot estiver rodando.

### 🐛 Encontrei um bug ou quero sugerir suporte a outra biblioteca
Abra uma issue na [**página de Issues do GitHub**](https://github.com/thekallum/discord-ui-preview/issues) enviando o trecho de código de exemplo que gerou o comportamento inesperado ou a biblioteca que você gostaria de ver suportada.

---

## <a id="licenca"></a>⚖️ Licença

Este projeto está licenciado sob a **Mozilla Public License 2.0 (MPL-2.0)**.

### Resumo:
* ✅ **Você pode:** Usar comercialmente, modificar, distribuir, usar de forma privada e contar com a concessão de patentes dos contribuidores.
* ❌ **Você NÃO pode:** Usar o nome, as marcas ou os logotipos do autor sem permissão, nem responsabilizá-lo pelo uso do software.
* 🏷️ **Obrigatório:** Disponibilizar o código-fonte dos arquivos cobertos pela licença, incluindo as suas modificações, sob a mesma MPL 2.0 (*copyleft* por arquivo), e manter os avisos de licença e de copyright.
* 🧩 **Flexibilidade:** Você pode combinar o código com arquivos próprios, que podem ter outra licença, desde que cumpra a MPL 2.0 nos arquivos cobertos por ela.
* 🛡️ **Garantia:** O software é fornecido "como está", sem garantias de qualquer tipo.

> [!NOTE]
> Este resumo não substitui a licença. Para ler o texto legal completo, consulte o arquivo [LICENSE](./LICENSE) neste repositório ou a [página oficial da MPL 2.0](https://www.mozilla.org/en-US/MPL/2.0/).

---

<div align="center">

Feito com 💜 por [**Kallum**](https://github.com/thekallum)

</div>