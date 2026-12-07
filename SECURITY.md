<div align="center">

# 🔒 Política de Segurança

</div>

## 📑 Índice

- [📦 Versões Suportadas](#-versões-suportadas)
- [🔐 Arquitetura de Segurança e Privacidade](#arquitetura)
- [🚨 Como Reportar uma Vulnerabilidade](#-como-reportar-uma-vulnerabilidade)
- [🎯 Escopo de Segurança](#-escopo-de-segurança)
- [⏳ Processo de Resposta e Divulgação](#-processo-de-resposta-e-divulgação)

---

## 📦 Versões Suportadas

Apenas a versão mais recente publicada no **VS Code Marketplace** recebe correções de segurança e atualizações:

| Versão | Status | Suporte de Segurança |
| :--- | :--- | :---: |
| **`Latest`** | Versão atual no Marketplace | ✅ |
| **Versões anteriores** | Descontinuadas | ❌ |

> [!NOTE]
> Como o Visual Studio Code atualiza extensões automaticamente, verifique se você está na versão mais recente antes de reportar uma vulnerabilidade para confirmar que o comportamento ainda ocorre.

---

## <a id="arquitetura"></a>🔐 Arquitetura de Segurança e Privacidade

O **Discord UI Live Preview** foi projetado para oferecer preview fiel com superfície mínima de ataque:

| Camada | Como a Extensão Protege Seu Ambiente |
| :--- | :--- |
| **Análise 100% Estática** | O código-fonte é lido apenas via AST (TypeScript Compiler API) e parsers estáticos. Nunca há execução de código do usuário (`eval`, `Function` ou execução do bot). |
| **Isolamento da Webview** | O painel aplica uma *Content Security Policy* restritiva (`default-src 'none'`, scripts permitidos apenas com `nonce` criptográfico por sessão) e sanitização via `escapeHtml`. |
| **IA Sob Demanda (`vscode.lm`)** | O botão **Preencher com IA** nunca roda em segundo plano. Só é acionado quando clicado pelo usuário e envia ao modelo autorizado no VS Code apenas o resumo estrutural dos blocos visíveis e os nomes das variáveis — nunca envia `.env`, tokens ou o projeto inteiro. |
| **Armazenamento Local** | Valores simulados ficam salvos localmente no `workspaceState` do VS Code ou, quando exportados pelo usuário, em `.discord-preview.json`. |

> [!CAUTION]
> Nunca salve tokens de bot, chaves de API, senhas ou dados pessoais reais de usuários em `.discord-preview.json`. Utilize apenas valores fictícios ou adicione `.discord-preview.json` ao seu `.gitignore`.

---

## 🚨 Como Reportar uma Vulnerabilidade

> [!IMPORTANT]
> **Não abra uma issue pública** no GitHub para reportar falhas de segurança. A divulgação privada protege todos os usuários enquanto a correção é desenvolvida e publicada.

Siga os passos abaixo para enviar um reporte confidencial:

1. Acesse o canal privado de segurança do repositório:
   [**Abrir Private Vulnerability Report**](https://github.com/thekallum/discord-ui-preview/security/advisories/new)
2. Descreva a vulnerabilidade com o máximo de clareza para agilizar a reprodução e a correção.
3. Inclua um trecho mínimo de código ou JSON de prova de conceito (PoC) e o impacto observado.

<details>
<summary><strong>📋 Modelo Sugerido para Reporte Privado</strong></summary>

```markdown
### Resumo da Vulnerabilidade
(Descreva brevemente o problema encontrado)

### Ambiente
- Versão da extensão:
- Versão do VS Code:
- Sistema Operacional:

### Componente Afetado
(Ex.: Webview / CSP, Parser de Python, CodeLens, Integração vscode.lm, etc.)

### Passos para Reproduzir (PoC)
1. ...
2. ...

### Impacto Potencial
(Ex.: XSS na Webview, bypass de CSP, travamento por ReDoS, exposição indevida de contexto)
```

</details>

---

## 🎯 Escopo de Segurança

| Categoria | Exemplos |
| :--- | :--- |
| **✅ Dentro do Escopo** | Injeção de HTML/JS (XSS) ou bypass de CSP na Webview; manipulação indevida de URIs/arquivos; envio não intencional de dados fora dos blocos visíveis ao usar `vscode.lm`; travamentos severos (*ReDoS* / loops infinitos) nos parsers a partir de arquivos válidos ou malformados. |
| **❌ Fora do Escopo** | Limitações ou vulnerabilidades da API/cliente oficial do Discord; falhas internas do próprio VS Code ou de provedores de IA de terceiros conectados ao `vscode.lm`; credenciais expostas acidentalmente pelo usuário em `.discord-preview.json` ou no próprio repositório. |

> [!WARNING]
> Ao acionar **Preencher com IA**, o processamento do texto enviado (resumo dos blocos visíveis e nomes das variáveis) segue as políticas de privacidade do provedor de IA que você escolheu conectar ao VS Code. Caso prefira manter 100% do fluxo offline, utilize apenas **Preencher exemplos**.

---

## ⏳ Processo de Resposta e Divulgação

| Etapa | Prazo Estimado | O Que Acontece |
| :--- | :--- | :--- |
| **1. Confirmação** | Até **72 horas** | Confirmação privada de recebimento do reporte |
| **2. Triagem** | Até **7 dias** | Reprodução, avaliação de severidade e definição do plano de correção |
| **3. Correção** | Conforme severidade | Desenvolvimento do patch, testes e publicação de nova versão no Marketplace |
| **4. Divulgação** | Após a release | Registro no `CHANGELOG.md` e créditos ao pesquisador (se desejar) |

> [!TIP]
> Pesquisadores que reportarem vulnerabilidades válidas de forma responsável podem optar por receber créditos públicos nas notas da versão e em [**CONTRIBUTORS.md**](./CONTRIBUTORS.md) após a publicação da correção.

---

<div align="center">

Feito com 💜 por [**Kallum**](https://github.com/thekallum)

</div>
