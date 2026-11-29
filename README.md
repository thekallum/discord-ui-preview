<div align="center">
  <img src="./media/icon.png" width="160" alt="Logo Discord UI Live Preview" />

# 🎨 Discord UI Live Preview

[![VS Code Marketplace](https://img.shields.io/badge/VS_Code_Marketplace-Instalar-007ACC?style=for-the-badge)](https://marketplace.visualstudio.com/items?itemName=thekallum.embed-ui-preview)
[![Versão](https://img.shields.io/github/package-json/v/thekallum/discord-ui-preview?label=Vers%C3%A3o&logo=github&style=for-the-badge&color=5865F2)](https://marketplace.visualstudio.com/items?itemName=thekallum.embed-ui-preview)
![Suporte](https://img.shields.io/badge/Suporte-TS%20%7C%20JS%20%7C%20JSON-3178C6?logo=typescript&logoColor=white&style=for-the-badge)
![License: MPL 2.0](https://img.shields.io/badge/License-MPL_2.0-8A2BE2?logo=mozilla&logoColor=white&style=for-the-badge)

**Visualize seus Embeds e Components V2 do Discord sem sair do VS Code.**
<br>
Veja em tempo real como suas mensagens, botões, containers e anexos vão aparecer no Discord enquanto você escreve o código — sem precisar reiniciar o bot a cada ajuste.

[📥 Instalar no VS Code](https://marketplace.visualstudio.com/items?itemName=thekallum.embed-ui-preview) • [🐛 Reportar Bug](https://github.com/thekallum/discord-ui-preview/issues) • [💡 Sugerir Melhoria](https://github.com/thekallum/discord-ui-preview/issues)

</div>

---

## 📑 Índice

- [📸 Sobre a Extensão](#-sobre-a-extensão)
  - [Principais Recursos](#principais-recursos)
- [📥 Como Instalar](#-como-instalar)
- [✨ Como Usar](#-como-usar)
- [🎛️ Controles do Painel](#️-controles-do-painel)
- [🧩 Exemplos Suportados](#-exemplos-suportados)
  - [Embeds, Botões e Anexos (Builders)](#1-embeds-botões-e-anexos-builders)
  - [Components V2 (Payload / JSON)](#2-components-v2-payload--json)
- [🛡️ Validações Automáticas da API](#️-validações-automáticas-da-api)
- [❓ Perguntas Frequentes (FAQ)](#-perguntas-frequentes-faq)
- [⚖️ Licença](#licenca)

---

## 📸 Sobre a Extensão

O **Discord UI Live Preview** foi criado para acabar com o vai e volta entre o editor e um servidor de testes só para conferir cores, alinhamento de fields ou hierarquia de **Components V2**.

A extensão lê diretamente o seu código em **TypeScript**, **JavaScript** ou **JSON** de forma 100% estática (sem executar seu código) e renderiza um preview fiel ao cliente desktop atual do Discord ao lado do seu editor.

### Principais Recursos
- **⚡ Atualização Instantânea:** Edite textos, cores, emojis ou botões e veja o resultado em tempo real.
- **🧩 Embeds & Components V2:** Compatível com `EmbedBuilder`, `ContainerBuilder`, `TextDisplayBuilder`, `Section`, `Thumbnail`, `SeparatorBuilder`, `FileBuilder`, `ActionRowBuilder`, `ButtonBuilder`, `AttachmentBuilder` e objetos literais/JSON.
- **📚 Múltiplos Embeds e Mensagens:** Visualize vários embeds empilhados na mesma mensagem, múltiplas mensagens no mesmo arquivo, texto principal (`content`) e arquivos anexados.
- **🗂️ Múltiplos Arquivos:** Monitore vários arquivos do seu projeto ao mesmo tempo através de abas estilo canais ou visualize tudo junto no modo **`Todos`**.
- **🎨 Visual Fiel ao Discord Desktop:** Suporte a Markdown do Discord (`# títulos`, `**negrito**`, `*itálico*`, `` `código` ``, `-# subtexto`, listas, links e `@menções`), modo claro/escuro e destaque de menção.
- **🛡️ Alerta de Limites antes do Erro:** Receba avisos visuais imediatos quando algum campo ultrapassar os limites oficiais da API do Discord.

<!-- Adicione seu print ou GIF em media/preview.png e descomente a linha abaixo -->
<!-- <div align="center"><img src="./media/preview.png" width="800" alt="Demonstração do Discord UI Live Preview"></div> -->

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

1. Abra qualquer arquivo **`.ts`**, **`.js`** ou **`.json`** contendo seus Embeds ou Components V2.
2. Clique no ícone de **Abrir Live Preview** no canto superior direito do editor.
   * Alternativa: pressione `Ctrl+Shift+P` (`Cmd+Shift+P` no macOS) e execute **`Discord UI: Abrir Live Preview`**.
3. Continue codando normalmente — o painel lateral acompanha suas alterações automaticamente.

> [!TIP]
> Trabalhando com vários painéis ao mesmo tempo? Clique no botão **`+`** na barra de abas do preview para selecionar outros arquivos `.ts`, `.js` ou `.json` do seu workspace e alterne entre eles sem sair do painel.

---

## 🎛️ Controles do Painel

| Controle | Ação |
| :--- | :--- |
| **☀️ / 🌙** | Alterna o preview entre o **modo escuro** e o **modo claro** do Discord. |
| **`@`** | Ativa ou desativa a simulação de **destaque de menção** (faixa lateral amarela na mensagem). |
| **`+`** | Abre um seletor rápido para adicionar múltiplos arquivos do workspace ao preview. |
| **Aba `Todos`** | Exibe as mensagens de todos os arquivos monitorados em um único feed contínuo. |
| **Duplo clique na aba** | Abre e foca diretamente o arquivo correspondente no editor do VS Code. |
| **`×` na aba** | Remove o arquivo da barra de monitoramento do preview. |

---

## 🧩 Exemplos Suportados

### 1. Embeds, Botões e Anexos (Builders)

A extensão resolve automaticamente variáveis locais e enums (`ButtonStyle`, `ComponentType`, `Colors`):

```ts
const embedConfirmacao = new EmbedBuilder()
  .setTitle('✅ Pagamento Confirmado! (Pedido #2)')
  .setColor(0x57f287)
  .setDescription(
    '**Licença Bot Pro (Anual + VIP)** - Key(s):\n`ANUAL-XXXX-9999`\n\n' +
    '🚀 **Guia de Ativação**\n1. Sua Key foi ativada.\n2. Use `/config` para vincular seu servidor.'
  );

const embedResumo = new EmbedBuilder()
  .setTitle('🛒 Seu Carrinho de Compras')
  .setColor(0x5865f2)
  .setDescription('Seu carrinho está vazio. Converse comigo para escolher seus produtos digitais!');

const botoes = new ActionRowBuilder().addComponents(
  new ButtonBuilder().setEmoji('💳').setLabel('Finalizar Compra').setStyle(ButtonStyle.Success),
  new ButtonBuilder().setEmoji('🔄').setLabel('Verificar').setStyle(ButtonStyle.Primary),
  new ButtonBuilder().setEmoji('🗑️').setLabel('Limpar').setStyle(ButtonStyle.Danger)
);

const mensagem = {
  content: '@Kallum Seu pagamento foi aprovado!',
  embeds: [embedConfirmacao, embedResumo],
  components: [botoes],
  files: ['comprovante-pedido-2.pdf'],
};
```

### 2. Components V2 (Payload / JSON)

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
**Não.** Todo o reconhecimento é feito por análise estática da árvore sintática (AST). Nenhum trecho do seu projeto é executado e nenhuma credencial ou token de bot é acessado.

### 🔍 O painel abriu, mas diz que nenhum Embed ou Component foi detectado
Verifique os pontos abaixo:
1. O arquivo aberto deve estar com o modo de linguagem **TypeScript**, **JavaScript** ou **JSON** no canto inferior direito do VS Code.
2. Em arquivos `.json`, garanta que a sintaxe esteja válida (sem vírgulas extras no final).
3. Conteúdos montados dinamicamente em tempo de execução (ex.: vindos de banco de dados ou retornados por funções de outros arquivos) não conseguem ser previstos estaticamente.

### ⚠️ Por que apareceu um aviso sobre `IS_COMPONENTS_V2` e embeds legados?
Na API do Discord, mensagens enviadas com a flag `IS_COMPONENTS_V2` (`Container`, `TextDisplay`, `Section`, `Separator`, `File`) não aceitam `embeds` tradicionais na mesma resposta. O aviso ajuda a evitar erros `400 Bad Request` quando o bot estiver rodando.

### 🐛 Encontrei um bug ou quero sugerir um recurso
Abra uma issue na [**página de Issues do GitHub**](https://github.com/thekallum/discord-ui-preview/issues) enviando o trecho de código (`.ts`, `.js` ou `.json`) que gerou o comportamento inesperado.

---

## <a id="licenca"></a>⚖️ Licença

Este projeto é distribuído sob a **Mozilla Public License 2.0 (MPL-2.0)**.

- ✅ **Uso livre:** Pode ser usado livremente em projetos pessoais ou comerciais.
- ⚠️ **Modificações em arquivos originais:** Caso altere arquivos do código-fonte e distribua uma versão modificada, essas alterações devem permanecer abertas sob a MPL-2.0, mantendo os créditos ao autor ([**Kallum**](https://github.com/thekallum)).

Consulte o texto integral em [mozilla.org/MPL/2.0](https://www.mozilla.org/en-US/MPL/2.0/) ou no arquivo [LICENSE](./LICENSE).

---

<div align="center">

Feito com 💜 por [**Kallum**](https://github.com/thekallum)

</div>
