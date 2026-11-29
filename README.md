# Live UI Preview for Discord

Extensão para Visual Studio Code que renderiza em tempo real **Embeds**, **Components V2** e anexos a partir de arquivos `.ts`, `.js` e `.json`, usando análise estática (AST) sem executar seu código.

## Recursos

- **Preview em tempo real:** renderização fiel ao cliente desktop para Embeds, `Container`, `TextDisplay`, `Section`, `Separator`, `ActionRow`, `Button` e anexos.
- **Suporte a múltiplos embeds e arquivos:** barra de abas para alternar entre arquivos do workspace ou visualizar tudo em um único feed.
- **Validação automática:** alertas para limites de caracteres da API, máximo de 10 embeds por mensagem, limite de 5 botões por `ActionRow` e conflito entre Components V2 e embeds legados.
- **Tema claro/escuro e destaque de menção:** controles rápidos direto na barra superior do painel.

## Como usar

1. Abra um arquivo `.ts`, `.js` ou `.json` contendo objetos ou builders de UI.
2. Clique no ícone **Abrir Live Preview** no canto superior direito do editor (ou execute `Discord UI: Abrir Live Preview` via `Ctrl+Shift+P`).
3. Edite o código normalmente para ver o painel atualizar instantaneamente.

## Licença

Distribuído sob a licença **MPL-2.0**. Consulte o arquivo `LICENSE` para mais detalhes.
