<div align="center">
  <img src="./media/icon.png" width="160" alt="Logo Discord UI Live Preview" />

# 🎨 Discord UI Live Preview

[![EN](https://img.shields.io/badge/EN-2B2D31?style=for-the-badge&logo=data:image/svg%2Bxml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyMCAxNCI%2BPGNsaXBQYXRoIGlkPSJjIj48cmVjdCB3aWR0aD0iMjAiIGhlaWdodD0iMTQiIHJ4PSIyIi8%2BPC9jbGlwUGF0aD48ZyBjbGlwLXBhdGg9InVybCgjYykiPjxyZWN0IHdpZHRoPSIyMCIgaGVpZ2h0PSIxNCIgZmlsbD0iI2IyMjIzNCIvPjxwYXRoIGQ9Ik0wIDNoMjBNMCA3aDIwTTAgMTFoMjAiIHN0cm9rZT0iI2ZmZiIgc3Ryb2tlLXdpZHRoPSIyIi8%2BPHJlY3Qgd2lkdGg9IjkiIGhlaWdodD0iOCIgZmlsbD0iIzNjM2I2ZSIvPjxwYXRoIGQ9Ik0yIDJoMW0zIDBoMU00IDRoMU0yIDZoMW0zIDBoMSIgc3Ryb2tlPSIjZmZmIi8%2BPC9nPjwvc3ZnPg==)](https://github.com/thekallum/discord-ui-preview/blob/main/README.md)
[![PT-BR](https://img.shields.io/badge/PT--BR-5865F2?style=for-the-badge&logo=data:image/svg%2Bxml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyMCAxNCI%2BPHJlY3Qgd2lkdGg9IjIwIiBoZWlnaHQ9IjE0IiByeD0iMiIgZmlsbD0iIzAwOWMzYiIvPjxwb2x5Z29uIHBvaW50cz0iMTAsMiAxOCw3IDEwLDEyIDIsNyIgZmlsbD0iI2ZmZGYwMCIvPjxjaXJjbGUgY3g9IjEwIiBjeT0iNyIgcj0iMi44IiBmaWxsPSIjMDAyNzc2Ii8%2BPC9zdmc%2B)](https://github.com/thekallum/discord-ui-preview/blob/main/README.pt-br.md)

[![VS Code Marketplace](https://img.shields.io/badge/VS_Code_Marketplace-Instalar-007ACC?style=for-the-badge&logo=data:image/svg%2Bxml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0iI2ZmZiI%2BPHBhdGggZmlsbC1ydWxlPSJldmVub2RkIiBkPSJNMTggMUw3IDEwLjUgMi41IDcgMSA4LjIgNC44IDEyIDEgMTUuOCAyLjUgMTcgNyAxMy41IDE4IDIzbDUtMi40VjMuNEwxOCAxek0xOCA2LjV2MTFMMTEuMiAxMnoiLz48L3N2Zz4=)](https://marketplace.visualstudio.com/items?itemName=thekallum.embed-ui-preview)
[![Versão](https://img.shields.io/github/package-json/v/thekallum/discord-ui-preview?label=Vers%C3%A3o&logo=github&style=for-the-badge&color=5865F2)](https://marketplace.visualstudio.com/items?itemName=thekallum.embed-ui-preview)
![Suporte](https://img.shields.io/badge/Linguagens-12_Suportadas-3178C6?style=for-the-badge&logo=data:image/svg%2Bxml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZmZmIiBzdHJva2Utd2lkdGg9IjIuNSIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2UtbGluZWpvaW49InJvdW5kIj48cGF0aCBkPSJNOCA3bC01IDUgNSA1TTE2IDdsNSA1LTUgNU0xNCA0bC00IDE2Ii8%2BPC9zdmc%2B)
![Idiomas](https://img.shields.io/badge/Idiomas-PT--BR%20%7C%20EN-57F287?style=for-the-badge&logo=data:image/svg%2Bxml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZmZmIiBzdHJva2Utd2lkdGg9IjIiPjxjaXJjbGUgY3g9IjEyIiBjeT0iMTIiIHI9IjkiLz48ZWxsaXBzZSBjeD0iMTIiIGN5PSIxMiIgcng9IjQiIHJ5PSI5Ii8%2BPHBhdGggZD0iTTMgMTJoMTgiLz48L3N2Zz4=)
![License: MPL 2.0](https://img.shields.io/badge/License-MPL_2.0-8A2BE2?logo=mozilla&logoColor=white&style=for-the-badge)

**Visualize, valide e exporte Embeds, Components V2 e Modals do Discord sem sair do VS Code.**
<br>
Veja em tempo real como suas mensagens, botões, Select Menus, MediaGallery, containers, modais e anexos vão aparecer no Discord enquanto você escreve o código — com **simulador inteligente de variáveis com IA nativa (`vscode.lm`)**, **exportação direta para JSON**, **configurações nativas** e suporte a **12 linguagens**.

[📥 Instalar no VS Code](https://marketplace.visualstudio.com/items?itemName=thekallum.embed-ui-preview) • [🐛 Reportar Bug](https://github.com/thekallum/discord-ui-preview/issues) • [💡 Sugerir Melhoria](https://github.com/thekallum/discord-ui-preview/issues)

</div>

---

## 📑 Índice

- [📸 Sobre a Extensão](#-sobre-a-extensão)
  - [Principais Recursos](#principais-recursos)
- [🌐 Linguagens e Bibliotecas Suportadas](#-linguagens-e-bibliotecas-suportadas)
- [📥 Como Instalar](#-como-instalar)
- [✨ Como Usar](#-como-usar)
- [⚙️ Configurações (`settings.json`)](#️-configurações-settingsjson)
- [🧪 Simulador de Variáveis, IA e Layout Flexível](#-simulador-de-variáveis-ia-e-layout-flexível)
- [🎛️ Controles do Painel e do Editor](#️-controles-do-painel-e-do-editor)
- [🧩 Exemplos Suportados](#-exemplos-suportados)
- [🛡️ Validações Automáticas da API](#️-validações-automáticas-da-api)
- [❓ Perguntas Frequentes (FAQ)](#-perguntas-frequentes-faq)
- [⚖️ Licença](#licenca)

---

## 📸 Sobre a Extensão

O **Discord UI Live Preview** foi criado para acabar com o vai e volta entre o editor e um servidor de testes só para conferir cores, alinhamento de fields, valores dinâmicos, formulários modais ou hierarquia de **Components V2**.

A extensão analisa o seu código de forma **100% estática** (sem executar o bot), resolve constantes locais e strings multilinha automaticamente, transforma expressões dinâmicas em placeholders interativos e renderiza um preview fiel ao cliente desktop atual do Discord ao lado do seu editor.

<div align="center">
  <img src="https://i.imgur.com/tXw5cpr.gif" width="800" alt="Demonstração do Discord UI Live Preview" />
</div>

### Principais Recursos
- **⚡ Atualização Instantânea:** Edite textos, cores, emojis, botões ou campos de modal e veja o resultado em tempo real.
- **🌐 12 Linguagens e Formatos:** Suporte a **TypeScript/JavaScript**, **Python**, **Rust**, **Lua**, **Kotlin**, **Go**, **C#**, **Java**, **C++**, **PHP**, **YAML** e **JSON/JSONC**.
- **🧩 Embeds, Components V2 e Modals:** Suporta Embeds legados, `Container`, `TextDisplay`, `Section`, `Thumbnail`, `MediaGallery`, `Separator`, `File`, `ActionRow`, `Button`, **Select Menus interativos** (`String`, `User`, `Role`, `Mentionable`, `Channel`), **Modals (`TextInput` curto e parágrafo)**, conteúdo textual (`content`) e anexos.
- **📋 Copiar JSON com um Clique:** Exporte o payload JSON limpo de qualquer card (pronto para webhooks e ferramentas como Discohook), já com variáveis simuladas aplicadas e `flags: 32768` automático em Components V2.
- **📝 Markdown Completo do Discord:** Renderiza blocos de código multilinha com linguagem, citações (`>` e `>>>`), spoilers clicáveis (`||texto||`), timestamps dinâmicos (`<t:unix:estilo>`), emojis customizados estáticos/animados (`<:nome:id>` / `<a:nome:id>`), sublinhado, tachado e menções nativas.
- **✨ Preenchimento Contextual com IA (`vscode.lm`):** Gere valores fictícios coerentes no idioma e contexto dos seus blocos usando os modelos nativos já configurados no VS Code (como GitHub Copilot) — sob demanda e sem precisar de chaves de API.
- **🧪 Simulador Inteligente de Variáveis:** Preencha variáveis dinâmicas (`${ticketId}`, `f"{usuario.mention}"`, cores dinâmicas, URLs), clique direto nos badges `{variavel}` dentro do preview, gere exemplos offline instantâneos ou salve presets em `.discord-preview.json`. Ao focar um único bloco, o simulador filtra automaticamente apenas as variáveis usadas por ele.
- **📐 Layout Flexível e Redimensionável:** Encaixe o simulador no **Topo** (horizontal) ou nas laterais **Esquerda / Direita** (vertical em coluna única com botões SVG compactos), arraste a divisória para redimensionar e mantenha suas preferências salvas automaticamente.
- **⚙️ Personalização & Idioma Automático:** Configure nome e avatar do bot, tema padrão (`auto`, `dark` ou `light`) e exibição do CodeLens direto no `settings.json`, com interface adaptada automaticamente para **Português (PT-BR)** e **Inglês (EN)**.
- **🎯 Preview Individual direto no Código (CodeLens):** Um ícone discreto de preview aparece acima de cada Embed, Component ou Modal no editor para isolar aquele bloco em um clique.
- **🛡️ Alerta de Limites antes do Erro:** Validação em tempo real dos limites oficiais da API do Discord — recalculada automaticamente inclusive com os valores simulados.

---

## 🌐 Linguagens e Bibliotecas Suportadas

| Linguagem / Formato | Extensões | Bibliotecas / Padrões Reconhecidos |
| :--- | :--- | :--- |
| **TypeScript / JavaScript** | `.ts`, `.tsx`, `.js`, `.jsx` | `discord.js` (`EmbedBuilder`, `ModalBuilder`, `TextInputBuilder`, `*SelectMenuBuilder`, `ContainerBuilder`, `SectionBuilder`, `TextDisplayBuilder`, `ThumbnailBuilder`, `MediaGalleryBuilder`, `SeparatorBuilder`, `FileBuilder`, `ActionRowBuilder`, `ButtonBuilder`, `AttachmentBuilder`), constantes locais e objetos literais |
| **Python** | `.py` | `discord.py`, `py-cord`, `nextcord` (`Embed`, `add_field`, `set_footer`, `ui.Modal`, `ui.TextInput`, `ui.Select` / `*Select`, `ui.Container`, `ui.TextDisplay`, `ui.MediaGallery`, `ui.Separator`, `ui.Section`, `ui.ActionRow`, `ui.Button`, `@ui.button`, `File`, constantes locais, concatenação implícita multilinha e `dict`) |
| **Rust** | `.rs` | `serenity`, `poise`, `twilight` (`CreateEmbed::new`, `CreateButton`, `CreateSelectMenu`, `CreateInputText`, `CreateModal`, `CreateActionRow`) |
| **Lua** | `.lua` | `Discordia` (Luvit) e payloads de webhooks em tabelas Lua (muito usados em **FiveM**, **Roblox** e **MTA**), com concatenação `..` e constantes locais |
| **Kotlin** | `.kt`, `.kts` | Modo híbrido: `JDA` builders (`EmbedBuilder`, `Button.*`, `Modal.create`) e **Kord DSL** (`embed { ... }`, `actionRow { ... }`, `modal { ... }`) |
| **Go** | `.go` | `discordgo` (`MessageEmbed`, `MessageSend`, `WebhookParams`, `InteractionResponseData`, `ActionsRow`, `Button`, `SelectMenu`, `TextInput`) |
| **C#** | `.cs` | `Discord.Net` (`EmbedBuilder`, inicializadores de objeto `{ Title = ... }`, `ButtonBuilder`, `SelectMenuBuilder`, `TextInputBuilder`, `ModalBuilder`, `ComponentBuilder`, `ContainerBuilder`, `TextDisplayBuilder`, `MediaGalleryBuilder`) |
| **Java** | `.java` | `JDA` (`EmbedBuilder`, `Button.primary/secondary/success/danger/link`, `StringSelectMenu.create`, `TextInput.create`, `Modal.create`, `ActionRow.of`) |
| **C++** | `.cpp`, `.cc`, `.hpp` | `D++ (DPP)` (`dpp::embed`, `dpp::component`, `dpp::interaction_modal_response`) |
| **PHP** | `.php` | `DiscordPHP` e payloads de webhook em arrays associativos (`['embeds' => [...]]` e `array(...)`) |
| **YAML** | `.yml`, `.yaml` | Templates de mensagens, embeds únicos/múltiplos, descrições multilinha (`|` e `>`), Components V2 e Modals |
| **JSON / JSONC** | `.json`, `.jsonc` | Payloads crus de Embeds, mensagens completas, Components V2 e Modals (com ou sem comentários) |

> [!NOTE]
> Todo o reconhecimento é feito por análise estática no arquivo aberto, sem executar o código do seu bot e sem acessar tokens ou arquivos `.env`. Estruturas importadas dinamicamente de outros módulos podem exigir preenchimento manual no simulador.

---

## 📥 Como Instalar

> [!IMPORTANT]
> Esta extensão requer o **Visual Studio Code 1.90.0 ou superior** para o funcionamento da IA nativa. Para visualizar o ícone de preview individual acima de cada bloco no código, mantenha `Editor: Code Lens` (`editor.codeLens`) e `discordPreview.enableCodeLens` habilitados nas configurações do VS Code.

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

### Modo 1 — Preview individual de um bloco (CodeLens)
1. Abra qualquer arquivo suportado (`.ts`, `.js`, `.py`, `.rs`, `.lua`, `.kt`, `.go`, `.cs`, `.java`, `.cpp`, `.php`, `.yaml`, `.json`, etc.).
2. Clique no ícone de **Preview individual** exibido acima da definição do Embed, Component ou Modal no editor.
3. O painel abre focado somente naquele bloco e o simulador exibe apenas as variáveis usadas por ele — clique em **`Ver todos`** quando quiser voltar à visão completa do arquivo.

### Modo 2 — Lista completa do arquivo e múltiplos arquivos
1. Clique no ícone de **Abrir Live Preview** no canto superior direito do editor (ou pressione `Ctrl+Shift+P` e execute **`Embed UI: Abrir Live Preview`**).
2. Cada Embed, Component ou Modal aparece em um card identificado com o número da linha no código.
3. Clique no badge **`arquivo:linha`** para ir direto àquela linha no editor, em **`Copiar JSON`** para copiar o payload pronto ou em **`Focar`** para isolar apenas aquele card.

> [!TIP]
> Trabalhando com vários painéis ao mesmo tempo? Clique no botão **`Adicionar`** na barra de abas para selecionar múltiplos arquivos do seu workspace e alterne entre as abas individuais ou a visão **`Todos`**. Você também pode clicar diretamente em qualquer badge `{variavel}` dentro do preview para abrir o simulador já focado naquele campo.

---

## ⚙️ Configurações (`settings.json`)

Personalize o comportamento e a aparência do preview diretamente nas configurações do VS Code (`Ctrl+,` → pesquise por **Discord UI Live Preview**) ou no seu `settings.json`:

| Configuração | Tipo | Padrão | Descrição |
| :--- | :--- | :--- | :--- |
| `discordPreview.botName` | `string` | `"Discord UI Bot"` | Nome personalizado do bot exibido nas mensagens do preview. |
| `discordPreview.botAvatarUrl` | `string` | `""` | URL HTTPS de uma imagem para o avatar do bot (vazio usa o ícone padrão). |
| `discordPreview.enableCodeLens` | `boolean` | `true` | Exibe ou oculta o atalho CodeLens acima de cada bloco no editor. |
| `discordPreview.defaultTheme` | `"auto" \| "dark" \| "light"` | `"auto"` | Tema inicial do painel (`auto` acompanha o tema ativo do VS Code). |

```json
{
  "discordPreview.botName": "Meu Bot Oficial",
  "discordPreview.botAvatarUrl": "[https://cdn.discordapp.com/embed/avatars/0.png](https://cdn.discordapp.com/embed/avatars/0.png)",
  "discordPreview.enableCodeLens": true,
  "discordPreview.defaultTheme": "auto"
}
```

---

## 🧪 Simulador de Variáveis, IA e Layout Flexível

Constantes declaradas no mesmo arquivo (como `const MAX_ALERTAS = 3` ou `NOME_BOT = "Suporte"`) e strings multilinha entre parênteses são resolvidas automaticamente. Para dados dinâmicos vindos de banco de dados, eventos ou APIs:

1. Clique no ícone **`{ }`** no canto superior direito do preview — ou clique diretamente sobre qualquer badge **`{variavel}`** dentro do card.
2. **Preenchimento automático (IA ou Offline):**
   - **Preencher com IA (ícone de brilhos):** utiliza a API nativa `vscode.lm` do VS Code (ex.: GitHub Copilot) para gerar valores realistas de acordo com o contexto e idioma do bloco, incluindo cores hexadecimais, menções, URLs e IDs válidos. A requisição é cancelável e só roda quando você clica no botão.
   - **Preencher exemplos (ícone de raio):** preenchimento local instantâneo e 100% offline, ideal quando não há modelo de IA ativo no VS Code.
3. **Escopo automático por contexto:**
   - **Visão completa (`Ver todos`):** lista todas as variáveis detectadas nos arquivos exibidos e libera o campo para adicionar variáveis personalizadas.
   - **Visão individual (`Focar` / CodeLens):** filtra automaticamente para mostrar apenas as variáveis usadas pelo bloco focado; **Preencher com IA**, **Preencher exemplos** e **Limpar** agem somente sobre elas.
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
| **Ícone `$(open-preview)`** | Acima do código (CodeLens) | Abre o preview isolando apenas aquele Embed, Component ou Modal específico. |
| **Ícone `{ }`** | Canto superior direito | Abre ou recolhe o **Simulador de Variáveis** (exibe um ponto roxo quando há placeholders detectados no contexto atual). |
| **Ícone `@`** | Canto superior direito | Ativa ou desativa a simulação de **destaque de menção** (faixa lateral amarela). |
| **Ícone Sol / Lua** | Canto superior direito | Alterna o preview entre o **modo escuro** e o **modo claro** do Discord. |
| **Esquerda / Direita / Topo** | Cabeçalho do simulador | Muda o simulador entre layout horizontal (topo) e lateral vertical (campos empilhados e botões compactos). |
| **Divisória arrastável** | Borda do simulador | Arraste para redimensionar altura/largura; duplo clique restaura o tamanho padrão. |
| **Preencher com IA** | Barra do simulador | Gera valores contextuais para as variáveis visíveis usando a API nativa `vscode.lm` do VS Code. |
| **Preencher exemplos** | Barra do simulador | Preenche instantaneamente e offline as variáveis vazias com exemplos locais. |
| **Limpar / .json** | Barra do simulador | Limpa os campos do escopo atual ou salva/carrega presets em `.discord-preview.json`. |
| **Badge `arquivo:linha`** | Cabeçalho de cada card | Abre o arquivo e move o cursor diretamente para a linha onde o bloco foi definido. |
| **Botão `Copiar JSON`** | Card / Barra de foco | Copia o payload JSON pronto para webhooks/Discohook com os valores simulados aplicados. |
| **Botão `Focar` / `Ver todos`** | Card / Barra de foco | Alterna entre o preview individual (com filtro automático de variáveis) e a listagem completa do arquivo. |
| **Barra de filtro** | Topo da lista do arquivo | Filtra blocos por título, nome de variável, texto ou linha em arquivos grandes. |
| **Abas / `Todos` / `Adicionar`** | Barra de abas | Monitora vários arquivos simultaneamente; duplo clique na aba abre o arquivo no editor. |

---

## 🧩 Exemplos Suportados

Clique na linguagem ou recurso desejado abaixo para expandir o exemplo:

<details>
<summary><strong>1. TypeScript / JavaScript (<code>discord.js</code>) — Embed, Select Menu, Modal e Anexo</strong></summary>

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

const modalTicket = new ModalBuilder()
  .setCustomId('ticket_modal')
  .setTitle(`Abrir Ticket #${ticketId}`)
  .addComponents(
    new ActionRowBuilder().addComponents(
      new TextInputBuilder()
        .setCustomId('assunto')
        .setLabel('Assunto')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('Ex.: Dúvida sobre faturamento')
        .setRequired(true)
    ),
    new ActionRowBuilder().addComponents(
      new TextInputBuilder()
        .setCustomId('detalhes')
        .setLabel('Descreva o problema')
        .setStyle(TextInputStyle.Paragraph)
        .setRequired(true)
    )
  );
```

</details>

<details>
<summary><strong>2. Python (<code>discord.py</code> / <code>py-cord</code> / <code>nextcord</code>) — Embed, Components V2 e <code>ui.Modal</code></strong></summary>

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
embed.add_field(name="Alertas", value=f"`{alertas}/{MAX_ALERTAS_IA}`", inline=True)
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

class TicketModal(discord.ui.Modal, title="Novo Atendimento"):
    assunto = discord.ui.TextInput(label="Assunto", placeholder="Resumo do pedido")
    detalhes = discord.ui.TextInput(label="Detalhes", style=discord.TextStyle.paragraph)
```

</details>

<details>
<summary><strong>3. Rust (<code>serenity</code> / <code>poise</code>) — <code>CreateEmbed</code> e <code>CreateModal</code></strong></summary>

```rust
let embed = CreateEmbed::new()
    .title("🦀 Status do Cluster")
    .description("Todos os shards operando normalmente.")
    .color(0x57F287)
    .field("Latência", "14ms", true)
    .field("Uptime", "99.98%", true)
    .footer(CreateEmbedFooter::new("Monitoramento em tempo real"));

let modal = CreateModal::new("report_modal", "Reportar Problema")
    .components(vec![
        CreateActionRow::InputText(
            CreateInputText::new(InputTextStyle::Short, "Resumo", "summary")
                .placeholder("Descreva em poucas palavras")
        ),
    ]);
```

</details>

<details>
<summary><strong>4. Lua (FiveM / Roblox / Discordia) — Webhook com Tabela Lua</strong></summary>

```lua
local payload = {
    content = "Novo registro de " .. playerName,
    embeds = {
        {
            title = "🚨 Log de Moderação",
            description = "Ação executada no servidor principal.",
            color = 0xED4245,
            fields = {
                { name = "Jogador", value = playerName, inline = true },
                { name = "Motivo", value = "Anti-RP", inline = true },
            },
            footer = { text = "Sistema de Auditoria" },
        },
    },
}
```

</details>

<details>
<summary><strong>5. Kotlin (<code>Kord</code> DSL e <code>JDA</code>) — Embed e Botões</strong></summary>

```kotlin
embed {
    title = "⚡ Status da API"
    description = "Serviços operando sem incidentes."
    color = Color(0x5865F2)
    field {
        name = "Região"
        value = "sa-east-1"
        inline = true
    }
    field {
        name = "Uptime"
        value = "99.95%"
        inline = true
    }
}
```

</details>

<details>
<summary><strong>6. Go (<code>discordgo</code>) — <code>MessageSend</code>, <code>MessageEmbed</code> e <code>ActionsRow</code></strong></summary>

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
<summary><strong>7. C# (<code>Discord.Net</code>), Java (<code>JDA</code>), C++ (<code>D++</code>) e PHP</strong></summary>

```csharp
// C# (Discord.Net)
var embed = new EmbedBuilder { Title = $"✅ Pedido #{pedidoId} Confirmado" }
    .WithDescription($"Obrigado pela compra, {usuarioMention}!")
    .WithColor(0x57F287)
    .AddField("Status", "🟢 Aprovado", inline: true)
    .WithCurrentTimestamp();
```

```java
// Java (JDA)
EmbedBuilder embed = new EmbedBuilder()
    .setTitle("🛡️ Aviso de Moderação")
    .setColor(Color.decode("#ED4245"))
    .addField("Usuário", usuarioNome, true)
    .setFooter("Executado por " + staffNome);
```

```cpp
// C++ (D++ / DPP)
dpp::embed e = dpp::embed()
    .set_title("⚙️ Alerta do Servidor")
    .set_description("Backup concluído com sucesso.")
    .set_color(0x5865F2);
```

```php
// PHP
$payload = [
    'embeds' => [
        [
            'title' => '🛒 Novo Pedido',
            'description' => 'Pagamento aprovado com sucesso.',
            'color' => 0x57F287,
        ],
    ],
];
```

</details>

<details>
<summary><strong>8. YAML e JSON/JSONC — Templates, Components V2, Select Menu e MediaGallery</strong></summary>

```yaml
# embeds.yaml
welcome:
  content: "Bem-vindo {usuario.mention}!"
  embeds:
    - title: "🎉 Servidor Oficial"
      color: "#5865F2"
      description: |
        Leia as regras e escolha seus cargos.
        -# Atualizado <t:1765670400:R>
      fields:
        - name: "Canal de Suporte"
          value: "<#123456789012345678>"
          inline: true
```

```jsonc
{
  // Container principal (type 17) com MediaGallery (type 12) e StringSelect (type 3)
  "type": 17,
  "accent_color": 9133302,
  "components": [
    {
      "type": 10,
      "content": "## Central de Atendimento\nOlá {usuario.mention}, selecione uma categoria abaixo."
    },
    {
      "type": 12,
      "items": [
        { "media": { "url": "[https://cdn.discordapp.com/embed/avatars/0.png](https://cdn.discordapp.com/embed/avatars/0.png)" }, "description": "Banner" }
      ]
    },
    { "type": 14, "divider": true, "spacing": 1 },
    {
      "type": 1,
      "components": [
        {
          "type": 3,
          "placeholder": "Escolha uma categoria...",
          "options": [
            { "label": "Suporte Técnico", "value": "tech", "description": "Infraestrutura e deploy" },
            { "label": "Financeiro", "value": "billing", "description": "Planos e cobranças" }
          ]
        }
      ]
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
| **Select Menus** | Máximo de **150 caracteres** no placeholder e **25 opções** no `StringSelect` |
| **MediaGallery (V2)** | Máximo de **10 itens** de mídia por galeria |
| **Modals** | Máximo de **45 caracteres** no título e **5 campos/linhas** por modal |
| **TextInput (`type: 4`)** | Máximo de **45** caracteres no label, **100** no placeholder e **4.000** no valor inicial |
| **Conflito Components V2** | Alerta ao misturar `IS_COMPONENTS_V2` com `embeds` legados na mesma mensagem |

> [!WARNING]
> Mensagens enviadas com **Components V2** (`IS_COMPONENTS_V2` — `Container`, `TextDisplay`, `Section`, `MediaGallery`, `Separator`, `File`) não podem conter `embeds` tradicionais na mesma resposta. Misturar ambos resultará em erro `400 Bad Request` na API do Discord.

---

## ❓ Perguntas Frequentes (FAQ)

### 🔒 A extensão executa o meu código ou envia arquivos para fora?
**Não.** Todo o reconhecimento dos blocos é feito por análise estática local, sem executar o bot e sem ler tokens ou `.env`. O recurso **Preencher com IA** é estritamente sob demanda: só é acionado quando você clica no botão e envia ao provedor de chat configurado no próprio VS Code (`vscode.lm`) apenas o resumo textual dos blocos visíveis e os nomes das variáveis a preencher.

### ✨ Preciso de uma chave de API para usar o "Preencher com IA"?
**Não.** A extensão utiliza a API nativa `vscode.lm` do VS Code (por exemplo, sua conta já conectada ao GitHub Copilot ou outro provedor compatível). Caso você não tenha nenhum modelo de chat ativo no editor, o botão **Preencher exemplos** continua funcionando 100% offline.

### 🧪 Como simulo variáveis dinâmicas ou cores vindas de variáveis?
Clique no ícone **`{ }`** no topo do painel ou clique direto em qualquer badge `{variavel}` dentro do card. Para cores dinâmicas (ex.: `.setColor(corStatus)`), preencha o campo correspondente com um código hexadecimal como `#57f287` ou `0x57f287` — ou use **Preencher com IA** para gerar automaticamente.

### 📋 Posso exportar o resultado do preview para testar em um Webhook ou Discohook?
**Sim.** Clique no botão **Copiar JSON** no cabeçalho de qualquer card (ou na barra superior no modo focado). O payload copiado já inclui os valores preenchidos no Simulador de Variáveis e, no caso de Components V2, adiciona automaticamente `"flags": 32768`.

### 🔍 O painel abriu, mas diz que nenhum Embed, Component ou Modal foi detectado
Verifique os pontos abaixo:
1. O arquivo aberto deve estar em uma das 12 linguagens suportadas (**TypeScript**, **JavaScript**, **TSX/JSX**, **JSON/JSONC**, **YAML**, **Python**, **Rust**, **Lua**, **Kotlin**, **Go**, **C#**, **Java**, **C++** ou **PHP**) no canto inferior direito do VS Code.
2. Em arquivos `.json` ou `.yaml`, garanta que a sintaxe esteja válida.
3. Estruturas retornadas dinamicamente de outros arquivos ou bibliotecas externas ainda não podem ser inferidas entre múltiplos módulos.

### 🎯 O ícone de preview individual (CodeLens) não aparece acima do código
Confirme nas configurações do VS Code (`Ctrl+,`) se **`Editor: Code Lens`** (`editor.codeLens`) e **`discordPreview.enableCodeLens`** estão habilitados.

### ⚠️ Por que apareceu um aviso sobre `IS_COMPONENTS_V2` e embeds legados?
Na API do Discord, mensagens enviadas com a flag `IS_COMPONENTS_V2` (`Container`, `TextDisplay`, `Section`, `MediaGallery`, `Separator`, `File`) não aceitam `embeds` tradicionais na mesma resposta. O aviso ajuda a evitar erros `400 Bad Request` quando o bot estiver rodando.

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