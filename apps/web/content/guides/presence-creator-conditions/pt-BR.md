---
title: Mudar o status com condições
description: Conforme um elemento da página, mude textos, imagens ou botões, ou oculte a atividade com o criador de presenças do Nowly (beta).
category: creator
order: 5
updated: 2026-12-03
related: presence-creator-page-content, presence-creator-test-troubleshooting
---

Uma condição muda o status conforme o que a página mostra: outro texto em uma transmissão ao vivo, um botão oculto ou nenhuma atividade. É preciso ter pelo menos um [elemento da página](/guides/presence-creator-page-content).

> O criador está em **beta**. A captura mostra a prévia de desenvolvimento do Nowly em inglês, com dados simulados, não uma conexão real com o Discord.

![Editor de condição: se title contém lo-fi, mudar a segunda linha](https://images.nowly.me/guides-screenshots/presence-creator/11-condition.png "Se title contém lo-fi, mude a segunda linha.")

## Criar uma condição

1. No editor de página, encontre **Condições** e escolha **Adicionar**.
2. Em **Se**, escolha o **Elemento da página**, a opção **Ler o valor como**, a comparação e, se necessário, o valor.
3. Em **Então**, escolha **Adicionar uma ação**.
4. Se quiser, ative **Senão** para agir quando a condição for falsa.
5. Escolha **Concluir**.

Para verificar várias coisas ao mesmo tempo, escolha **Adicionar um teste** (4 testes no máximo). **Combinar os testes** define se a regra exige **E** (todos os testes são verdadeiros) ou **Ou** (pelo menos um é verdadeiro). A escolha vale para todos os testes da regra, e **Remover este teste** apaga um.

![Condição com dois testes ligados por E](https://images.nowly.me/guides-screenshots/presence-creator/16-condition-and-or.png "Condição com dois testes ligados por E.")

A frase abaixo da regra a verifica com o valor de exemplo salvo quando o elemento foi selecionado. Para verificar a página atual, use o [teste ao vivo](/guides/presence-creator-test-troubleshooting).

Uma parte do endereço da página, como um identificador, também é um elemento da página: veja [Usar o endereço da página em um status](/guides/presence-creator-page-address).

## Comparações

| Lido como | Comparações disponíveis |
| --- | --- |
| Texto | contém, não contém, é, não é, começa com, termina com, corresponde ao padrão, está vazio, não está vazio |
| Número | é maior que, é pelo menos, é menor que, é no máximo, é igual a, é diferente de, está entre |
| Booleano | está na página, não está na página |

- As comparações de texto ignoram maiúsculas e espaços no início e no fim. O padrão é uma expressão regular, também sem diferenciar maiúsculas.
- Um número mantém apenas dígitos, pontos e sinais de menos: `1,284` é lido como 1284, mas `1,5` é lido como 15 e `1.2K` como 1.2.
- Um elemento ausente é um texto vazio e não é um número. Comparações negativas como **não contém** ou **é diferente de** ficam então verdadeiras.
- Um booleano só verifica se o elemento tem um valor.

## Ações

| Grupo | O que pode mudar |
| --- | --- |
| Textos | Primeira linha, segunda linha, nome da atividade, texto ao passar sobre a imagem grande |
| Imagens | Imagem grande, imagem pequena (inclusive seu ícone) |
| Atividade | Tipo de atividade, tempo exibido |
| Botões | Ocultar um botão, mudar o texto ou o link |
| Presença | Ocultar a atividade |

## Ordem e limites

As condições são lidas de cima para baixo, depois do status normal da página. Quando duas mudam a mesma coisa, **a última vence**. **Ocultar a presença** remove a atividade, não importa o que venha depois.

Uma página aceita 10 condições, cada ramo 8 ações e um valor comparado 128 caracteres. Uma condição incompleta, ou que aponte para um elemento ou botão removido, bloqueia o envio até ser corrigida.
