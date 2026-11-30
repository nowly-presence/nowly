---
title: Imagens, identidade, idiomas e descrições
description: Tamanhos de imagem, regras de nome e domínio, tradução automática ou manual e limites das descrições no criador de presenças (beta).
category: creator
order: 2
updated: 2026-11-28
related: create-presence-without-code, presence-creator-pages
---

As quatro primeiras etapas do [criador de presenças](/guides/create-presence-without-code) definem a aparência da sua presença na biblioteca e no Discord.

> O criador está em **beta**. As capturas mostram a prévia de desenvolvimento do Nowly em inglês, com dados simulados, não uma conexão real com o Discord.

## Imagens

![Etapa de imagens com banner, logo e ícone adicionados](https://images.nowly.me/guides-screenshots/presence-creator/02-visuals.png "Adicione Banner, Logo e Icon na etapa Visuals.")

| Imagem | Tamanho final | Regras |
| --- | --- | --- |
| Banner | 1920 x 1080, JPG | Recortada para preencher o quadro |
| Logo | 300 x 300, PNG | Com fundo, recortado para preencher o quadrado |
| Ícone | 128 x 128, PNG | Fundo transparente, ajustado dentro do quadrado |

Você pode importar arquivos PNG, JPEG, WebP ou SVG de até **12 MB** cada. O Nowly redimensiona. Se uma imagem precisou ser ampliada, um aviso informa que ela pode ficar borrada. Um ícone com bordas opacas é recusado.

Também é preciso marcar a caixa confirmando que o banner é livre de direitos ou fornecido pelo serviço, e que você pode usá-lo.

## Identidade

![Etapa de identidade com Example Tube, example-tube.com, uma cor e uma categoria](https://images.nowly.me/guides-screenshots/presence-creator/03-identity.png "Informe o nome do serviço, os sites, a cor principal e a categoria.")

- **Nome do serviço**: de 1 a 40 caracteres. Letras, números, espaços e `. + ! & ' -` são aceitos, e o nome deve começar com letra ou número. Ele não pode já ser usado por uma presença da biblioteca.
- **Sites**: adicione pelo menos um domínio, sem `https://` nem `www`. Subdomínios estão incluídos. São aceitos até 10 domínios.
- **Cor principal**: sugerida a partir do logo, e pode ser alterada.
- **Categoria**: Streaming, Música, Vídeo, Social, Jogos, Ferramentas, IA, Aprendizado, Criação ou Outros.

Você não informa um autor: no envio, sua conta aparece como autora.

## Idioma

![Etapa de idioma com o idioma de escrita e a escolha de tradução](https://images.nowly.me/guides-screenshots/presence-creator/04-language.png "Escolha o idioma de escrita e como os outros idiomas serão produzidos.")

O campo **Idioma de redação** é detectado pelo navegador. Depois escolha uma opção:

- **Traduzir automaticamente**: você escreve só nesse idioma. Antes da publicação, o Nowly traduz para todos os idiomas do site com o Microsoft Azure AI Translator. Nomes entre chaves como `{title}` são preservados. Se uma tradução ficar longa demais, o texto de um botão mantém o original e os outros textos são cortados em uma palavra.
- **Eu mesmo traduzo**: você escolhe os idiomas e escreve cada um. O inglês é obrigatório. Aparecem então abas de idioma nas descrições e nos textos das páginas.

## Descrições

![Etapa de descrições com a descrição curta, a longa e os recursos](https://images.nowly.me/guides-screenshots/presence-creator/05-descriptions.png "Descreva o que as pessoas lerão antes de instalar a presença.")

| Campo | Obrigatório | Limite |
| --- | --- | --- |
| Descrição curta | Sim | 120 caracteres |
| Descrição longa | Não | 600 caracteres |
| Recursos | Pelo menos um | Até 5, 80 caracteres cada |

Na tradução manual, preencha os campos obrigatórios em cada idioma escolhido. Diga concretamente o que aparece no Discord.

A seguir: [adicionar as páginas do site](/guides/presence-creator-pages).
