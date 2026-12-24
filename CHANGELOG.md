# Changelog

Todas as mudanças notáveis neste projeto serão documentadas neste arquivo.

O formato é baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/),
e este projeto adere ao [Semantic Versioning](https://semver.org/lang/pt-BR/).

## [Unreleased]

## [1.2.0] - 2026-12-24

### Adicionado
- **Novos Components V2 e de Modal da Discord API:**
  - **`Collapsible` (`type: 24`) e `CollapsibleItem`:** renderização interativa de blocos expansíveis/recolhíveis (com suporte a `label`, `description`, `expanded` e componentes internos).
  - **`OverflowMenu` (`type: 25`) e `MenuActionItem` (`type: 26`):** botão de ações extras (`⋯`) para `ActionRow` e `Section`, com popover clicável, grupos rotulados e itens nos estilos `Default` (`1`), `Danger` (`2`) e `Link` (`3`).
  - **`ColorPicker` (`type: 28`) e `Label` (`type: 18`):** seletor de cor interativo dentro de Modals com visualização do swatch, atualização do código hexadecimal em tempo real e suporte a `default` e `required`.
  - **Tamanhos em `Thumbnail` (`type: 11`):** suporte a `ThumbnailSize` (`LargeResponsive = 0`, `Large = 1`, `MediumResponsive = 2`, `Medium = 3`, `Small = 4`) via `ThumbnailBuilder#setSize()` e payloads JSON/YAML/Python, além de revelação de `spoiler` ao clicar.
  - **Botões `Premium` (`ButtonStyle.Premium = 6`):** reconhecimento de `sku_id` (`setSKUId` / `Button.premium` / `CreateButton::new_premium` / `discord.ui.Button(sku_id=...)`) com renderização dedicada na Webview.
- **Suporte a callback builders em TypeScript/JavaScript:** avaliação estática de funções de callback em builders do `@discordjs/builders` (como `.addCollapsibleComponents((col) => ...)`, `.setThumbnailAccessory((thumb) => ...)` e `.addLabelComponents((label) => ...)`).
- **Novas validações oficiais da API do Discord:**
  - Botões `Link`: limite de **512 caracteres** na `url` e bloqueio de `custom_id`.
  - Botões `Premium`: obrigatoriedade de `sku_id` e bloqueio de `custom_id`, `label`, `url` e `emoji`.
  - Select Menus: validação de `min_values` (0–25), `max_values` (1–25), consistência `min_values <= max_values` e `max_values` menor ou igual à quantidade de opções em `StringSelect`.
  - Limites de `ThumbnailSize` (0–4), `Label` (45/100 caracteres), `Collapsible` (1–10 itens e título até 80 caracteres), `OverflowMenu` (grupos até 80 caracteres e 1–8 `MenuActionItem`s), `MenuActionItem` (80/100/512 caracteres) e `ColorPicker` (`custom_id` até 100 caracteres).
- **Simulador de Variáveis expandido:** extração e substituição de placeholders dentro de `Collapsible`, `OverflowMenu`, `MenuActionItem`, `Label`, `ColorPicker` (`default`) e `Button` (`sku_id`).

### Alterado
- **Exportação "Copiar JSON":** inclusão automática da flag `32768` (`IS_COMPONENTS_V2`) também para os novos tipos `24`, `25` e `26`.
- **Badges do README:** personalização visual das badges e dos botões de seleção de idioma (`EN` e `PT-BR`).
- **Testes automatizados (`test/parsers.test.js`):** novos cenários cobrindo `Collapsible`, `OverflowMenu`, `ColorPicker`, `ThumbnailSize`, botões `Premium`, callback builders e todas as novas validações da API.

## [1.1.1] - 2026-12-14

### Alterado
- **Documentação bilíngue (`README.md` e `README.pt-br.md`):** tradução do `README.md` principal para inglês (padrão no GitHub e VS Code Marketplace), criação do `README.pt-br.md` em português com botões seletores de idioma no topo e exclusão do arquivo secundário no `.vscodeignore`.

## [1.1.0] - 2026-12-14

### Adicionado
- **Suporte a 6 novas linguagens (12 no total):** adição de reconhecimento estático para **YAML** (`.yml`, `.yaml`), **Rust** (`serenity`/`poise`), **Lua** (FiveM, Roblox e Discordia), **PHP** (DiscordPHP e arrays associativos), **Kotlin** (híbrido com `JDA` builders e `Kord` DSL) e **C++** (`D++` / `DPP`).
- **Preview de Modals e `TextInput` (`type: 4`):** renderização completa de diálogos modais com campos de texto curto (`Short`) e parágrafo (`Paragraph`), indicador de obrigatoriedade, placeholder, valor inicial e suporte em TypeScript/JavaScript (`ModalBuilder` / `TextInputBuilder`), Python (`discord.ui.Modal` / `discord.ui.TextInput`), Java, C#, Rust, C++, Kotlin, JSON e YAML.
- **Botão "Copiar JSON":** exportação direta do payload JSON pronto para webhooks/Discohook em cada card e na barra de foco individual, já com as variáveis simuladas aplicadas e flag `32768` automática para Components V2.
- **Configurações nativas do VS Code (`settings.json`):**
  - `discordPreview.botName`: personaliza o nome do bot exibido no preview.
  - `discordPreview.botAvatarUrl`: permite definir um avatar customizado (URL HTTPS) para o bot.
  - `discordPreview.enableCodeLens`: habilita ou oculta o botão de preview inline via CodeLens.
  - `discordPreview.defaultTheme`: define o tema inicial (`auto` seguindo o tema do VS Code, `dark` ou `light`).
- **Internacionalização (PT-BR e EN):** manifesto localizado via `package.nls.json` e `package.nls.pt-br.json`, além de tradução automática da interface do painel e do CodeLens conforme o idioma do VS Code (`vscode.env.language`).
- **Expansão nos parsers de TypeScript/JavaScript e Python:** suporte nativo a builders de Select Menus (`StringSelectMenuBuilder`, `UserSelectMenuBuilder`, `RoleSelectMenuBuilder`, `MentionableSelectMenuBuilder`, `ChannelSelectMenuBuilder`), `MediaGalleryBuilder`, `SectionBuilder`, `ThumbnailBuilder` e seus equivalentes em `discord.py`.
- **Validações da API para Modals e `TextInput`:** verificação automática de limite de 45 caracteres no título do Modal e no label do `TextInput`, 100 caracteres no placeholder, 4.000 caracteres no valor inicial e máximo de 5 linhas/campos por Modal.
- **Simulador de Variáveis em Modals:** detecção e substituição de placeholders em títulos de Modals e campos de `TextInput`.

### Alterado
- **Arquitetura unificada de parsers:** consolidação dos parsers individuais de JSON, Go, C# e Java em 3 motores genéricos (`dataEngine`, `builderEngine` e `structEngine`), uma camada semântica única (`discordMapper.ts`) e perfis declarativos por linguagem (`profiles/builders.ts` e `profiles/structs.ts`), mantendo parsers dedicados para TypeScript/JavaScript (AST) e Python.
- **Barra de metadados em bloco único:** exibição do cabeçalho do card mesmo em arquivos com um único bloco para manter o botão **Copiar JSON** e o atalho `arquivo:linha` sempre acessíveis.
- **Suíte de testes automatizados (`test/parsers.test.js`):** ampliação dos testes para cobrir os 3 motores genéricos, todas as 12 linguagens, Modals, Select Menus e validações da API.

### Corrigido
- **Reset de CSS na Webview:** correção do seletor `* { box-sizing: border-box; }` no estilo base do painel.

## [1.0.0] - 2026-12-07

### Adicionado
- **Select Menus interativos:** suporte completo aos tipos `3` (`StringSelect`), `5` (`UserSelect`), `6` (`RoleSelect`), `7` (`MentionableSelect`) e `8` (`ChannelSelect`), com dropdown clicável, exibição de placeholder, descrições e seleção de opções direto no preview.
- **MediaGallery (Components V2):** suporte ao componente tipo `12` com grade responsiva (1 a 3 colunas), legendas e revelação de mídias marcadas como `spoiler` ao clicar.
- **Markdown completo do Discord na Webview:**
  - Blocos de código multilinha (```` ```lang ... ``` ````) com rótulo de linguagem.
  - Citações de linha única (`>`) e multilinha (`>>>`).
  - Spoilers clicáveis (`||texto||`), sublinhado (`__texto__`) e tachado (`~~texto~~`).
  - Timestamps dinâmicos (`<t:unix:estilo>`) formatados em tempo real para todos os estilos (`t`, `T`, `d`, `D`, `f`, `F` e relativo `R`).
  - Emojis customizados estáticos e animados (`<:nome:id>` e `<a:nome:id>`) carregados pela CDN do Discord.
  - Menções nativas de usuário (`<@id>`), canal (`<#id>`) e cargo (`<@&id>`).
- **Simulador de Variáveis expandido:** extração e substituição automática de placeholders dentro de `placeholder`, `options` (Select Menus) e `items` (`MediaGallery`).
- **Novas validações da API do Discord:** verificação de limite de 150 caracteres para `placeholder` em Select Menus, máximo de 25 opções em `StringSelect` e máximo de 10 itens em `MediaGallery`.
- **Testes automatizados (`npm test`):** suíte de testes de parsers e validações usando o runner nativo `node:test`, sem dependências externas.
- **CI/CD de Release:** workflow automatizado em `.github/workflows/release.yaml` para executar testes, atualizar versão/tag, empacotar `.vsix`, publicar no VS Code Marketplace e criar o GitHub Release.
- **Documentação da comunidade:** adição de `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md` e `CONTRIBUTORS.md`.

### Alterado
- **Estabilização 1.0.0:** adoção oficial do Semantic Versioning (`MAJOR.MINOR.PATCH`) para futuras atualizações.
- **Pipeline de build e verificação:** padronização do script `npm test` com `tsc --noEmit` + `esbuild` + `node:test` rodando em Node.js 22 antes de cada publicação.

## [0.9.0] - 2026-12-07

### Adicionado
- **Preenchimento de variáveis com IA (`vscode.lm`):** novo botão **Preencher com IA** no Simulador de Variáveis utilizando a API nativa de modelos de chat do VS Code (como GitHub Copilot), sem dependências externas e sem necessidade de configurar chaves de API. Gera valores fictícios realistas no mesmo idioma e contexto dos blocos visíveis, respeitando o escopo atual (arquivo inteiro ou apenas o embed focado).
- **Feedback visual e cancelamento na geração por IA:** animação de carregamento no botão do simulador, notificação de progresso cancelável no VS Code e exibição do modelo utilizado na barra de status.

### Alterado
- **Ações do Simulador de Variáveis:** diferenciação visual entre **Preencher com IA** (ícone de brilhos, sob demanda via `vscode.lm`) e **Preencher exemplos** (ícone de raio, preenchimento local instantâneo e 100% offline).

## [0.8.0] - 2026-12-06

### Adicionado
- **Escopo inteligente no Simulador de Variáveis:** o painel agora distingue automaticamente o modo de visualização — na lista completa exibe todas as variáveis detectadas (e o campo para variáveis personalizadas), enquanto no modo individual/focado exibe apenas as variáveis utilizadas por aquele bloco específico, aplicando **Preencher exemplos** e **Limpar** somente a elas.

### Corrigido
- **Concatenação implícita de strings entre parênteses:** expressões multilinha como `("linha 1\n" "linha 2")` (comuns em Python) agora têm os parênteses externos removidos, strings adjacentes unidas e sequências de escape (`\n`, `\t`, aspas) interpretadas corretamente como texto limpo em vez de exibirem o fallback `{...}` literal.

## [0.7.0] - 2026-12-06

### Adicionado
- **Layout flexível e redimensionável no Simulador de Variáveis:** alternância entre encaixe no **Topo** (horizontal), **Esquerda** ou **Direita** (vertical em coluna única com os campos empilhados), divisória arrastável para ajustar altura/largura (duplo clique restaura o tamanho padrão) e persistência automática de tema, posição e dimensões via `vscode.setState`.
- **Padronização de iconografia SVG:** inclusão de ícones SVG minimalistas em todos os botões da interface (ações do simulador, posição de encaixe, barra de abas, navegação de linha, foco e remoção de itens).
- **Modo compacto responsivo nas laterais:** ocultação automática dos rótulos de texto nos botões de encaixe e de ação do simulador quando acoplado à esquerda ou à direita, mantendo tooltips explicativos.

### Alterado
- **Controles do canto superior direito:** botões de Simulador de Variáveis (com indicador discreto de variáveis detectadas), Destaque de Menção e Modo Claro/Escuro simplificados para exibição apenas com ícone SVG, sem texto.
- **CodeLens e barra de foco individual:** o atalho acima de cada bloco no editor exibe apenas o ícone `$(open-preview)` (com o nome do embed no tooltip), e o selo textual `INDIVIDUAL` no painel foi substituído pelo ícone SVG correspondente.

## [0.6.0] - 2026-12-06

### Adicionado
- **Simulador de Variáveis e Placeholders:** painel integrado que detecta automaticamente expressões dinâmicas (`${expr}`, `f"..."`, `$"..."` e variáveis soltas), permite preencher valores simulados em tempo real, inclui preenchimento automático de exemplos realistas, suporte a cores dinâmicas, variáveis personalizadas e recálculo imediato dos limites da API do Discord.
- **Pills `{variavel}` clicáveis no preview:** clicar em qualquer placeholder exibido no embed ou componente abre o simulador já focado no campo correspondente.
- **Resolução de constantes locais nos parsers:** variáveis locais de `string`, `number` e `boolean` agora são resolvidas estaticamente em TypeScript, JavaScript, Python, Go, C# e Java (inclusive dentro de template strings e f-strings).
- **Persistência e presets compartilháveis (`.discord-preview.json`):** valores simulados são salvos automaticamente no `workspaceState` e podem ser exportados ou carregados via arquivo `.discord-preview.json` na raiz do workspace.

## [0.5.0] - 2026-11-29

### Adicionado
- **Preview individual via CodeLens:** botão clicável exibido acima de cada Embed ou Component no editor para abrir o painel focado apenas naquele bloco, com alternância rápida para a visão completa do arquivo (`Ver todos`).
- **Cards separados com navegação direta ao código:** na visualização completa do arquivo, cada bloco é exibido em um card próprio com índice, título/variável, badge `arquivo:linha` clicável (move o cursor direto para a linha no editor) e botão `Focar`.
- **Barra de filtro rápido:** busca instantânea por título, variável, conteúdo ou número da linha em arquivos com múltiplos blocos.

### Corrigido
- **Isolamento de variáveis reutilizadas:** resolução por escopo/posição nos parsers de Python, TypeScript/JavaScript e Go, evitando que múltiplos `embed = discord.Embed(...)` com o mesmo nome de variável em funções diferentes se misturem no mesmo card.
- **Expressões dinâmicas em campos:** argumentos dinâmicos em métodos como `add_field` passam a exibir `{expressao}` legível em vez de ficarem em branco.

## [0.4.0] - 2026-11-29

### Adicionado
- **Suporte multi-linguagem:** novos parsers estáticos para **Python** (`discord.py`, `py-cord`, `nextcord`), **Go** (`discordgo`), **C#** (`Discord.Net`) e **Java** (`JDA`), além de suporte a **JSONC**, **TSX** e **JSX**.

## [0.3.0] - 2026-11-29

### Alterado
- **Documentação (`README.md`):** reformulação da apresentação, organização dos índices, instruções de instalação e atualização dos badges.

### Corrigido
- **Pipeline de CI/CD:** ajustes no workflow de empacotamento e publicação da extensão.

## [0.2.0] - 2026-11-29

### Adicionado
- **Publicação no VS Code Marketplace:** disponibilização oficial da extensão sob o identificador `thekallum.embed-ui-preview`.
- **Licenciamento e automação:** adoção da licença **MPL-2.0** e configuração inicial do workflow de CI/CD para releases automáticas.

## [0.1.0] - 2026-11-29

### Adicionado
- **Parser estático via AST (TypeScript Compiler API):** extração em tempo real de Embeds, Components V2, conteúdo de mensagem e anexos a partir de arquivos `.ts`, `.js` e `.json` sem execução de código (`eval`).
- **Suporte a builders e payloads crus:** reconhecimento de `EmbedBuilder`, `ContainerBuilder`, `TextDisplayBuilder`, `Section`, `Thumbnail`, `SeparatorBuilder`, `FileBuilder`, `ActionRowBuilder`, `ButtonBuilder`, `AttachmentBuilder` e objetos literais com resolução de variáveis locais e enums (`ComponentType`, `ButtonStyle`, `Colors`).
- **Múltiplos embeds e mensagens:** renderização de múltiplos embeds empilhados na mesma mensagem, múltiplas mensagens no mesmo arquivo e preview de arquivos anexados.
- **Preview fiel ao Discord Desktop:** interface baseada no Visual Refresh do Discord com suporte a Markdown inline, menções, blocos de código, links e listas.
- **Suporte a múltiplos arquivos:** barra de abas para alternar entre arquivos monitorados, seletor rápido (`+`) para adicionar arquivos do workspace e modo `Todos` para visualizar vários arquivos em um único feed.
- **Controles rápidos na barra superior:** alternância entre modo claro/escuro (ícone Sol/Lua) e simulação de destaque de menção (`@`).
- **Validação em tempo real da API do Discord:** alertas automáticos para limites de caracteres em embeds (título, descrição, fields e soma total de 6000), limite de 10 embeds por mensagem, limite de 5 botões por `ActionRow` e conflito entre `IS_COMPONENTS_V2` e embeds legados.

[Unreleased]: https://github.com/thekallum/discord-ui-preview/compare/v1.2.0...main
[1.2.0]: https://github.com/thekallum/discord-ui-preview/compare/v1.1.1...v1.2.0
[1.1.1]: https://github.com/thekallum/discord-ui-preview/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/thekallum/discord-ui-preview/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/thekallum/discord-ui-preview/compare/v0.9.0...v1.0.0
[0.9.0]: https://github.com/thekallum/discord-ui-preview/compare/v0.8.0...v0.9.0
[0.8.0]: https://github.com/thekallum/discord-ui-preview/compare/v0.7.0...v0.8.0
[0.7.0]: https://github.com/thekallum/discord-ui-preview/compare/v0.6.0...v0.7.0
[0.6.0]: https://github.com/thekallum/discord-ui-preview/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/thekallum/discord-ui-preview/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/thekallum/discord-ui-preview/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/thekallum/discord-ui-preview/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/thekallum/discord-ui-preview/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/thekallum/discord-ui-preview/releases/tag/v0.1.0