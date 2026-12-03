---
title: Limpar e dividir um texto
description: Transforme um título bagunçado em texto limpo com blocos prontos, divida-o em partes e reordene os blocos arrastando no criador de presenças do Nowly (beta).
category: creator
order: 9
updated: 2026-12-03
related: presence-creator-page-content, presence-creator-page-address, presence-creator-conditions
---

O título de uma página costuma ter mais do que você quer mostrar, como `NARUTO - Episode 12 | Site`. Você pode montar um texto novo a partir de um elemento, um bloco por vez. Você precisa de pelo menos um [elemento da página](/guides/presence-creator-page-content). O elemento original não muda.

> O criador está em **beta**. As capturas mostram a prévia de desenvolvimento do Nowly em inglês com dados simulados, não uma conexão real com o Discord.

## Transformar um elemento

1. Em **Elementos da página**, escolha a varinha mágica ao lado do elemento.
2. O primeiro bloco, **Começar de** seu elemento, fica fixo. Em **Exemplo**, digite um valor para testar: **Resultado** é atualizado na hora.
3. Escolha **Adicionar um bloco**, uma categoria e toque em um bloco. Ele entra no final.
4. Preencha os campos da frase do bloco.
5. Confira o **Nome** e escolha **Criar**.

O novo elemento é usado como qualquer outro: escreva o nome dele entre chaves, como `{episode}`, em um texto.

![Folha de transformação com três blocos](https://images.nowly.me/guides-screenshots/presence-creator/20-text-blocks.png "Folha de transformação com três blocos.")

## Blocos prontos

![Paleta de blocos prontos](https://images.nowly.me/guides-screenshots/presence-creator/21-text-blocks-palette.png "Paleta de blocos prontos.")

| Categoria | Blocos |
| --- | --- |
| **Dividir** | Dividir em ... e manter a ...; Manter o que vem antes de ...; Manter o que vem depois de ...; Manter o que fica entre ... e ... |
| **Substituir** | Substituir ... por ...; Remover ... no início; Remover ... no fim |
| **Extrair** | Encontrar o padrão ...; Manter apenas os dígitos |
| **Caixa** | Passar para minúsculas; Passar para MAIÚSCULAS; Colocar a primeira letra em maiúscula |
| **Limpar** | Remover os espaços ao redor do texto; Unir espaços repetidos |
| **Limitar** | Cortar em ... caracteres; Manter as primeiras ... palavras |
| **Padrão** | Se estiver vazio, usar ... |

- Um elemento aceita até 8 blocos, e cada campo até 64 caracteres.
- A parte a manter pode ser a primeira, a segunda, a última ou um número de 1 a 20.
- **Encontrar o padrão** usa uma expressão regular, sem diferenciar maiúsculas. Ele mantém o primeiro grupo entre parênteses, ou a correspondência inteira se não houver grupo.
- **Cortar em ... caracteres** aceita de 1 a 128 e acrescenta reticências ao cortar. **Manter as primeiras ... palavras** aceita de 1 a 32.
- Os resultados são aparados nas pontas e um resultado vazio conta como ausente. Use **Se estiver vazio, usar** para sempre ter um texto.
- Um bloco com campo vazio ou padrão inválido fica vermelho e bloqueia **Criar**.

## Exemplo

Com o título `NARUTO - Episode 12 | Site`:

1. **Remover ... no fim** com ` | Site` dá `NARUTO - Episode 12`.
2. **Dividir em ... e manter a ...** com ` - ` e a segunda parte dá `Episode 12`.
3. **Manter apenas os dígitos** dá `12`.

![Prévia ao vivo de um exemplo e do resultado](https://images.nowly.me/guides-screenshots/presence-creator/23-transform-preview.png "Prévia ao vivo de um exemplo e do resultado.")

## Ordenar arrastando

Cada bloco trabalha sobre o resultado do bloco acima. Arraste um bloco pela alça (**Arraste para reordenar**) ou selecione-o e use as setas para cima e para baixo. O primeiro bloco fica fixo.

A ordem importa. No exemplo, se **Manter apenas os dígitos** vier primeiro, sobra `12` e a divisão não encontra mais o separador: o resultado fica vazio.

## Dividir em partes

Quando um texto tem vários pedaços, como `Naruto - Episode 12 - Site`, crie todos de uma vez:

1. Na folha de transformação, escolha **Dividir em partes**.
2. Defina o **Separador** (` - ` por padrão) e o **Número de partes**, de 2 a 6. Cada parte mostra seu valor para o exemplo.
3. Escolha o botão de criação, como **Criar 3 elementos**.

Você recebe um elemento por parte, com o nome do original e o número da parte. A página precisa ter espaço para eles. Termine com o [teste ao vivo](/guides/presence-creator-test-troubleshooting).

![Painel Dividir em partes com um elemento por parte](https://images.nowly.me/guides-screenshots/presence-creator/22-split-parts.png "Painel Dividir em partes com um elemento por parte.")
