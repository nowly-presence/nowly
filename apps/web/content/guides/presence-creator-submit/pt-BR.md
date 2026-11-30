---
title: Enviar, acompanhar a revisão e gerenciar rascunhos
description: Envie uma presença para revisão, entenda cada status e sincronize, exporte ou exclua rascunhos no criador de presenças (beta).
category: creator
order: 7
updated: 2026-11-28
related: create-presence-without-code, presence-creator-test-troubleshooting
---

Quando todas as etapas estiverem completas, envie sua presença para a equipe do Nowly revisar.

> O criador está em **beta**. As capturas mostram a prévia de desenvolvimento do Nowly em inglês, com dados simulados, não um envio nem uma conexão real com o Discord.

## Conectar sua conta

Para enviar, é preciso uma conta Nowly, com login somente pelo Discord, e a permissão para publicar.

1. Em **Revisar e enviar**, encontre o cartão **Entre para enviar** ou **Permitir publicação** e escolha **Continuar com Discord**.
2. Em account.nowly.me, faça login se for pedido e escolha **Conectar a extensão**.
3. Volte para a extensão.

O nome da sua conta e sua conta do Discord aparecem como autoria da presença.

## Enviar

![Etapa de verificação e envio com o resumo](https://images.nowly.me/guides-screenshots/presence-creator/13-review.png "O resumo mostra o que está completo e o que precisa de correção.")

O resumo mostra cada etapa. **Enviar para revisão** fica desativado enquanto houver problemas. Uma conta pode enviar no máximo **5 vezes por hora**.

> Enviar tem como objetivo publicar. Imagens, textos, definições das páginas, valores de exemplo e seu nome de autor são enviados ao Nowly. Se a presença for adicionada, o código, os textos, as imagens e o nome do autor vão para um repositório público.

## Acompanhar a revisão

![Linha do tempo do status do envio](https://images.nowly.me/guides-screenshots/presence-creator/14-submission-status.png "Acompanhe o status na etapa de verificação.")

| Status | Significado |
| --- | --- |
| Rascunho | Ainda não enviada |
| Aguardando revisão | Aguardando a equipe do Nowly |
| Alterações solicitadas | Edite a presença e envie de novo |
| Aprovada | Aceita, ainda não adicionada |
| Sendo adicionada | Sendo adicionada por um pull request no repositório de presenças |
| Publicada | Disponível na biblioteca |
| Recusada | Não aceita; você pode editar e enviar de novo |

**Atualizar status** atualiza um status pendente. Os comentários da revisão, gerais ou sobre um campo específico, aparecem na etapa de verificação e em account.nowly.me, em **Suas criações**, com o histórico.

Depois de **Alterações solicitadas** ou **Recusada**, edite o rascunho: **Enviar de novo** é ativado quando algo muda. Não é possível enviar outra versão enquanto ela estiver aguardando, aprovada ou sendo adicionada. Só pode haver um envio aberto por nome de presença, e presenças que não foram feitas no criador não podem ser editadas nele.

## Depois da publicação

Qualquer pessoa pode instalar sua presença pela biblioteca. Enviar pelo criador uma atualização de uma presença publicada **ainda não é possível**, mesmo que você consiga abrir e editar o rascunho. Pergunte no [servidor do Nowly no Discord](https://discord.gg/MnZap7czgB).

## Gerenciar seus rascunhos

![Aba de criação com rascunhos e a linha de importação](https://images.nowly.me/guides-screenshots/presence-creator/15-draft-list.png "Os rascunhos são agrupados pelo andamento.")

Os rascunhos ficam salvos no navegador e agrupados em **Para concluir**, **Em revisão**, **Publicada** e **Recusada**.

- **Sincronização**: com a permissão para publicar, os rascunhos acompanham sua conta entre dispositivos. A última alteração vence. A conta guarda até 20 rascunhos de cerca de 3 MB cada.
- **Exportar e importar**: **Exportar o rascunho** baixa um arquivo JSON. **Importar um rascunho** lê um arquivo de até 8 MB e cria um rascunho novo sem status de envio.
- **Excluir**: só um rascunho nunca enviado pode ser excluído. É permanente e, com a sincronização, ele também é apagado da sua conta.

A exportação e a exclusão da sua conta Nowly também incluem seus envios.

## Para desenvolvedores

Na etapa de verificação, **Arquivos gerados** mostra o código gerado. Quando não restar nenhum problema, **Baixar (.zip)** baixa os arquivos-fonte e as imagens. Esse arquivo compactado contém código-fonte: não dá para instalá-lo na extensão como está.
