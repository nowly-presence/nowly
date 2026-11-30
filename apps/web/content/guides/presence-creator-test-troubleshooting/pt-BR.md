---
title: Testar e resolver problemas
description: Use o teste ao vivo, mostre o resultado no seu Discord e corrija elementos ou endereços no criador de presenças do Nowly (beta).
category: creator
order: 6
updated: 2026-11-28
related: presence-creator-pages, presence-creator-page-content, rich-presence-not-showing
---

Teste cada página no site real antes de [enviar sua presença](/guides/presence-creator-submit).

> O criador está em **beta**. A captura mostra a prévia de desenvolvimento do Nowly em inglês, com dados simulados, não uma conexão real com o Discord.

## Fazer um teste ao vivo

![Teste ao vivo de uma página com a prévia do Discord](https://images.nowly.me/guides-screenshots/presence-creator/12-live-test.png "A prévia acompanha o que a aba atual mostra.")

1. Abra a página do site na aba atual.
2. No editor de página, em **Teste ao vivo**, escolha **Testar**.
3. O criador lê a aba a cada 3 segundos, aproximadamente, e atualiza a prévia.
4. Escolha **Parar** quando terminar.

Ative **Mostrar no meu Discord** para ver o resultado no seu perfil. O **Nowly Desktop** precisa estar conectado e o compartilhamento não pode estar pausado. Isso dura só durante o teste; depois sua atividade habitual volta. O logo e o ícone não são enviados nesse teste, pois ainda não estão online.

## O que o teste não cobre

- Ele testa apenas a página que você está editando. Não informa se uma página mais acima também corresponde.
- Ele não mostra o status das [outras páginas do site](/guides/presence-creator-pages).
- A prévia pode aparecer mesmo com um elemento da primeira linha faltando. A presença publicada não mostra nada nesse caso, a menos que uma condição substitua essa linha.

## Avisos

| Mensagem | O que fazer |
| --- | --- |
| A aba atual não corresponde ao endereço desta página. | Confira o endereço e o tipo de correspondência, ou abra a página certa |
| {title} não foi encontrado na página. | Abra uma página que o tenha ou selecione-o novamente |
| Abra o site na aba atual primeiro. | Deixe a aba do site em foco |
| O Nowly não consegue acessar esta aba. Recarregue a página e tente de novo. | Recarregue a página |
| O compartilhamento está pausado. Retome para testar no Discord. | Retome o compartilhamento |
| O Nowly Desktop não está conectado. | Abra o Nowly Desktop e confira a conexão |

## Problemas comuns

- **Uma aba já estava aberta antes de instalar ou atualizar o Nowly.** Recarregue-a.
- **Um elemento não é mais encontrado.** Ele é localizado pelo HTML do site. Depois de uma mudança de layout, remova-o e selecione-o novamente.
- **Um elemento não pode ser selecionado.** O conteúdo de um quadro incorporado (iframe) não pode ser lido. O título da aba ou a prévia do link podem ajudar.
- **O progresso da mídia está errado.** Só o primeiro player de vídeo ou áudio da página principal é lido.
- **Uma imagem ou um link aparece vazio.** Selecione a própria imagem ou o próprio link. As imagens precisam usar `https`.
- **Nada aparece.** Confira a primeira linha e qualquer [condição](/guides/presence-creator-conditions) que oculte a atividade.
- **Próxima etapa está desativado.** Corrija as mensagens mostradas acima dos botões.

Se o criador funciona mas o Discord continua vazio, siga o [guia de solução de problemas do Rich Presence](/guides/rich-presence-not-showing).
