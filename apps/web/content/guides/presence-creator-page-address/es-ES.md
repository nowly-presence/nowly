---
title: Usar la dirección de la página en un estado
description: Toma una parte de la dirección de la página, como un identificador o una búsqueda, como elemento de la página y úsala en textos, enlaces y condiciones en el creador de presencias de Nowly (beta).
category: creator
order: 10
updated: 2026-12-03
related: presence-creator-clean-text, presence-creator-page-content, presence-creator-detail-vs-profile
---

Cierta información solo aparece en la dirección: el identificador de un vídeo, un nombre de usuario, una búsqueda. El creador puede leerla como cualquier otro [elemento de la página](/guides/presence-creator-page-content).

> El creador está en **beta**. Las capturas muestran la vista previa de desarrollo de Nowly en inglés con datos simulados, no una conexión real con Discord.

## Tomar una parte de la dirección

1. En **Elementos de la página**, elige **Otra información** y después **Una parte de la dirección**.
2. Elige **Una parte de la ruta** y el **Número de la parte**, o **Un parámetro ?** y su **Nombre del parámetro**.
3. Ponle un **Nombre** y elige **Guardar**. **Encontrado en la página** muestra el valor leído en tu pestaña abierta.

Con `https://site.com/watch/abc123?t=5`: la parte 1 es `watch`, la parte 2 es `abc123` y el parámetro `t` vale `5`. Una parte que falta da un valor vacío, que cuenta como ausente. Puedes reabrir el elemento con su botón de edición para cambiar la parte.

![Hoja Parte de la dirección con el número y el nombre](https://images.nowly.me/guides-screenshots/presence-creator/25-address-part-sheet.png "Hoja Parte de la dirección con el número y el nombre.")

![Lista de elementos de la página con el elemento leído de la dirección](https://images.nowly.me/guides-screenshots/presence-creator/26-address-part-element.png "Lista de elementos de la página con el elemento leído de la dirección.")

## Añadir la dirección completa de la página

1. En **Elementos de la página**, elige **Otra información**.
2. En **Información oculta de la página**, elige **Dirección de la página**.

![Hoja de información oculta de la página](https://images.nowly.me/guides-screenshots/presence-creator/27-more-information-sheet.png "Hoja de información oculta de la página.")

Este elemento contiene la dirección completa, con las partes posteriores a `?` y `#`. Es distinto de la dirección de una página detectada, que solo compara la ruta e ignora lo que sigue a `?` (consulta [Distinguir una página de detalle de un perfil](/guides/presence-creator-detail-vs-profile)).

La dirección se lee en tu dispositivo. Solo llega a Discord si la pones en un texto o un enlace, así que usa únicamente lo que quieras mostrar en tu perfil.

![Lista de elementos de la página con la dirección de la página](https://images.nowly.me/guides-screenshots/presence-creator/19-element-page-address.png "Lista de elementos de la página con la dirección de la página.")

## Leer una parte

Elige la varita mágica junto al elemento y añade bloques (consulta [Limpiar y dividir un texto](/guides/presence-creator-clean-text)). Toma `https://site.com/watch/abc123?t=5`:

- **Buscar el patrón** `/watch/([^/?#]+)` conserva `abc123`: la parte entre paréntesis.
- O **Conservar lo que hay después de** `/watch/`, luego **Dividir en** `?` y quedarse con la primera parte: también `abc123`.
- **Buscar el patrón** `[?&]t=(\d+)` conserva `5`, el valor del parámetro `t`.

**Ejemplo** empieza con la dirección leída al elegir el elemento. Escribe otra dirección para probar tus bloques. Un bloque que no encuentra nada da un resultado vacío, que cuenta como ausente.

## Usar el resultado

- En un texto, escribe el nombre del elemento entre llaves, como `{videoId}`.
- En el enlace de un botón o de una imagen, usa un enlace personalizado que empiece por `https://`, como `https://site.com/watch/{videoId}`. El botón o la imagen se omite mientras falte el valor.
- En una [condición](/guides/presence-creator-conditions), elige el elemento en **Elemento de la página**, por ejemplo la dirección **contiene** `/live/`.

Comprueba los valores con la [prueba en directo](/guides/presence-creator-test-troubleshooting) en una página real.
