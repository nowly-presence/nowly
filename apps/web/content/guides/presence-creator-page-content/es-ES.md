---
title: Elegir lo que muestra Discord
description: Selecciona elementos de una página, escribe las líneas y ajusta imagen, botones y tiempo en el creador de presencias de Nowly (beta).
category: creator
order: 4
updated: 2026-12-03
related: presence-creator-pages, presence-creator-conditions, presence-creator-test-troubleshooting, presence-creator-clean-text, presence-creator-page-address
---

Para cada [página](/guides/presence-creator-pages) eliges qué información leer y cómo aparece en Discord.

> El creador está en **beta**. Las capturas muestran la vista previa de desarrollo de Nowly en inglés, con datos simulados, no una conexión real con Discord.

## Seleccionar elementos de la página

1. Abre en la pestaña actual una página del sitio que coincida.
2. En **Elementos de la página**, elige **Seleccionar**.
3. Señala lo que quieres. Las flechas arriba y abajo amplían o reducen la selección. Haz clic o pulsa Intro para confirmar, o Escape para cancelar. Puedes mover la barra flotante si molesta.
4. En **Pon nombre a este elemento**, elige leerlo como **Texto**, **Imagen** o **Enlace**, ponle nombre y confirma.

![Panel para nombrar el elemento tras seleccionarlo](https://images.nowly.me/guides-screenshots/presence-creator/09-variable-sheet.png "Un nombre corto convierte el elemento en variable (Name this element).")

El nombre solo conserva letras y cifras; los caracteres no latinos se eliminan. Úsalo entre llaves en tus textos, como `{title}`. Para una imagen o un enlace, selecciona la propia imagen o el propio enlace, no un bloque que los rodee. Las imágenes deben tener una dirección `https`.

Si algo cuesta de pulsar, **Otra información** ofrece el título de la pestaña y el título, la descripción o la imagen de la vista previa del enlace. No todos los sitios los proporcionan. Una página puede tener hasta 12 elementos, y el contenido de un marco incrustado no se puede seleccionar. **Dirección de la página** ofrece la dirección completa de la página, con sus partes `?` y `#`. Se lee en tu equipo y solo llega a Discord si la usas en un texto o un enlace.

Para limpiar un texto antes de usarlo, elige **Transformar title** en el elemento (la acción lleva el nombre del elemento). **Añadir un bloque** uno a uno para dividir, reemplazar, extraer, cambiar las mayúsculas o limitar el texto, hasta 8 bloques. **Dividir en partes** crea varios elementos a la vez, por ejemplo con **Crear 3 elementos**. Consulta [Limpiar un texto](/guides/presence-creator-clean-text).

> Cada elemento guarda un **valor de ejemplo** leído en la página. Se guarda en el borrador, se sincroniza si la sincronización está activa y se envía con la presencia. No elijas contenido personal o privado: tu nombre, un correo electrónico, mensajes privados.

## Escribir las dos líneas

![Elementos title, channel y thumbnail con las líneas Watching {title} y by {channel}](https://images.nowly.me/guides-screenshots/presence-creator/08-page-elements.png "Combina tus palabras con elementos de la página.")

La **Primera línea** es obligatoria y la **Segunda línea** opcional, con 128 caracteres como máximo. **Insertar** añade un elemento donde está el cursor. Por ejemplo, `Viendo {title}` y luego `de {channel}`.

Si falta en la página un elemento usado por la primera línea, **no se muestra ninguna actividad** para esa página, salvo que una [condición](/guides/presence-creator-conditions) sustituya esa línea.

## Imagen grande, botones y tiempo

![Elección de imagen, botón Watch video y ajuste del tiempo mostrado](https://images.nowly.me/guides-screenshots/presence-creator/10-image-buttons.png "Configura la imagen grande, los botones y el tiempo.")

| Imagen grande | Resultado |
| --- | --- |
| Logo | Tu logotipo, elegido de forma predeterminada |
| En la página | Una imagen seleccionada en la página |
| Dirección | Tu propia dirección `https`, que puede contener `{variables}` |

Si falta un valor que la imagen necesita, se usa el logotipo.

Puedes añadir hasta **dos botones**, cada uno con un nombre (32 caracteres como máximo) y un enlace: **Página actual** (sin la parte posterior a `?`), un enlace elegido con **En la página** o una dirección `https` propia. Un botón se omite mientras falte un valor que necesita. Los usuarios tienen el ajuste **Mostrar botones**, activado de forma predeterminada.

En **Tiempo mostrado**, **Tiempo en la página** cuenta el tiempo en la página. **Progreso del medio** sigue el primer reproductor de vídeo o audio de la página y, si no hay ninguno, usa el tiempo en la página. Discord siempre muestra un tiempo.

Después, [prueba la página](/guides/presence-creator-test-troubleshooting).
