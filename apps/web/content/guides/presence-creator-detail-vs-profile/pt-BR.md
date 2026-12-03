---
title: Distinguir uma página de detalhe de um perfil
description: Distinga /movie/42 de /user/42/posts com o início do endereço e elementos de endereço, use expressões regulares e combine testes com E e Ou no criador de presenças do Nowly (beta).
category: creator
order: 8
updated: 2026-12-03
related: presence-creator-pages, presence-creator-conditions, presence-creator-test-troubleshooting
---

Um site costuma ter endereços parecidos: um vídeo em `/watch/42`, um perfil em `/user/42` e a lista de suas publicações em `/user/42/posts`. Dê a cada tipo de página sua própria entrada para que o Discord mostre o status certo.

> O criador está em **beta**. É exibida a prévia de desenvolvimento do Nowly em inglês com dados simulados, não uma conexão real com o Discord.

## Manter como elemento a parte que muda

Escreva só o início fixo do endereço e pegue a parte que muda como elemento da página. Em **Páginas detectadas**, abra uma página, mantenha **Começa com** e escreva `/movie/` em **Endereço**. O `42` não faz parte do endereço.

1. Em **Elementos da página**, escolha **Outra informação** e depois **Uma parte do endereço**.
2. Escolha **Uma parte do caminho** e o **Número da parte**: em `/movie/42`, a parte 1 é `movie` e a parte 2 é `42`. Para `?id=42`, escolha **Um parâmetro ?** e escreva `id` em **Nome do parâmetro**.
3. Dê um **Nome**, como `id`, e escolha **Salvar**.

![Folha Parte do endereço com o número e o nome](https://images.nowly.me/guides-screenshots/presence-creator/25-address-part-sheet.png "Folha Parte do endereço com o número e o nome.")

Use `{id}` em um texto ou link, ou escolha o elemento em uma [condição](/guides/presence-creator-conditions).

![Lista de elementos da página com o elemento lido do endereço](https://images.nowly.me/guides-screenshots/presence-creator/26-address-part-element.png "Lista de elementos da página com o elemento lido do endereço.")

Para distinguir páginas parecidas, dê a cada tipo a sua própria página:

| Página | Tipo de correspondência | Endereço |
| --- | --- | --- |
| Publicações de um usuário | **Contém** | `/posts` |
| Perfil | **Começa com** | `/user/` |
| Filme | **Começa com** | `/movie/` |

- O Nowly usa a primeira página que corresponde: coloque a página de publicações acima da do perfil.
- **Usar o endereço da aba atual** preenche o campo com a sua aba aberta. Ele mantém o início do endereço até a primeira parte que parece um identificador (um número ou um código longo) e adiciona um elemento `id` para ela. Uma parte legível como `/user/alice` fica no endereço: confira o resultado.
- As páginas feitas com a sintaxe antiga de padrão (`/movie/[id]`) continuam funcionando e mantêm o tipo de correspondência.

![Campo de endereço com Começa com e /video/](https://images.nowly.me/guides-screenshots/presence-creator/24-page-address-start.png "Campo de endereço com Começa com e /video/.")

## Usar uma expressão regular

Para uma forma que o início do endereço não consegue descrever, defina o **Tipo de correspondência** como **Expressão regular**. Ela é testada no endereço sem a parte depois de `?` e as maiúsculas são ignoradas. Ela não é ancorada: comece com `^` e termine com `$` para pegar o endereço inteiro.

Por exemplo, `^/(movie|tv)/\d+$` corresponde a `/movie/42` e `/tv/7`, mas não a `/movie/inception`. Uma expressão inválida é sinalizada até você corrigi-la.

![Tipo de correspondência Expressão regular com um endereço](https://images.nowly.me/guides-screenshots/presence-creator/18-page-address-regex.png "Tipo de correspondência Expressão regular com um endereço.")

Para cobrir vários formatos com uma só página, use **Adicionar um endereço**: até 10 endereços com o mesmo tipo de correspondência, e um deles basta.

## Ordenar as páginas

O Nowly usa a primeira página que corresponde. Coloque as mais específicas no topo e as mais amplas por último, como explicado em [Adicionar as páginas de um site](/guides/presence-creator-pages).

## Combinar testes com E e Ou

Às vezes o endereço não basta, por exemplo quando uma transmissão ao vivo e sua reprise têm o mesmo endereço. Adicione uma [condição](/guides/presence-creator-conditions) à página:

1. Em **Condições**, escolha **Adicionar**.
2. Em **Se**, escolha um **Elemento da página**, a **Condição** e o valor, por exemplo o título **contém** `live`.
3. Escolha **Adicionar um teste** para incluir outro, por exemplo o endereço da página **corresponde ao padrão** `/live/`.
4. A partir do segundo teste, **Combinar os testes** oferece **E** (todos os testes devem ser verdadeiros) e **Ou** (um basta).
5. Em **Então**, escolha **Adicionar uma ação** e depois **Concluir**.

- Uma única escolha vale para todos os testes, não há grupos. Uma condição aceita até 4 testes. Para misturar E e Ou, escreva duas condições: vale a última que altera algo.
- Se um teste aponta para um elemento removido ou tem valor inválido, a condição inteira não faz nada e é sinalizada.

Termine com o [teste ao vivo](/guides/presence-creator-test-troubleshooting) em uma página real de cada tipo.
