---
title: Criar uma presença no Discord sem programar
description: Mostre um site no Discord com o criador de presenças do Nowly (beta): requisitos, as seis etapas e um primeiro exemplo, sem código.
category: creator
order: 1
updated: 2026-11-28
related: presence-creator-identity, presence-creator-pages, presence-creator-submit, create-your-first-presence
---

Uma presença diz ao Nowly o que mostrar no Discord enquanto você usa um site. Com o criador de presenças, você a monta pela própria extensão: adiciona imagens e textos e depois clica na página para escolher o que o Discord deve exibir. O Nowly gera o código para você.

> O criador de presenças está em **beta**: algumas telas e regras ainda podem mudar. As capturas mostram a prévia de desenvolvimento do Nowly em inglês, com dados simulados. Elas ilustram a interface da extensão, não uma conexão real com o Discord.

## Antes de começar

- Use o Nowly **2.6.0 ou mais recente** em um navegador de computador: Chrome, outro navegador Chromium ou Firefox. O Firefox para celular não roda a extensão.
- Não é preciso conta para criar e editar rascunhos. Para [enviar sua presença](/guides/presence-creator-submit), é necessária uma conta Nowly conectada com o Discord.
- Para testar no seu perfil, abra o **Nowly Desktop** e o aplicativo do Discord para computador. É novo no Nowly? Siga [Configurar o Nowly](/guides/set-up-nowly).
- Escolha um site que ainda não esteja na biblioteca: duas presenças não podem ter o mesmo nome.

## Abrir o criador

![Aba de criação com o cartão de boas-vindas e o botão de nova presença](https://images.nowly.me/guides-screenshots/presence-creator/01-create-tab.png "Comece na aba Criar (Create) com New presence.")

1. Abra o painel lateral do Nowly e depois a aba **Criar**. A tela se chama **Criar uma presença** e traz o selo **Beta**.
2. Escolha **Nova presença**.

Quando uma busca na biblioteca não retorna nada, o botão **Criar a presença** também leva até lá. Se a aba não aparecer, confira **Configurações**, **Navegação**: ela pode estar oculta.

## As seis etapas

| Etapa | O que você faz | Guia |
| --- | --- | --- |
| Imagens | Adicionar banner, logo e ícone | [Imagens e identidade](/guides/presence-creator-identity) |
| Identidade | Nomear o serviço, seus sites, cor e categoria | [Imagens e identidade](/guides/presence-creator-identity) |
| Idioma | Escolher o idioma de escrita e a tradução | [Idiomas](/guides/presence-creator-identity) |
| Descrições | Descrever a presença para a biblioteca | [Descrições](/guides/presence-creator-identity) |
| Páginas detectadas | Dizer quais páginas contam e o que o Discord mostra | [Páginas](/guides/presence-creator-pages) |
| Revisar e enviar | Conferir tudo e enviar | [Revisão](/guides/presence-creator-submit) |

## Um primeiro exemplo

Pense em um site de vídeos. Troque os valores de exemplo pelos seus.

1. Adicione as três imagens e confirme que pode usar o banner.
2. Digite o nome do serviço e o domínio, como `example-tube.com`.
3. Mantenha **Traduzir automaticamente** para escrever em um só idioma.
4. Escreva uma descrição curta e pelo menos um recurso.
5. Escolha **Adicionar uma página**, nomeie a página como Vídeo e digite o endereço `/watch`.
6. Abra um vídeo na aba atual, escolha **Selecionar**, clique no título e nomeie-o `title`. O guia [Conteúdo da página](/guides/presence-creator-page-content) explica essa etapa.
7. Escreva `Assistindo {title}` como primeira linha.
8. Em **Teste ao vivo**, escolha **Testar** para [conferir o resultado](/guides/presence-creator-test-troubleshooting).

## Navegar entre as etapas

**Próxima etapa** fica desativado enquanto a etapa atual tiver um problema: a mensagem acima dos botões diz o que corrigir. O seletor de etapas no topo abre **Ir para**, de onde você chega a qualquer etapa ou página. **Continuar depois** sai do criador. O rascunho é salvo no navegador enquanto você avança; as alterações de uma página são salvas quando você as confirma.

Depois você pode mudar o status conforme a página com [condições](/guides/presence-creator-conditions). Se preferir escrever código, veja [Crie sua primeira presença para o Nowly](/guides/create-your-first-presence).
