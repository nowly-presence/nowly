---
title: Probar y solucionar problemas
description: Usa la prueba en directo, muestra el resultado en tu Discord y corrige elementos o direcciones en el creador de presencias de Nowly (beta).
category: creator
order: 6
updated: 2026-11-28
related: presence-creator-pages, presence-creator-page-content, rich-presence-not-showing
---

Prueba cada página en el sitio real antes de [enviar tu presencia](/guides/presence-creator-submit).

> El creador está en **beta**. La captura muestra la vista previa de desarrollo de Nowly en inglés, con datos simulados, no una conexión real con Discord.

## Hacer una prueba en directo

![Prueba en directo de una página con la vista previa de Discord](https://images.nowly.me/guides-screenshots/presence-creator/12-live-test.png "La vista previa sigue lo que muestra la pestaña actual.")

1. Abre la página del sitio en la pestaña actual.
2. En el editor de página, en **Prueba en directo**, elige **Probar**.
3. El creador lee la pestaña aproximadamente cada 3 segundos y actualiza la vista previa.
4. Elige **Detener** cuando termines.

Activa **Mostrar en mi Discord** para ver el resultado en tu perfil. **Nowly Desktop** debe estar conectado y la actividad no debe estar en pausa. Solo dura mientras pruebas; después vuelve tu actividad habitual. El logotipo y el icono no se envían durante esta prueba, porque todavía no están en línea.

## Lo que la prueba no cubre

- Solo prueba la página que estás editando. No indica si una página situada más arriba también coincide.
- No muestra el estado de las [otras páginas del sitio](/guides/presence-creator-pages).
- La vista previa puede aparecer aunque falte un elemento de la primera línea. La presencia publicada no muestra nada en ese caso, salvo que una condición sustituya esa línea.

## Avisos

| Mensaje | Qué hacer |
| --- | --- |
| La pestaña actual no coincide con la dirección de esta página. | Revisa la dirección y el tipo de coincidencia, o abre la página correcta |
| No se ha encontrado {title} en la página. | Abre una página que lo tenga o vuelve a seleccionarlo |
| Abre primero el sitio en la pestaña actual. | Pon en primer plano la pestaña del sitio |
| Nowly no puede acceder a esta pestaña. Recarga la página y vuelve a intentarlo. | Recarga la página |
| Compartir está en pausa. Reanúdalo para probar en Discord. | Reanuda la actividad compartida |
| Nowly Desktop no está conectado. | Abre Nowly Desktop y revisa la conexión |

## Problemas habituales

- **Una pestaña estaba abierta antes de instalar o actualizar Nowly.** Recárgala.
- **Un elemento ya no se encuentra.** Se localiza mediante el HTML del sitio. Tras un cambio de diseño, elimínalo y selecciónalo de nuevo.
- **No se puede seleccionar un elemento.** El contenido de un marco incrustado (iframe) no se puede leer. El título de la pestaña o la vista previa del enlace pueden ayudar.
- **El progreso del contenido es incorrecto.** Solo se lee el primer reproductor de vídeo o audio de la página principal.
- **Una imagen o un enlace salen vacíos.** Selecciona la propia imagen o el propio enlace. Las imágenes deben usar `https`.
- **No aparece nada.** Revisa la primera línea y cualquier [condición](/guides/presence-creator-conditions) que oculte la actividad.
- **Siguiente paso está desactivado.** Corrige los mensajes mostrados sobre los botones.

Si el creador funciona pero Discord sigue vacío, sigue la [guía para solucionar Rich Presence](/guides/rich-presence-not-showing).
