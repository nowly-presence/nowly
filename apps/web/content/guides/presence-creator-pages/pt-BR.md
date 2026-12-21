---
title: Adicionar as páginas de um site
description: Reconhecer endereços, ordenar páginas, tratar a navegação e escolher o tipo de atividade no criador de presenças do Nowly (beta).
category: creator
order: 3
updated: 2026-12-03
related: presence-creator-page-content, presence-creator-test-troubleshooting, create-presence-without-code, presence-creator-page-address
---

Uma presença mostra algo diferente em cada tipo de página: um vídeo, uma busca, um perfil. Na etapa **Páginas detectadas**, você descreve pelo menos uma página e no máximo 100.

> O criador está em **beta**. As capturas mostram a prévia de desenvolvimento do Nowly em inglês, com dados simulados, não uma conexão real com o Discord.

![Etapa de páginas detectadas com as páginas Video e Search e a opção de navegação](https://images.nowly.me/guides-screenshots/presence-creator/06-pages-list.png "Suas páginas, na ordem em que são testadas.")

## Adicionar uma página

Escolha **Adicionar uma página** e dê a ela um nome (até 40 caracteres), um endereço e um tipo de atividade.

![Topo do editor de página com o nome Video, o endereço /watch e o tipo de atividade](https://images.nowly.me/guides-screenshots/presence-creator/07-page-address.png "Defina o nome da página, o endereço e o tipo de atividade.")

O endereço é a parte depois do domínio, como `/watch`. A parte depois de `?` não é comparada.

| Tipo de correspondência | A página vale quando o endereço |
| --- | --- |
| Começa com | começa com o seu texto |
| É exatamente | é o seu texto, com ou sem `/` no final |
| Contém | tem o seu texto em qualquer posição |
| Expressão regular | corresponde à sua expressão regular, sem diferenciar maiúsculas |
| Todas as páginas | é qualquer endereço do site |

`/movie/` com **Começa com** corresponde a `/movie/42` e a todas as páginas abaixo dela. Para distinguir `/user/42` de `/user/42/posts`, coloque a página mais específica primeiro: o Nowly usa a primeira página que corresponde. A parte que muda, como o `42`, não se escreve no endereço: pegue-a como elemento da página (veja [Distinga uma página de detalhe de um perfil](/guides/presence-creator-detail-vs-profile)). Use **Expressão regular** só para uma forma que os outros tipos não conseguem descrever. Uma expressão inválida bloqueia o envio até você corrigi-la. Mais em [Corresponder endereços de páginas](/guides/presence-creator-page-address).

- **Adicionar um endereço** permite que uma página cubra até 10 endereços com o mesmo tipo de correspondência, como `/movie/` e `/tv/`. Basta um deles.
- **Usar o endereço da aba atual** preenche o campo com a sua aba aberta. A aba precisa estar no primeiro site da sua lista. Com **Começa com**, o início do endereço é mantido até a primeira parte que parece um identificador, como um número, e essa parte é adicionada como elemento da página.
- Se você colar um endereço completo, só o caminho é mantido. Um endereço de outro site é apontado.

![Campo de endereço com Começa com e /video/](https://images.nowly.me/guides-screenshots/presence-creator/24-page-address-start.png "Campo de endereço com Começa com e /video/.")

## Ordenar as páginas

O Nowly testa as páginas de cima para baixo e usa a **primeira que corresponder**. Arraste-as para deixar as mais precisas primeiro. Uma página com endereço vazio, ou definida como **Todas as páginas**, corresponde a tudo: ela deve ser a última.

## Outras páginas do site

Ative **Outras páginas do site** para mostrar o nome da presença com a linha "Navegando" nas páginas que não correspondem a nenhuma das suas. Quem instalar a presença terá a opção **Mostrar atividade de navegação**, **desativada por padrão**.

## Tipo de atividade

| Tipo | Indicado para |
| --- | --- |
| Assistindo | Vídeos, séries e transmissões ao vivo |
| Ouvindo | Música, podcasts e rádio |
| Jogando | Jogos e todo o resto |
| Competindo | Partidas e torneios |

## Salvar ou cancelar

As alterações de uma página ficam separadas até você confirmar. **Salvar e próxima etapa** salva e segue para **Revisar e enviar**; use **Voltar** para voltar às suas páginas. **Cancelar** descarta as alterações. Se você sair de outra forma, o criador pergunta se deve **Salvar** ou **Descartar**.

O botão de salvar fica desativado enquanto a página tiver um problema, como a primeira linha vazia. Depois, [escolha o que o Discord mostra](/guides/presence-creator-page-content).
