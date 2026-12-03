---
title: Usar o endereço da página em um status
description: Pegue uma parte do endereço da página, como um identificador ou uma busca, como elemento da página e use em textos, links e condições no criador de presenças do Nowly (beta).
category: creator
order: 10
updated: 2026-12-03
related: presence-creator-clean-text, presence-creator-page-content, presence-creator-detail-vs-profile
---

Algumas informações só aparecem no endereço: o identificador de um vídeo, um nome de usuário, uma busca. O criador pode lê-lo como qualquer outro [elemento da página](/guides/presence-creator-page-content).

> O criador está em **beta**. As capturas mostram a prévia de desenvolvimento do Nowly em inglês com dados simulados, não uma conexão real com o Discord.

## Pegar uma parte do endereço

1. Em **Elementos da página**, escolha **Outra informação** e depois **Uma parte do endereço**.
2. Escolha **Uma parte do caminho** e o **Número da parte**, ou **Um parâmetro ?** e o seu **Nome do parâmetro**.
3. Dê um **Nome** e escolha **Salvar**. **Encontrado na página** mostra o valor lido na sua aba aberta.

Com `https://site.com/watch/abc123?t=5`: a parte 1 é `watch`, a parte 2 é `abc123` e o parâmetro `t` vale `5`. Uma parte ausente dá um valor vazio, que conta como faltando. Você pode reabrir o elemento com o botão de edição para mudar a parte.

![Folha Parte do endereço com o número e o nome](https://images.nowly.me/guides-screenshots/presence-creator/25-address-part-sheet.png "Folha Parte do endereço com o número e o nome.")

![Lista de elementos da página com o elemento lido do endereço](https://images.nowly.me/guides-screenshots/presence-creator/26-address-part-element.png "Lista de elementos da página com o elemento lido do endereço.")

## Adicionar o endereço completo da página

1. Em **Elementos da página**, escolha **Outra informação**.
2. Em **Informações ocultas da página**, escolha **Endereço da página**.

![Folha de informações ocultas da página](https://images.nowly.me/guides-screenshots/presence-creator/27-more-information-sheet.png "Folha de informações ocultas da página.")

Esse elemento guarda o endereço completo, com as partes depois de `?` e `#`. Isso é diferente do endereço de uma página detectada, que só compara o caminho e ignora o que vem depois de `?` (veja [Distinguir uma página de detalhe de um perfil](/guides/presence-creator-detail-vs-profile)).

O endereço é lido no seu dispositivo. Ele só chega ao Discord se você o colocar em um texto ou link, então use apenas o que você aceita mostrar no seu perfil.

![Lista de elementos da página com o endereço da página](https://images.nowly.me/guides-screenshots/presence-creator/19-element-page-address.png "Lista de elementos da página com o endereço da página.")

## Ler uma parte

Escolha a varinha mágica ao lado do elemento e adicione blocos (veja [Limpar e dividir um texto](/guides/presence-creator-clean-text)). Considere `https://site.com/watch/abc123?t=5`:

- **Encontrar o padrão** `/watch/([^/?#]+)` mantém `abc123`: a parte entre parênteses.
- Ou **Manter o que vem depois de** `/watch/`, depois **Dividir em** `?` e manter a primeira parte: também `abc123`.
- **Encontrar o padrão** `[?&]t=(\d+)` mantém `5`, o valor do parâmetro `t`.

**Exemplo** começa com o endereço lido quando você escolheu o elemento. Digite outro endereço para testar seus blocos. Um bloco que não encontra nada dá um resultado vazio, que conta como ausente.

## Usar o resultado

- Em um texto, escreva o nome do elemento entre chaves, como `{videoId}`.
- No link de um botão ou de uma imagem, use um link personalizado que comece com `https://`, como `https://site.com/watch/{videoId}`. O botão ou a imagem é ignorado enquanto faltar o valor.
- Em uma [condição](/guides/presence-creator-conditions), escolha o elemento em **Elemento da página**, por exemplo o endereço **contém** `/live/`.

Confira os valores com o [teste ao vivo](/guides/presence-creator-test-troubleshooting) em uma página real.
