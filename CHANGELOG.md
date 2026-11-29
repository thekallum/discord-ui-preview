# Changelog

Todas as mudanças notáveis neste projeto serão documentadas neste arquivo.

O formato é baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/),
e este projeto adere ao [Semantic Versioning](https://semver.org/lang/pt-BR/).

## [Unreleased]

## [0.1.0] - 2026-11-29

### Adicionado
- **Parser estático via AST (TypeScript Compiler API):** extração em tempo real de Embeds, Components V2, conteúdo de mensagem e anexos a partir de arquivos `.ts`, `.js` e `.json` sem execução de código (`eval`).
- **Suporte a builders e payloads crus:** reconhecimento de `EmbedBuilder`, `ContainerBuilder`, `TextDisplayBuilder`, `Section`, `Thumbnail`, `SeparatorBuilder`, `FileBuilder`, `ActionRowBuilder`, `ButtonBuilder`, `AttachmentBuilder` e objetos literais com resolução de variáveis locais e enums (`ComponentType`, `ButtonStyle`, `Colors`).
- **Múltiplos embeds e mensagens:** renderização de múltiplos embeds empilhados na mesma mensagem, múltiplas mensagens no mesmo arquivo e preview de arquivos anexados.
- **Preview fiel ao Discord Desktop:** interface baseada no Visual Refresh do Discord com suporte a Markdown inline, menções, blocos de código, links e listas.
- **Suporte a múltiplos arquivos:** barra de abas para alternar entre arquivos monitorados, seletor rápido (`+`) para adicionar arquivos do workspace e modo `Todos` para visualizar vários arquivos em um único feed.
- **Controles rápidos na barra superior:** alternância entre modo claro/escuro (ícone Sol/Lua) e simulação de destaque de menção (`@`).
- **Validação em tempo real da API do Discord:** alertas automáticos para limites de caracteres em embeds (título, descrição, fields e soma total de 6000), limite de 10 embeds por mensagem, limite de 5 botões por `ActionRow` e conflito entre `IS_COMPONENTS_V2` e embeds legados.

[Unreleased]: https://github.com/thekallum/discord-ui-preview/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/thekallum/discord-ui-preview/releases/tag/v0.1.0