<div align="center">
  <img src="./media/icon.png" width="160" alt="Logo Discord UI Live Preview" />

# 🎨 Discord UI Live Preview

[![VS Code Marketplace](https://img.shields.io/badge/VS_Code_Marketplace-Instalar-007ACC?style=for-the-badge)](https://marketplace.visualstudio.com/items?itemName=thekallum.embed-ui-preview)
[![Versão](https://img.shields.io/github/package-json/v/thekallum/discord-ui-preview?label=Vers%C3%A3o&logo=github&style=for-the-badge&color=5865F2)](https://marketplace.visualstudio.com/items?itemName=thekallum.embed-ui-preview)
![Suporte](https://img.shields.io/badge/Linguagens-TS%20%7C%20JS%20%7C%20PY%20%7C%20Go%20%7C%20C%23%20%7C%20Java%20%7C%20JSON-3178C6?style=for-the-badge)
![License: MPL 2.0](https://img.shields.io/badge/License-MPL_2.0-8A2BE2?logo=mozilla&logoColor=white&style=for-the-badge)

**Visualize seus Embeds e Components V2 do Discord sem sair do VS Code.**
<br>
Veja em tempo real como suas mensagens, botões, containers e anexos vão aparecer no Discord enquanto você escreve o código — com preview individual por bloco, navegação direta até a linha no código e suporte a múltiplas linguagens.

[📥 Instalar no VS Code](https://marketplace.visualstudio.com/items?itemName=thekallum.embed-ui-preview) • [🐛 Reportar Bug](https://github.com/thekallum/discord-ui-preview/issues) • [💡 Sugerir Melhoria](https://github.com/thekallum/discord-ui-preview/issues)

</div>

---

## 📑 Índice

- [📸 Sobre a Extensão](#-sobre-a-extensão)
  - [Principais Recursos](#principais-recursos)
- [🌐 Linguagens e Bibliotecas Suportadas](#-linguagens-e-bibliotecas-suportadas)
- [📥 Como Instalar](#-como-instalar)
- [✨ Como Usar](#-como-usar)
- [🎛️ Controles do Painel e do Editor](#️-controles-do-painel-e-do-editor)
- [🧩 Exemplos Suportados](#-exemplos-suportados)
  - [1. TypeScript / JavaScript (`discord.js`)](#1-typescript--javascript-discordjs)
  - [2. Python (`discord.py` / `py-cord` / `nextcord`)](#2-python-discordpy--py-cord--nextcord)
  - [3. Components V2 (`JSON` / `JSONC`)](#3-components-v2-json--jsonc)
- [🛡️ Validações Automáticas da API](#️-validações-automáticas-da-api)
- [❓ Perguntas Frequentes (FAQ)](#-perguntas-frequentes-faq)
- [⚖️ Licença](#licenca)

---

## 📸 Sobre a Extensão

O **Discord UI Live Preview** foi criado para acabar com o vai e volta entre o editor e um servidor de testes só para conferir cores, alinhamento de fields ou hierarquia de **Components V2**.

A extensão analisa diretamente o seu código de forma 100% estática (sem executar o seu bot) e renderiza um preview fiel ao cliente desktop atual do Discord ao lado do editor — seja inspecionando **um único embed via CodeLens** ou navegando por **dezenas de embeds organizados em cards separados**.

### Principais Recursos
- **⚡ Atualização Instantânea:** Edite textos, cores, emojis ou botões e veja o resultado em tempo real.
- **🎯 Preview Individual direto no Código (CodeLens):** Um botão **`Preview individual`** aparece automaticamente acima de cada Embed ou Component no editor para focar apenas naquele bloco.
- **📍 Cards Separados com Localização Clicável:** Ao abrir a lista completa do arquivo, cada embed ou componente aparece separado com índice, nome/variável, badge **`arquivo:linha`** clicável (leva o cursor direto para o código), botão **`Focar`** e **filtro rápido**.
- **🌐 Suporte Multi-linguagem:** Funciona em **TypeScript**, **JavaScript**, **TSX/JSX**, **JSON/JSONC**, **Python**, **Go**, **C#** e **Java**.
- **🧩 Embeds & Components V2:** Compatível com Embeds tradicionais, `Container`, `TextDisplay`, `Section`, `Thumbnail`, `Separator`, `File`, `ActionRow`, `Button`, conteúdo textual (`content`) e anexos.
- **🗂️ Múltiplos Arquivos:** Monitore vários arquivos do seu projeto ao mesmo tempo através de abas estilo canais ou visualize tudo junto no modo **`Todos`**.
- **🎨 Visual Fiel ao Discord Desktop:** Suporte a Markdown do Discord (`# títulos`, `**negrito**`, `*itálico*`, `` `código` ``, `-# subtexto`, listas, links e `@menções`), modo claro/escuro e destaque de menção.
- **🛡️ Alerta de Limites antes do Erro:** Receba avisos visuais imediatos quando algum campo ultrapassar os limites oficiais da API do Discord.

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

## 🎛️ Controles do Painel e do Editor

| Controle | Onde fica | Ação |
| :--- | :--- | :--- |
| **`Preview individual`** | Acima do código (CodeLens) | Abre o preview isolando apenas aquele Embed ou Component específico. |
| **Badge `arquivo:linha`** | Cabeçalho de cada card | Abre o arquivo e move o cursor diretamente para a linha onde o bloco foi definido. |
| **Botão `Focar` / `Ver todos`** | Card / Barra de foco | Alterna entre a visualização individual de um bloco e a lista completa do arquivo. |
| **Barra de filtro** | Topo da lista do arquivo | Filtra rapidamente os blocos por título, nome de variável ou tipo em arquivos grandes. |
| **☀️ / 🌙** | Barra superior | Alterna o preview entre o **modo escuro** e o **modo claro** do Discord. |
| **`@`** | Barra superior | Ativa ou desativa a simulação de **destaque de menção** (faixa lateral amarela). |
| **`+`** | Barra de abas | Abre um seletor rápido para adicionar múltiplos arquivos do workspace ao preview. |
| **Aba `Todos`** | Barra de abas | Exibe todos os arquivos monitorados em um único feed contínuo. |
| **Duplo clique na aba / `×`** | Barra de abas | Duplo clique abre o arquivo no editor; `×` remove o arquivo do preview. |

---

## 🧩 Exemplos Suportados

### 1. TypeScript / JavaScript (`discord.js`)

A extensão resolve automaticamente variáveis locais e enums (`ButtonStyle`, `ComponentType`, `Colors`):

```ts
const embedConfirmacao = new EmbedBuilder()
  .setTitle('✅ Pagamento Confirmado! (Pedido #2)')
  .setColor(0x57f287)
  .setDescription(
    '**Licença Bot Pro (Anual + VIP)** - Key(s):\n`ANUAL-XXXX-9999`\n\n' +
    '🚀 **Guia de Ativação**\n1. Sua Key foi ativada.\n2. Use `/config` para vincular seu servidor.'
  );

const botoes = new ActionRowBuilder().addComponents(
  new ButtonBuilder().setEmoji('💳').setLabel('Finalizar Compra').setStyle(ButtonStyle.Success),
  new ButtonBuilder().setEmoji('🔄').setLabel('Verificar').setStyle(ButtonStyle.Primary),
  new ButtonBuilder().setEmoji('🗑️').setLabel('Limpar').setStyle(ButtonStyle.Danger)
);

const mensagem = {
  content: '@Kallum Seu pagamento foi aprovado!',
  embeds: [embedConfirmacao],
  components: [botoes],
  files: ['comprovante-pedido-2.pdf'],
};
```

### 2. Python (`discord.py` / `py-cord` / `nextcord`)

Suporta múltiplos `discord.Embed(...)` no mesmo arquivo (mesmo reutilizando o nome da variável `embed` em funções diferentes), `add_field`, `discord.File` e Components V2:

```python
import discord

embed = discord.Embed(
    title="🎫 Central de Suporte",
    description="Descreva seu problema e nossa equipe responderá em breve.",
    color=discord.Color.purple(),
)
embed.add_field(name="Horário", value="09h às 18h (UTC-3)", inline=True)
embed.add_field(name="Status", value="🟢 Online", inline=True)
embed.set_footer(text="Atendimento Automático")

container = discord.ui.Container(
    discord.ui.TextDisplay("## Ações Rápidas\n-# Clique em um botão abaixo"),
    discord.ui.Separator(divider=True),
    discord.ui.ActionRow(
        discord.ui.Button(label="Abrir Ticket", style=discord.ButtonStyle.success, emoji="📩"),
        discord.ui.Button(label="Documentação", url="[https://discord.com](https://discord.com)"),
    ),
    accent_color=0x9B59B6,
)
```

### 3. Components V2 (`JSON` / `JSONC`)

```json
{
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

---

## 🛡️ Validações Automáticas da API

Enquanto você edita, a extensão alerta no topo do painel caso alguma regra oficial do Discord seja violada:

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

### 🔍 O painel abriu, mas diz que nenhum Embed ou Component foi detectado
Verifique os pontos abaixo:
1. O arquivo aberto deve estar em uma das linguagens suportadas (**TypeScript**, **JavaScript**, **JSON/JSONC**, **Python**, **Go**, **C#** ou **Java**) no canto inferior direito do VS Code.
2. Em arquivos `.json`, garanta que a sintaxe esteja válida.
3. Conteúdos montados dinamicamente em tempo de execução (ex.: vindos de banco de dados ou retornados por funções externas) não conseguem ser previstos estaticamente — expressões variáveis como `f"..."` ou `${variavel}` são exibidas como placeholders legíveis.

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