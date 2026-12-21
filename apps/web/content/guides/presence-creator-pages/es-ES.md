---
title: Añadir las páginas de un sitio
description: Reconocer direcciones, ordenar páginas, gestionar la navegación y elegir el tipo de actividad en el creador de presencias de Nowly (beta).
category: creator
order: 3
updated: 2026-12-03
related: presence-creator-page-content, presence-creator-test-troubleshooting, create-presence-without-code, presence-creator-page-address
---

Una presencia muestra algo distinto según el tipo de página: un vídeo, una búsqueda, un perfil. En el paso **Páginas detectadas** describes al menos una página y como máximo 100.

> El creador está en **beta**. Las capturas muestran la vista previa de desarrollo de Nowly en inglés, con datos simulados, no una conexión real con Discord.

![Paso de páginas detectadas con las páginas Video y Search y la opción de navegación](https://images.nowly.me/guides-screenshots/presence-creator/06-pages-list.png "Tus páginas, en el orden en que se prueban.")

## Añadir una página

Elige **Añadir una página** y dale un nombre (40 caracteres como máximo), una dirección y un tipo de actividad.

![Parte superior del editor de página con el nombre Video, la dirección /watch y el tipo de actividad](https://images.nowly.me/guides-screenshots/presence-creator/07-page-address.png "Define el nombre de la página, su dirección y el tipo de actividad.")

La dirección es la parte que sigue al dominio, como `/watch`. La parte posterior a `?` no se compara.

| Tipo de coincidencia | La página se aplica cuando la dirección |
| --- | --- |
| Empieza por | comienza por tu texto |
| Es exactamente | es tu texto, con o sin `/` final |
| Contiene | incluye tu texto en cualquier parte |
| Expresión regular | coincide con tu expresión regular, sin distinguir mayúsculas |
| Todas las páginas | es cualquier dirección del sitio |

`/movie/` con **Empieza por** coincide con `/movie/42` y con todas las páginas que cuelgan de ella. Para distinguir `/user/42` de `/user/42/posts`, pon primero la página más concreta: Nowly usa la primera página que coincide. La parte que cambia, como el `42`, no se escribe en la dirección: tómala como elemento de la página (consulta [Distingue una página de detalle de un perfil](/guides/presence-creator-detail-vs-profile)). Usa **Expresión regular** solo para una forma que los otros tipos no pueden describir. Una expresión no válida bloquea el envío hasta que la corrijas. Más en [Coincidir con direcciones de páginas](/guides/presence-creator-page-address).

- **Añadir una dirección** permite que una página cubra hasta 10 direcciones con el mismo tipo de coincidencia, como `/movie/` y `/tv/`. Basta con una de ellas.
- **Usar la dirección de la pestaña actual** rellena el campo con tu pestaña abierta. La pestaña debe estar en el primer sitio de tu lista. Con **Empieza por**, se conserva el principio de la dirección hasta la primera parte que parece un identificador, como un número, y esa parte se añade como elemento de la página.
- Si pegas una dirección completa, solo se conserva la ruta. Una dirección de otro sitio se señala.

![Campo de dirección con Empieza por y /video/](https://images.nowly.me/guides-screenshots/presence-creator/24-page-address-start.png "Campo de dirección con Empieza por y /video/.")

## Ordenar las páginas

Nowly prueba las páginas de arriba abajo y usa la **primera que coincide**. Arrástralas para que las más precisas queden primero. Una página con la dirección vacía, o configurada como **Todas las páginas**, coincide con todo: debe ir la última.

## Otras páginas del sitio

Activa **Otras páginas del sitio** para mostrar el nombre de la presencia con una línea «Navegando» en las páginas que no coincidan con ninguna de las tuyas. Quienes instalen la presencia tendrán el ajuste **Mostrar actividad de navegación**, **desactivado de forma predeterminada**.

## Tipo de actividad

| Tipo | Adecuado para |
| --- | --- |
| Viendo | Vídeos, series y directos |
| Escuchando | Música, pódcast y radio |
| Jugando | Juegos y todo lo demás |
| Compitiendo | Partidos y torneos |

## Guardar o cancelar

Los cambios de una página quedan aparte hasta que los confirmas. **Guardar y siguiente paso** guarda y pasa a **Revisar y enviar**; usa **Atrás** para volver a tus páginas. **Cancelar** descarta los cambios. Si sales de otra forma, el creador pregunta si quieres **Guardar** o **Descartar**.

El botón para guardar permanece desactivado mientras la página tenga un problema, como una primera línea vacía. Después, [elige lo que muestra Discord](/guides/presence-creator-page-content).
