<div align="center">

# ChatGPT Cleaner

**Userscript leve para gerenciar conversas do ChatGPT e imagens do Espaço em lote.**

Pesquise, filtre por projeto, arquive, restaure e exclua conversas em uma interface integrada ao ChatGPT.

[![Versão](https://img.shields.io/badge/versão-1.4.2-10a37f?style=flat-square)](CHANGELOG.md)
[![Userscript](https://img.shields.io/badge/userscript-Violentmonkey%20%7C%20Tampermonkey-111111?style=flat-square)](#instalação)
[![Licença](https://img.shields.io/badge/licença-MIT-blue?style=flat-square)](LICENSE)
[![ChatGPT](https://img.shields.io/badge/ChatGPT-web-10a37f?style=flat-square)](https://chatgpt.com/)

[Instalar o userscript](https://raw.githubusercontent.com/ArielRSousa/chatgpt-cleaner/main/chatgpt-cleaner.user.js) · [Relatar um erro](https://github.com/ArielRSousa/chatgpt-cleaner/issues/new?template=bug_report.yml) · [Sugerir uma função](https://github.com/ArielRSousa/chatgpt-cleaner/issues/new?template=feature_request.yml)

[English](README.md) · [Français](README.fr.md) · **Português (Brasil)**

</div>

---

## Por que usar o ChatGPT Cleaner?

Gerenciar centenas de conversas pelo menu lateral pode demorar. O ChatGPT Cleaner adiciona um painel compacto ao site do ChatGPT para pesquisar chats, filtrar projetos e executar ações em lote.

## Gerenciamento de chats

Pesquise e filtre conversas, revise sua seleção e depois arquive, restaure ou exclua os chats escolhidos. A exclusão pede confirmação antes de enviar as requisições. As ilustrações abaixo usam títulos fictícios.

| Filtrar e selecionar | Revisar ações em lote | Confirmar exclusão |
| --- | --- | --- |
| ![Lista de chats fora de projetos com duas conversas selecionadas](docs/screenshots/chats-filter-selection.svg) | ![Dois chats selecionados com ações de arquivar e excluir](docs/screenshots/chats-bulk-actions.svg) | ![Confirmação antes de excluir os chats selecionados](docs/screenshots/chats-delete-confirmation.svg) |

### Excluir chats de um projeto específico

1. No primeiro filtro, escolha **Em projetos**.
2. No filtro ao lado, pesquise e escolha o projeto.
3. Marque os chats exibidos, ou use **Selecionar tudo** para selecionar os resultados do filtro atual.
4. Clique em **Eliminar** e confira o nome do projeto e a quantidade na confirmação.

![Ilustração do filtro com nomes de projetos e conversas de um projeto selecionado](docs/screenshots/chats-project-filter.svg)

Trocar de projeto limpa a seleção anterior. Com um projeto escolhido, a exclusão usa apenas os chats daquele projeto; o projeto em si não é excluído. As abas **Ativos** e **Arquivados** permitem revisar cada grupo separadamente.

O menu obtém os nomes pela API de projetos do ChatGPT. Se a lista vier vazia, o script encontra os IDs nas conversas e consulta os detalhes de cada projeto. Quando um nome não pode ser obtido, o ID abreviado continua disponível para seleção. É possível rolar a lista sem fechar o menu.

## Imagens do Espaço

A aba **Imagens** gerencia imagens pela API, sem precisar abrir a página do Espaço.

As imagens abaixo são **ilustrações com arquivos e artes fictícios**; não mostram uma conta real.

| Selecionar imagens | Abrir uma prévia | Acompanhar a exclusão |
| --- | --- | --- |
| ![Lista de imagens com miniaturas e controles de seleção](docs/screenshots/images-selection.svg) | ![Prévia ampliada de uma imagem em janela separada](docs/screenshots/images-preview.svg) | ![Contador e barra de progresso da exclusão](docs/screenshots/images-progress.svg) |

1. Abra o painel em uma página do ChatGPT na qual você esteja conectado e escolha **Imagens**. A lista carrega automaticamente; **Carregar imagens** a atualiza.
2. Clique em uma miniatura para abrir a prévia. Isso não seleciona o arquivo. A prévia usa a miniatura disponível e pode ter resolução baixa.
3. Digite uma quantidade positiva e clique em **Selecionar quantidade**, ou marque os arquivos individualmente.
4. Confira os arquivos marcados, clique em **Excluir selecionadas** e confirme a quantidade.
5. A fila verifica novamente os metadados de cada arquivo e o envia para a Lixeira do Espaço. Ela não exclui chats nem esvazia a Lixeira.
6. **Parar** interrompe os itens restantes. Uma requisição já enviada ainda pode ser concluída. Depois de uma interrupção ou erro de rede, atualize a lista antes de tentar novamente.

Mantenha uma aba do ChatGPT aberta e conectada durante a operação. Você pode usar outras abas, mas fechar a aba do script encerra a fila. O navegador também pode reduzir a velocidade de abas em segundo plano.

O módulo aceita apenas arquivos nativos classificados como imagens próprias. Arquivos compartilhados, arquivos de provedores externos, itens na Lixeira, páginas e outros tipos ficam de fora. A exclusão só é habilitada quando toda a paginação termina. Mudanças de conta ou espaço de trabalho e divergências nos metadados interrompem a fila. Uma requisição de exclusão com resultado incerto não é repetida automaticamente.

### Compatibilidade da API e validação

Os formatos dos endpoints foram verificados no código público do cliente do ChatGPT em 30/11/2026. A listagem usa `POST /backend-api/files/library` com categoria de imagem e cursor. A exclusão usa `DELETE /backend-api/files/library/files/{id}` com `soft_delete=true`, como a operação normal do Espaço. Essas APIs internas podem mudar; uma resposta com formato inesperado bloqueia a operação.

O comportamento da API foi verificado com testes de DOM e rede simulados, e o painel foi inspecionado em um navegador com dados fictícios. Uma captura enviada pelo usuário confirmou uma exclusão recuperável em uma conta real; exclusões em grande escala não foram verificadas de forma independente. O token permanece na memória e é enviado apenas para a origem atual do ChatGPT; o script não armazena nem exporta credenciais.

Desative o userscript antigo e separado de exclusão de imagens para evitar controles duplicados.

### Verificações de desenvolvimento

```sh
npm ci
npm run check
npm test
```

## Funcionalidades

- Interface adaptada ao visual do ChatGPT e aos temas claro e escuro.
- Abas de chats ativos, arquivados e selecionados.
- Filtros para todos os chats, chats em projetos, fora de projetos ou de um projeto específico.
- Pesquisa por título e projeto; menu de projetos com busca.
- Ordenação por mais recentes, mais antigos, título ou projeto.
- Seleção múltipla, arquivamento, restauração e exclusão em lote com confirmação.
- Acesso direto a uma conversa para revisá-la antes de agir.
- Detecção automática do idioma do ChatGPT ou navegador, com 15 idiomas de interface.
- Renderização progressiva e concorrência limitada para históricos grandes.
- Gestão de imagens com miniaturas, prévia separada, seleção por quantidade e progresso da exclusão.
- Sem dependências externas, análise de uso ou rastreamento.

## Instalação

### Violentmonkey ou Tampermonkey

1. Instale o **Violentmonkey** ou o **Tampermonkey** no navegador.
2. Abra o [userscript](https://raw.githubusercontent.com/ArielRSousa/chatgpt-cleaner/main/chatgpt-cleaner.user.js).
3. Confirme a instalação no gerenciador de userscripts.
4. Recarregue o [ChatGPT](https://chatgpt.com/).
5. Abra o painel pelo botão flutuante **Chats**.

### Instalação manual

1. Crie um novo script no Violentmonkey ou Tampermonkey.
2. Substitua o conteúdo inicial pelo arquivo [`chatgpt-cleaner.user.js`](chatgpt-cleaner.user.js).
3. Salve o script e recarregue o ChatGPT.

## Como usar

1. Abra o painel **Gerir chats**.
2. Escolha **Ativos**, **Arquivados**, **Seleção** ou **Imagens**.
3. Para chats, defina os filtros e a ordenação, pesquise se necessário e marque os itens desejados.
4. Use **Arquivar**, **Restaurar** ou **Eliminar**. A aba **Seleção** ajuda a revisar os chats marcados.
5. Para imagens, revise os arquivos marcados na aba **Imagens** antes de confirmar a exclusão.

## Privacidade

O script roda no navegador, nas páginas do ChatGPT.

- Não envia dados de conversas a servidores de terceiros.
- Não inclui análise de uso, rastreamento, bibliotecas externas ou código remoto.
- Usa a sessão já autenticada do ChatGPT para chamar os endpoints internos necessários.
- Listas e seleções ficam na memória da aba; o script não as grava no armazenamento local.

## Compatibilidade

O userscript corresponde a `https://chatgpt.com/*` e `https://chat.openai.com/*`. É necessário um gerenciador como Violentmonkey ou Tampermonkey. Ele foi feito para o **site do ChatGPT**, não para os aplicativos nativos de celular ou desktop.

## Aviso importante

> O ChatGPT Cleaner é um **projeto comunitário não oficial** e não tem vínculo, endosso ou manutenção da OpenAI.

O script depende de **APIs internas não documentadas** do ChatGPT. Mudanças nessas APIs podem interromper algumas funções. Confira a seleção antes de executar ações em lote. O comportamento da exclusão segue o endpoint web disponível na versão atual.

## Atualizações

Ao instalar pela URL do arquivo `.user.js`, o gerenciador pode usar o metadado `@updateURL` para detectar novas versões. Cada lançamento público incrementa `@version`, por exemplo: `1.4.0 → 1.4.1 → 1.4.2`. O projeto segue o [Versionamento Semântico](https://semver.org/lang/pt-BR/).

## Estrutura do repositório

```text
chatgpt-cleaner/
├── chatgpt-cleaner.user.js
├── README.md
├── README.fr.md
├── README.pt-BR.md
├── CHANGELOG.md
├── package.json
├── test/
├── CONTRIBUTING.md
├── SECURITY.md
├── LICENSE
├── .github/
└── docs/screenshots/
```

## Histórico de alterações

### v1.4.2

- O menu de projetos permanece aberto durante a rolagem.
- Nomes ausentes são buscados nos detalhes de cada projeto.

Consulte o [`CHANGELOG.md`](CHANGELOG.md) para ver o histórico completo.

## Contribuições

Relatos de erros e melhorias são bem-vindos. Leia [`CONTRIBUTING.md`](CONTRIBUTING.md) antes de abrir uma solicitação de alteração. Em relatos de erros, informe navegador, versão do gerenciador, idioma/tema e passos para reproduzir. **Nunca inclua tokens, cookies ou conteúdo privado das conversas.**

## Créditos

Projeto original criado por **dotKz**. Contribuidor e mantenedor do fork: **[@ArielRSousa](https://github.com/ArielRSousa)**, responsável pelas ferramentas de imagens do Espaço e melhorias no filtro de projetos.

- Discord do autor original: **kz.kz**
- Problemas e sugestões para este fork: [ArielRSousa/chatgpt-cleaner](https://github.com/ArielRSousa/chatgpt-cleaner/issues)

## Licença

Distribuído sob a [licença MIT](LICENSE). O aviso de copyright do projeto original é mantido no arquivo da licença.
