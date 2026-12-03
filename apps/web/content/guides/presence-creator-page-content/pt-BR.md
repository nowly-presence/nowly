---
title: Escolher o que o Discord mostra
description: Selecione elementos de uma página, escreva as linhas e ajuste imagem, botões e tempo no criador de presenças do Nowly (beta).
category: creator
order: 4
updated: 2026-12-03
related: presence-creator-pages, presence-creator-conditions, presence-creator-test-troubleshooting, presence-creator-clean-text, presence-creator-page-address
---

Para cada [página](/guides/presence-creator-pages), você escolhe quais informações ler e como aparecem no Discord.

> O criador está em **beta**. As capturas mostram a prévia de desenvolvimento do Nowly em inglês, com dados simulados, não uma conexão real com o Discord.

## Selecionar elementos da página

1. Abra na aba atual uma página do site que corresponda.
2. Em **Elementos da página**, escolha **Selecionar**.
3. Aponte para o que quiser. As setas para cima e para baixo ampliam ou reduzem a seleção. Clique ou pressione Enter para confirmar, ou Esc para cancelar. A barra flutuante pode ser movida se atrapalhar.
4. Em **Dê um nome a este elemento**, escolha ler como **Texto**, **Imagem** ou **Link**, dê um nome e confirme.

![Painel para nomear o elemento depois de selecioná-lo](https://images.nowly.me/guides-screenshots/presence-creator/09-variable-sheet.png "Um nome curto transforma o elemento em variável (Name this element).")

O nome mantém apenas letras e números; caracteres não latinos são removidos. Use-o entre chaves nos textos, como `{title}`. Para uma imagem ou um link, selecione a própria imagem ou o próprio link, não um bloco em volta. As imagens precisam de um endereço `https`.

Se algo for difícil de clicar, **Outra informação** oferece o título da aba e o título, a descrição ou a imagem da prévia do link. Nem todo site fornece isso. Uma página pode ter até 12 elementos, e o conteúdo de um quadro incorporado não pode ser selecionado. **Endereço da página** dá o endereço completo da página, com as partes depois de `?` e `#`. Ele é lido no seu computador e só chega ao Discord se você o usar em um texto ou link.

Para limpar um texto antes de usá-lo, escolha **Transformar title** no elemento (a ação leva o nome do elemento). **Adicionar um bloco** um por vez para dividir, substituir, extrair, mudar as maiúsculas ou limitar o texto, até 8 blocos. **Dividir em partes** cria vários elementos de uma vez, por exemplo com **Criar 3 elementos**. Veja [Limpar um texto](/guides/presence-creator-clean-text).

> Cada elemento guarda um **valor de exemplo** lido na página. Ele é salvo no rascunho, sincronizado se a sincronização estiver ativa e enviado com a presença. Não selecione conteúdo pessoal ou privado: seu nome, um e-mail, mensagens privadas.

## Escrever as duas linhas

![Elementos title, channel e thumbnail com as linhas Watching {title} e by {channel}](https://images.nowly.me/guides-screenshots/presence-creator/08-page-elements.png "Combine suas palavras com elementos da página.")

A **Primeira linha** é obrigatória e a **Segunda linha** é opcional, com no máximo 128 caracteres. **Inserir** adiciona um elemento no cursor. Por exemplo, `Assistindo {title}` e depois `de {channel}`.

Se um elemento usado na primeira linha faltar na página, **nenhuma atividade é exibida** nessa página, a menos que uma [condição](/guides/presence-creator-conditions) substitua essa linha.

## Imagem grande, botões e tempo

![Escolha da imagem, botão Watch video e ajuste do tempo exibido](https://images.nowly.me/guides-screenshots/presence-creator/10-image-buttons.png "Configure a imagem grande, os botões e o tempo.")

| Imagem grande | Resultado |
| --- | --- |
| Logo | Seu logo, selecionado por padrão |
| Na página | Uma imagem selecionada na página |
| Endereço | Seu próprio endereço `https`, que pode conter `{variables}` |

Se faltar um valor de que a imagem precisa, o logo é usado.

Você pode adicionar até **dois botões**, cada um com um nome (até 32 caracteres) e um link: **Página atual** (sem a parte depois de `?`), um link escolhido em **Na página** ou um endereço `https` próprio. Um botão é omitido enquanto faltar um valor de que ele precisa. Os usuários têm a opção **Mostrar botões**, ativada por padrão.

Em **Tempo exibido**, **Tempo na página** conta o tempo na página. **Progresso da mídia** acompanha o primeiro player de vídeo ou áudio da página e, sem player, usa o tempo na página. O Discord sempre mostra um tempo.

Depois, [teste a página](/guides/presence-creator-test-troubleshooting).
