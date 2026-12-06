# Changelog

Todas as mudanças notáveis neste projeto serão documentadas neste arquivo.

O formato é baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/),
e este projeto adere ao [Semantic Versioning](https://semver.org/lang/pt-BR/).

## [Unreleased]

## [0.6.0] - 2026-12-06

### Adicionado

- **Simulador de Variáveis e Placeholders (`{x}`):** nova gaveta integrada ao painel de preview que detecta automaticamente variáveis dinâmicas (`{variavel}`, `${expr}`, `f"..."`, argumentos variáveis e cores dinâmicas) e permite preenchê-las em tempo real para simular a mensagem exata do bot.
- **Pills clicáveis dentro do preview:** qualquer placeholder não preenchido aparece destacado como badge clicável diretamente no embed/componente — ao clicar, o simulador abre já focado naquela variável.
- **Preenchimento automático inteligente:** botão **Preencher exemplos** que sugere valores realistas de acordo com o nome da variável (menções, IDs, datas, URLs, notas, cores hex, status, etc.).
- **Presets compartilháveis (`.discord-preview.json`):** persistência automática das variáveis no `workspaceState` do VS Code e botões para salvar ou carregar presets em `.discord-preview.json` na raiz do projeto, além de suporte a variáveis personalizadas.
- **Resolução de constantes locais nos parsers:** constantes primitivas (`string`, `number` e `boolean`) declaradas no mesmo arquivo agora são resolvidas automaticamente em TypeScript, JavaScript, Python, Go, C# e Java antes da renderização.

### Alterado

- **Recálculo dinâmico de limites da API:** o validador de limites do Discord (título, descrição, fields, total de 6.000 caracteres e labels) passa a reavaliar os tamanhos usando os valores simulados em tempo real.
- **Ativação automática por linguagem (`activationEvents`):** o CodeLens `Preview individual` agora aparece assim que qualquer arquivo suportado é aberto no editor, sem precisar abrir o painel antes.

## [0.5.0] - 2026-11-29

### Adicionado

- **CodeLens para preview individual no editor:** botão `Preview individual` exibido diretamente acima de cada Embed, Component V2 ou mensagem no código-fonte, permitindo abrir o painel focado somente naquele item (`discordPreview.openItem`).
- **Listagem separada com localização clicável:** na visualização completa do arquivo, cada embed ou componente agora é renderizado em um card próprio com numeração, nome/variável, badge clicável de arquivo e linha (ex.: `app.py:142`) que leva o cursor diretamente ao trecho correspondente no editor, e botão **Focar**.
- **Barra de foco individual e filtro rápido:** novo banner no modo individual (com atalhos para ir à linha no código ou voltar à lista completa) e barra de pesquisa na lista para filtrar itens por título, variável ou número de linha.

### Alterado

- **Rastreamento de posição em todos os parsers:** os parsers de TypeScript/JavaScript, JSON/JSONC, Python, Go, C# e Java passaram a registrar linha inicial, linha final e rótulo de cada bloco, filtrando também os alertas de validação da API do Discord para o item focado.

### Corrigido

- **Separação de variáveis com o mesmo nome:** correção na resolução de escopo por posição (especialmente em arquivos Python com múltiplos `embed = discord.Embed(...)`, além de TypeScript/JavaScript e Go), evitando que mutações como `add_field` e `set_footer` de funções diferentes fossem mescladas no mesmo card.
- **Placeholders para expressões dinâmicas em Python:** valores não literais em `Embed`, `add_field`, `set_footer`, `set_author`, `TextDisplay` e `Button` agora exibem `{expressao}` em vez de deixarem campos em branco no preview.

## [0.4.0] - 2026-11-29

### Adicionado

- **Suporte a Python (`.py`):** análise estática para `discord.py`, `py-cord` e `nextcord`, reconhecendo `Embed`, mutações (`add_field`, `set_footer`, `set_author`, `set_image`, `set_thumbnail`), Components V2 (`ui.Container`, `ui.TextDisplay`, `ui.Separator`, `ui.Section`, `ui.Thumbnail`, `ui.File`, `ui.ActionRow`, `ui.Button`), decoradores `@ui.button`, anexos `discord.File`, dicionários literais e chamadas `.send()` / `.send_message()`.
- **Suporte a Go (`.go`):** reconhecimento de structs do `discordgo` (`MessageEmbed`, `MessageSend`, `ActionsRow`, `Button`, `ComponentEmoji`, `MessageEmbedField`, `MessageEmbedAuthor`, `MessageEmbedFooter`, `MessageEmbedImage` e `MessageEmbedThumbnail`).
- **Suporte a C# (`.cs`):** leitura de builders fluentes do `Discord.Net` (`EmbedBuilder.With*`, `ButtonBuilder.With*` e `ComponentBuilder.WithButton`).
- **Suporte a Java (`.java`):** leitura de builders e botões do `JDA` (`EmbedBuilder.set*`, `addField` e fábricas `Button.primary/secondary/success/danger/link`).
- **Suporte a JSONC, TSX e JSX:** compatibilidade com JSON comentado (`.jsonc`) e arquivos React (`.tsx` e `.jsx`).
- **Arquitetura modular de parsers:** separação da lógica em `src/parsers/` (`shared.ts`, `pythonParser.ts`, `goParser.ts` e `csharpJavaParser.ts`), mantendo o bundle leve e sem dependências nativas.

### Alterado

- **Seletor multi-arquivo e menu do editor:** botão de preview no topo do editor e seletor rápido (`+`) atualizados para listar e monitorar arquivos `.ts`, `.tsx`, `.js`, `.jsx`, `.json`, `.jsonc`, `.py`, `.go`, `.cs` e `.java`.

## [0.3.0] - 2026-11-29

### Alterado

- **Reformulação do `README.md` focada no usuário final:** documentação reorganizada com foco na instalação pelo VS Code Marketplace (`thekallum.embed-ui-preview`), guia rápido de uso, tabela de controles do painel, exemplos prontos de Embeds e Components V2 e resumo dos limites validados da API do Discord.

### Corrigido

- **Badges do `README.md`:** substituição dos endpoints descontinuados (`RETIRED BADGE`) do Shields.io por badges funcionais de instalação no Marketplace e versão sincronizada com o `package.json`.
- **Workflow de publicação no GitHub Actions:** ajuste no `.github/workflows/publish.yml` para empacotamento único em `.vsix` e publicação automatizada no VS Code Marketplace via `VSCE_PAT`.

## [0.2.0] - 2026-11-29

### Adicionado

- **Publicação no VS Code Marketplace:** configuração de metadados oficiais (`thekallum.embed-ui-preview`), ícone da extensão, `README.md` inicial e empacotamento otimizado com `esbuild` e `.vscodeignore`.
- **Pipeline de Release (CI/CD):** criação do workflow em `.github/workflows/publish.yml` para build, empacotamento `.vsix` e publicação automática a partir de tags `v*`.

### Alterado

- **Licença do projeto:** adoção da **Mozilla Public License 2.0 (MPL-2.0)** no arquivo `LICENSE` e no manifesto `package.json`.

## [0.1.0] - 2026-11-29

### Adicionado

- **Parser estático via AST (TypeScript Compiler API):** extração em tempo real de Embeds, Components V2, conteúdo de mensagem e anexos a partir de arquivos `.ts`, `.js` e `.json` sem execução de código (`eval`).
- **Suporte a builders e payloads crus:** reconhecimento de `EmbedBuilder`, `ContainerBuilder`, `TextDisplayBuilder`, `Section`, `Thumbnail`, `SeparatorBuilder`, `FileBuilder`, `ActionRowBuilder`, `ButtonBuilder`, `AttachmentBuilder` e objetos literais com resolução de variáveis locais e enums (`ComponentType`, `ButtonStyle`, `Colors`).
- **Múltiplos embeds e mensagens:** renderização de múltiplos embeds empilhados na mesma mensagem, múltiplas mensagens no mesmo arquivo e preview de arquivos anexados.
- **Preview fiel ao Discord Desktop:** interface baseada no Visual Refresh do Discord com suporte a Markdown inline, menções, blocos de código, links e listas.
- **Suporte a múltiplos arquivos:** barra de abas para alternar entre arquivos monitorados, seletor rápido (`+`) para adicionar arquivos do workspace e modo `Todos` para visualizar vários arquivos em um único feed.
- **Controles rápidos na barra superior:** alternância entre modo claro/escuro (ícone Sol/Lua) e simulação de destaque de menção (`@`).
- **Validação em tempo real da API do Discord:** alertas automáticos para limites de caracteres em embeds (título, descrição, fields e soma total de 6000), limite de 10 embeds por mensagem, limite de 5 botões por `ActionRow` e conflito entre `IS_COMPONENTS_V2` e embeds legados.

[Unreleased]: https://github.com/thekallum/discord-ui-preview/compare/v0.6.0...HEAD
[0.6.0]: https://github.com/thekallum/discord-ui-preview/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/thekallum/discord-ui-preview/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/thekallum/discord-ui-preview/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/thekallum/discord-ui-preview/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/thekallum/discord-ui-preview/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/thekallum/discord-ui-preview/releases/tag/v0.1.0