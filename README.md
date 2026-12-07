<div align="center">
  <img src="./media/icon.png" width="160" alt="Logo Discord UI Live Preview" />

# 🎨 Discord UI Live Preview

[![VS Code Marketplace](https://img.shields.io/badge/VS_Code_Marketplace-Instalar-007ACC?style=for-the-badge)](https://marketplace.visualstudio.com/items?itemName=thekallum.embed-ui-preview)
[![Versão](https://img.shields.io/github/package-json/v/thekallum/discord-ui-preview?label=Vers%C3%A3o&logo=github&style=for-the-badge&color=5865F2)](https://marketplace.visualstudio.com/items?itemName=thekallum.embed-ui-preview)
![Suporte](https://img.shields.io/badge/Linguagens-TS%20%7C%20JS%20%7C%20PY%20%7C%20Go%20%7C%20C%23%20%7C%20Java%20%7C%20JSON-3178C6?style=for-the-badge)
![License: MPL 2.0](https://img.shields.io/badge/License-MPL_2.0-8A2BE2?logo=mozilla&logoColor=white&style=for-the-badge)

**Visualize e simule seus Embeds e Components V2 do Discord sem sair do VS Code.**
<br>
Veja em tempo real como suas mensagens, botões, containers e anexos vão aparecer no Discord enquanto você escreve o código — com **simulador inteligente de variáveis com IA nativa (`vscode.lm`)**, **layout redimensionável**, **preview individual por bloco** e suporte a múltiplas linguagens.

[📥 Instalar no VS Code](https://marketplace.visualstudio.com/items?itemName=thekallum.embed-ui-preview) • [🐛 Reportar Bug](https://github.com/thekallum/discord-ui-preview/issues) • [💡 Sugerir Melhoria](https://github.com/thekallum/discord-ui-preview/issues)

</div>

---

## 📑 Índice

- [📸 Sobre a Extensão](#-sobre-a-extensão)
  - [Principais Recursos](#principais-recursos)
- [🌐 Linguagens e Bibliotecas Suportadas](#-linguagens-e-bibliotecas-suportadas)
- [📥 Como Instalar](#-como-instalar)
- [✨ Como Usar](#-como-usar)
- [🧪 Simulador de Variáveis, IA e Layout Flexível](#-simulador-de-variáveis-ia-e-layout-flexível)
- [🎛️ Controles do Painel e do Editor](#️-controles-do-painel-e-do-editor)
- [🧩 Exemplos Suportados](#-exemplos-suportados)
- [🛡️ Validações Automáticas da API](#️-validações-automáticas-da-api)
- [❓ Perguntas Frequentes (FAQ)](#-perguntas-frequentes-faq)
- [⚖️ Licença](#licenca)

---

## 📸 Sobre a Extensão

O **Discord UI Live Preview** foi criado para acabar com o vai e volta entre o editor e um servidor de testes só para conferir cores, alinhamento de fields, valores dinâmicos ou hierarquia de **Components V2**.

A extensão analisa o seu código de forma **100% estática** (sem executar o bot), resolve constantes locais e strings multilinha automaticamente, transforma expressões dinâmicas em placeholders interativos e renderiza um preview fiel ao cliente desktop atual do Discord ao lado do seu editor.

<div align="center">
  <img src="https://i.imgur.com/tXw5cpr.gif" width="800" alt="Demonstração do Discord UI Live Preview" />
</div>

### Principais Recursos
- **⚡ Atualização Instantânea:** Edite textos, cores, emojis ou botões e veja o resultado em tempo real.
- **✨ Preenchimento Contextual com IA (`vscode.lm`):** Gere valores fictícios coerentes no idioma e contexto dos seus embeds usando os modelos nativos já configurados no VS Code (como GitHub Copilot) — sob demanda e sem precisar de chaves de API.
- **🧪 Simulador Inteligente de Variáveis:** Preencha variáveis dinâmicas (`${ticketId}`, `f"{usuario.mention}"`, cores dinâmicas, URLs), clique direto nos badges `{variavel}` dentro do embed, gere exemplos offline instantâneos ou salve presets em `.discord-preview.json`. Ao focar um único embed, o simulador filtra automaticamente apenas as variáveis usadas por aquele bloco.
- **📐 Layout Flexível e Redimensionável:** Encaixe o simulador no **Topo** (horizontal) ou nas laterais **Esquerda / Direita** (vertical em coluna única com botões SVG compactos), arraste a divisória para redimensionar e mantenha suas preferências salvas automaticamente.
- **🎯 Preview Individual direto no Código (CodeLens):** Um ícone discreto de preview aparece acima de cada Embed ou Component no editor para isolar aquele bloco em um clique.
- **📍 Cards Separados com Navegação:** Na lista completa do arquivo, cada bloco aparece separado com índice, nome/variável, badge `arquivo:linha` clicável (leva o cursor direto ao código), botão `Focar` e barra de filtro rápido.
- **🌐 Suporte Multi-linguagem:** Compatível com **TypeScript**, **JavaScript**, **TSX/JSX**, **JSON/JSONC**, **Python**, **Go**, **C#** e **Java**.
- **🧩 Embeds & Components V2:** Suporta Embeds legados, `Container`, `TextDisplay`, `Section`, `Thumbnail`, `Separator`, `File`, `ActionRow`, `Button`, conteúdo textual (`content`) e anexos.
- **🛡️ Alerta de Limites antes do Erro:** Validação em tempo real dos limites oficiais da API do Discord — recalculada automaticamente inclusive com os valores simulados.

---

## 🌐 Linguagens e Bibliotecas Suportadas

| Linguagem | Extensões | Bibliotecas / Formatos Reconhecidos |
| :--- | :--- | :--- |
| **TypeScript / JavaScript** | `.ts`, `.tsx`, `.js`, `.jsx` | `discord.js` (`EmbedBuilder`, `ContainerBuilder`, `TextDisplayBuilder`, `SeparatorBuilder`, `FileBuilder`, `ActionRowBuilder`, `ButtonBuilder`, `AttachmentBuilder`), constantes locais e objetos literais |
| **Python** | `.py` | `discord.py`, `py-cord`, `nextcord` (`Embed`, `add_field`, `set_footer`, `ui.Container`, `ui.TextDisplay`, `ui.Separator`, `ui.Section`, `ui.ActionRow`, `ui.Button`, `@ui.button`, `File`, constantes locais, concatenação implícita multilinha e `dict`) |
| **Go** | `.go` | `discordgo` (`MessageEmbed`, `MessageSend`, `ActionsRow`, `Button`, `ComponentEmoji`) |
| **C#** | `.cs` | `Discord.Net` (`EmbedBuilder.With*`, `ButtonBuilder.With*`, `ComponentBuilder`) |
| **Java** | `.java` | `JDA` (`EmbedBuilder.set*`, `addField`, `Button.primary/secondary/success/danger/link`) |
| **JSON / JSONC** | `.json`, `.jsonc` | Payloads crus de Embeds, mensagens completas e Components V2 (com ou sem comentários) |

> [!NOTE]
> Todo o reconhecimento é feito por análise estática no arquivo aberto, sem executar o código do seu bot e sem acessar tokens ou arquivos `.env`. Estruturas importadas dinamicamente de outros módulos podem exigir preenchimento manual no simulador.

---

## 📥 Como Instalar

> [!IMPORTANT]
> Esta extensão requer o **Visual Studio Code 1.90.0 ou superior** para o funcionamento da IA nativa. Para visualizar o ícone de preview individual acima de cada bloco no código, mantenha a opção `Editor: Code Lens` (`editor.codeLens`) habilitada nas configurações do VS Code.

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
2. Clique no ícone de **Preview individual** exibido discretamente acima da definição do Embed ou Component no editor (passe o mouse para ver o nome do bloco no tooltip).
3. O painel abre focado somente naquele bloco e o simulador exibe apenas as variáveis usadas por ele — clique em **`Ver todos`** quando quiser voltar à visão completa do arquivo.

### Modo 2 — Lista completa do arquivo e múltiplos arquivos
1. Clique no ícone de **Abrir Live Preview** no canto superior direito do editor (ou pressione `Ctrl+Shift+P` e execute **`Discord UI: Abrir Live Preview`**).
2. Cada Embed ou Component aparece em um card identificado com o número da linha no código.
3. Clique no badge **`arquivo:linha`** para ir direto àquela linha no editor ou em **`Focar`** para isolar apenas aquele card.

> [!TIP]
> Trabalhando com vários painéis ao mesmo tempo? Clique no botão **`Adicionar`** na barra de abas para selecionar múltiplos arquivos do seu workspace e alterne entre as abas individuais ou a visão **`Todos`**. Você também pode clicar diretamente em qualquer badge `{variavel}` dentro do preview para abrir o simulador já focado naquele campo.

---

## 🧪 Simulador de Variáveis, IA e Layout Flexível

Constantes declaradas no mesmo arquivo (como `const MAX_ALERTAS = 3` ou `NOME_BOT = "Suporte"`) e strings multilinha entre parênteses são resolvidas automaticamente. Para dados dinâmicos vindos de banco de dados, eventos ou APIs:

1. Clique no ícone **`{ }`** no canto superior direito do preview — ou clique diretamente sobre qualquer badge **`{variavel}`** dentro do embed.
2. **Preenchimento automático (IA ou Offline):**
   - **Preencher com IA (ícone de brilhos):** utiliza a API nativa `vscode.lm` do VS Code (ex.: GitHub Copilot) para gerar valores realistas de acordo com o contexto e idioma do embed, incluindo cores hexadecimais, menções, URLs e IDs válidos. A requisição é cancelável e só roda quando você clica no botão.
   - **Preencher exemplos (ícone de raio):** preenchimento local instantâneo e 100% offline, ideal quando não há modelo de IA ativo no VS Code.
3. **Escopo automático por contexto:**
   - **Visão completa (`Ver todos`):** lista todas as variáveis detectadas nos arquivos exibidos e libera o campo para adicionar variáveis personalizadas.
   - **Visão individual (`Focar` / CodeLens):** filtra automaticamente para mostrar apenas as variáveis usadas pelo embed focado; **Preencher com IA**, **Preencher exemplos** e **Limpar** agem somente sobre elas.
4. **Layout flexível e redimensionável:**
   - **Posição do simulador:** alterne entre **Topo** (horizontal, com rótulos visíveis) e **Esquerda / Direita** (vertical em coluna única, com botões compactos somente com ícones SVG).
   - **Redimensionamento:** arraste a divisória entre o simulador e o chat para ajustar altura ou largura; dê **duplo clique** na divisória para restaurar o tamanho padrão.
5. **Presets compartilháveis:** clique em **Salvar .json** para gravar os valores em `.discord-preview.json` na raiz do projeto:

```json
{
  "variables": {
    "ticketId": "1042",
    "topico": "Configuração do Servidor",
    "usuario.mention": "@Kallum",
    "corStatus": "#57f287"
  }
}
```

> [!NOTE]
> O botão **Preencher com IA** é estritamente sob demanda e não exige chave de API própria: ele envia ao modelo de chat configurado no VS Code apenas o resumo estrutural dos blocos visíveis e os nomes das variáveis a preencher.

> [!CAUTION]
> Nunca salve tokens de bot, senhas, chaves privadas ou dados pessoais reais de usuários no arquivo `.discord-preview.json` caso ele seja versionado no Git. Use apenas dados fictícios ou adicione `.discord-preview.json` ao seu `.gitignore`.

---

## 🎛️ Controles do Painel e do Editor

| Controle | Onde fica | Ação |
| :--- | :--- | :--- |
| **Ícone `$(open-preview)`** | Acima do código (CodeLens) | Abre o preview isolando apenas aquele Embed ou Component específico (tooltip mostra o título). |
| **Ícone `{ }`** | Canto superior direito | Abre ou recolhe o **Simulador de Variáveis** (exibe um ponto roxo quando há placeholders detectados no contexto atual). |
| **Ícone `@`** | Canto superior direito | Ativa ou desativa a simulação de **destaque de menção** (faixa lateral amarela). |
| **Ícone Sol / Lua** | Canto superior direito | Alterna o preview entre o **modo escuro** e o **modo claro** do Discord. |
| **Esquerda / Direita / Topo** | Cabeçalho do simulador | Muda o simulador entre layout horizontal (topo) e lateral vertical (campos empilhados e botões compactos). |
| **Divisória arrastável** | Borda do simulador | Arraste para redimensionar altura/largura; duplo clique restaura o tamanho padrão. |
| **Preencher com IA** | Barra do simulador | Gera valores contextuais para as variáveis visíveis usando a API nativa `vscode.lm` do VS Code. |
| **Preencher exemplos** | Barra do simulador | Preenche instantaneamente e offline as variáveis vazias com exemplos locais. |
| **Limpar / .json** | Barra do simulador | Limpa os campos do escopo atual ou salva/carrega presets em `.discord-preview.json`. |
| **Badge `arquivo:linha`** | Cabeçalho de cada card | Abre o arquivo e move o cursor diretamente para a linha onde o bloco foi definido. |
| **Botão `Focar` / `Ver todos`** | Card / Barra de foco | Alterna entre o preview individual (com filtro automático de variáveis) e a listagem completa do arquivo. |
| **Barra de filtro** | Topo da lista do arquivo | Filtra blocos por título, nome de variável, texto ou linha em arquivos grandes. |
| **Abas / `Todos` / `Adicionar`** | Barra de abas | Monitora vários arquivos simultaneamente; duplo clique na aba abre o arquivo no editor. |

---

## 🧩 Exemplos Suportados

Clique na linguagem desejada abaixo para expandir o exemplo:

<details>
<summary><strong>1. TypeScript / JavaScript (<code>discord.js</code>) — Constantes, Placeholders, Botões e Anexo</strong></summary>

```ts
const NOME_BOT = 'Discord UI Bot';
const MAX_ALERTAS = 3;

const embedTicket = new EmbedBuilder()
  .setAuthor({ name: `${NOME_BOT} • Central de Tickets`, iconURL: avatarUrl })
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
  new ButtonBuilder().setEmoji('✅').setLabel('Assumir').setStyle(ButtonStyle.Success).setCustomId('claim_ticket'),
  new ButtonBuilder().setEmoji('🔒').setLabel(`Fechar #${ticketId}`).setStyle(ButtonStyle.Danger).setCustomId('close_ticket'),
  new ButtonBuilder().setEmoji('📄').setLabel('Ver Logs').setStyle(ButtonStyle.Link).setURL(linkLog)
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
<summary><strong>2. Python (<code>discord.py</code> / <code>py-cord</code> / <code>nextcord</code>) — f-strings, Strings Multilinha e Components V2</strong></summary>

```python
import discord

MAX_ALERTAS_IA = 3

embed = discord.Embed(
    title=f"🎫 Ticket #{ticket_id} — {topico}",
    description=(
        f"Atendimento aberto por {usuario.mention}.\n"
        f"**Motivo:** {motivo}"
    ),
    color=cor_status,
)
embed.add_field(name="Usuário", value=f"{usuario.mention} (`{usuario.id}`)", inline=True)
embed.add_field(name="Alertas", value=f"`{alertas}/{MAX_ALERTAS_IA}`", inline=True)
embed.add_field(name="Responsável", value=staff_nome, inline=True)
embed.set_footer(text=f"Última atualização: {atualizado_em}")

container = discord.ui.Container(
    discord.ui.TextDisplay("## Ações Rápidas\n-# Clique em um botão abaixo"),
    discord.ui.Separator(divider=True),
    discord.ui.ActionRow(
        discord.ui.Button(label="Abrir Ticket", style=discord.ButtonStyle.success, emoji="📩"),
        discord.ui.Button(label="Documentação", url="[https://discord.com](https://discord.com)"),
    ),
    accent_color=0x8B5CF6,
)
```

</details>

<details>
<summary><strong>3. Go (<code>discordgo</code>) — <code>MessageSend</code>, <code>MessageEmbed</code> e <code>ActionsRow</code></strong></summary>

```go
package commands

import "[github.com/bwmarrin/discordgo](https://github.com/bwmarrin/discordgo)"

const serverName = "Suporte Oficial"

func BuildTicketMessage(ticketID string, usuario string) *discordgo.MessageSend {
	embed := &discordgo.MessageEmbed{
		Title:       "🎫 Novo Atendimento",
		Description: "Solicitação recebida em " + serverName,
		Color:       0x5865F2,
		Fields: []*discordgo.MessageEmbedField{
			{Name: "Ticket", Value: ticketID, Inline: true},
			{Name: "Usuário", Value: usuario, Inline: true},
			{Name: "Status", Value: "🟢 Aberto", Inline: true},
		},
		Footer: &discordgo.MessageEmbedFooter{
			Text: "Atendimento em tempo real",
		},
	}

	return &discordgo.MessageSend{
		Content: "@equipe Novo ticket aguardando resposta!",
		Embeds:  []*discordgo.MessageEmbed{embed},
		Components: []discordgo.MessageComponent{
			discordgo.ActionsRow{
				Components: []discordgo.MessageComponent{
					discordgo.Button{
						Label:    "Assumir",
						Style:    discordgo.SuccessButton,
						CustomID: "ticket_claim",
						Emoji:    &discordgo.ComponentEmoji{Name: "✅"},
					},
					discordgo.Button{
						Label:    "Encerrar",
						Style:    discordgo.DangerButton,
						CustomID: "ticket_close",
						Emoji:    &discordgo.ComponentEmoji{Name: "🔒"},
					},
				},
			},
		},
	}
}
```

</details>

<details>
<summary><strong>4. C# (<code>Discord.Net</code>) — <code>EmbedBuilder</code>, Strings Interpoladas e <code>ComponentBuilder</code></strong></summary>

```csharp
using Discord;

const string botNome = "Discord UI Bot";

var embed = new EmbedBuilder()
    .WithTitle($"✅ Pedido #{pedidoId} Confirmado")
    .WithDescription($"Obrigado pela compra, {usuarioMention}!\nPlano ativo: **{planoNome}**")
    .WithColor(0x57F287)
    .AddField("Valor", valorTotal, inline: true)
    .AddField("Status", "🟢 Aprovado", inline: true)
    .WithFooter($"{botNome} • Pagamentos")
    .WithCurrentTimestamp();

var components = new ComponentBuilder()
    .WithButton("Ativar Licença", "activate_key", ButtonStyle.Success)
    .WithButton("Suporte", style: ButtonStyle.Link, url: "[https://discord.com](https://discord.com)");
```

</details>

<details>
<summary><strong>5. Java (<code>JDA</code>) — <code>EmbedBuilder</code> e <code>Button</code></strong></summary>

```java
import net.dv8tion.jda.api.EmbedBuilder;
import net.dv8tion.jda.api.interactions.components.buttons.Button;
import java.awt.Color;

final String sistema = "Painel de Moderação";

EmbedBuilder embed = new EmbedBuilder()
    .setTitle("🛡️ Aviso de Moderação")
    .setDescription("Registro aplicado pelo " + sistema)
    .setColor(Color.decode("#ED4245"))
    .addField("Usuário", usuarioNome, true)
    .addField("Motivo", motivo, true)
    .setFooter("Executado por " + staffNome);

Button btnRecorrer = Button.primary("appeal_warn", "Solicitar Revisão");
Button btnRegras = Button.link("[https://discord.com/guidelines](https://discord.com/guidelines)", "Ver Regras");
```

</details>

<details>
<summary><strong>6. Components V2 (<code>JSON</code> / <code>JSONC</code>) — Container, Section e Placeholders</strong></summary>

```jsonc
{
  // Container principal (type 17) com suporte a placeholders simuláveis
  "type": 17,
  "accent_color": 9133302,
  "components": [
    {
      "type": 10,
      "content": "## Central de Atendimento\nOlá {usuario.mention}, selecione uma opção abaixo para abrir seu ticket.\n-# Horário: 09h às 18h (UTC-3)"
    },
    { "type": 14, "divider": true, "spacing": 1 },
    {
      "type": 9,
      "components": [
        { "type": 10, "content": "**Suporte Técnico**\nDúvidas sobre infraestrutura, deploy ou integrações." }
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

Enquanto você edita (ou preenche variáveis simuladas), a extensão alerta no topo do painel caso alguma regra oficial do Discord seja violada:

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

> [!WARNING]
> Mensagens enviadas com **Components V2** (`IS_COMPONENTS_V2` — `Container`, `TextDisplay`, `Section`, `Separator`, `File`) não podem conter `embeds` tradicionais na mesma resposta. Misturar ambos resultará em erro `400 Bad Request` na API do Discord.

---

## ❓ Perguntas Frequentes (FAQ)

### 🔒 A extensão executa o meu código ou envia arquivos para fora?
**Não.** Todo o reconhecimento dos embeds é feito por análise estática local, sem executar o bot e sem ler tokens ou `.env`. O recurso **Preencher com IA** é estritamente sob demanda: só é acionado quando você clica no botão e envia ao provedor de chat configurado no próprio VS Code (`vscode.lm`) apenas o resumo textual dos embeds visíveis e os nomes das variáveis a preencher.

### ✨ Preciso de uma chave de API para usar o "Preencher com IA"?
**Não.** A extensão utiliza a API nativa `vscode.lm` do VS Code (por exemplo, sua conta já conectada ao GitHub Copilot ou outro provedor compatível). Caso você não tenha nenhum modelo de chat ativo no editor, o botão **Preencher exemplos** continua funcionando 100% offline.

### 🧪 Como simulo variáveis dinâmicas ou cores vindas de variáveis?
Clique no ícone **`{ }`** no topo do painel ou clique direto em qualquer badge `{variavel}` dentro do embed. Para cores dinâmicas (ex.: `.setColor(corStatus)`), preencha o campo correspondente com um código hexadecimal como `#57f287` ou `0x57f287` — ou use **Preencher com IA** para gerar automaticamente.

### 🔍 O painel abriu, mas diz que nenhum Embed ou Component foi detectado
Verifique os pontos abaixo:
1. O arquivo aberto deve estar em uma das linguagens suportadas (**TypeScript**, **JavaScript**, **TSX/JSX**, **JSON/JSONC**, **Python**, **Go**, **C#** ou **Java**) no canto inferior direito do VS Code.
2. Em arquivos `.json`, garanta que a sintaxe esteja válida.
3. Estruturas retornadas dinamicamente de outros arquivos ou bibliotecas externas ainda não podem ser inferidas entre múltiplos módulos.

### 🎯 O ícone de preview individual (CodeLens) não aparece acima do código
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
