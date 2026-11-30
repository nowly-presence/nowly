---
title: Enviar, seguir la revisión y gestionar borradores
description: Envía una presencia a revisión, entiende cada estado y sincroniza, exporta o elimina borradores en el creador de presencias (beta).
category: creator
order: 7
updated: 2026-11-28
related: create-presence-without-code, presence-creator-test-troubleshooting
---

Cuando todos los pasos estén completos, envía tu presencia al equipo de Nowly para que la revise.

> El creador está en **beta**. Las capturas muestran la vista previa de desarrollo de Nowly en inglés, con datos simulados, no un envío ni una conexión real con Discord.

## Conectar tu cuenta

Para enviar hace falta una cuenta de Nowly, con inicio de sesión únicamente mediante Discord, y el permiso para publicar.

1. En **Revisar y enviar**, busca la tarjeta **Inicia sesión para enviar** o **Permitir la publicación** y elige **Continuar con Discord**.
2. En account.nowly.me, inicia sesión si se te pide y elige **Conectar la extensión**.
3. Vuelve a la extensión.

El nombre de tu cuenta y tu cuenta de Discord aparecen como autores de la presencia.

## Enviar

![Paso de revisión y envío con el resumen](https://images.nowly.me/guides-screenshots/presence-creator/13-review.png "El resumen muestra lo completo y lo que falta por corregir.")

El resumen muestra cada paso. **Enviar a revisión** permanece desactivado mientras queden problemas. Una cuenta puede enviar como máximo **5 veces por hora**.

> Enviar tiene como fin publicar. Las imágenes, los textos, las definiciones de las páginas, los valores de ejemplo y tu nombre de autor se envían a Nowly. Si la presencia se añade, su código, textos, imágenes y nombre de autor acaban en un repositorio público.

## Seguir la revisión

![Cronología del estado del envío](https://images.nowly.me/guides-screenshots/presence-creator/14-submission-status.png "Sigue el estado desde el paso de revisión.")

| Estado | Significado |
| --- | --- |
| Borrador | Todavía sin enviar |
| Pendiente de revisión | A la espera del equipo de Nowly |
| Cambios solicitados | Edita la presencia y vuelve a enviarla |
| Aprobada | Aceptada, aún sin añadir |
| En proceso de alta | Se está añadiendo con una pull request al repositorio de presencias |
| Publicada | Disponible en la biblioteca |
| Rechazada | No aceptada; puedes editarla y enviarla de nuevo |

**Actualizar el estado** actualiza un estado pendiente. Los comentarios de la revisión, generales o sobre un campo concreto, aparecen en el paso de revisión y en account.nowly.me, en **Tus creaciones**, con el historial.

Tras **Cambios solicitados** o **Rechazada**, edita el borrador: **Volver a enviar** se activa en cuanto algo cambia. No puedes enviar otra versión mientras está pendiente, aprobada o añadiéndose. Solo puede haber un envío abierto por nombre de presencia, y las presencias que no se hicieron con el creador no se pueden editar con él.

## Después de la publicación

Cualquiera puede instalar tu presencia desde la biblioteca. Enviar desde el creador una actualización de una presencia publicada **todavía no es posible**, aunque puedas abrir y editar el borrador. Pregunta en el [servidor de Discord de Nowly](https://discord.gg/MnZap7czgB).

## Gestionar tus borradores

![Pestaña de creación con borradores y la fila para importar](https://images.nowly.me/guides-screenshots/presence-creator/15-draft-list.png "Los borradores se agrupan según su avance.")

Los borradores se guardan en tu navegador y se agrupan en **Por terminar**, **En revisión**, **Publicada** y **Rechazada**.

- **Sincronización**: con el permiso para publicar, los borradores siguen a tu cuenta entre dispositivos. Gana el último cambio. La cuenta guarda hasta 20 borradores de unos 3 MB cada uno.
- **Exportar e importar**: **Exportar el borrador** descarga un archivo JSON. **Importar un borrador** lee un archivo de hasta 8 MB y crea un borrador nuevo sin estado de envío.
- **Eliminar**: solo se puede eliminar un borrador que nunca se haya enviado. Es definitivo y, con la sincronización, también se borra de tu cuenta.

La exportación y la eliminación de tu cuenta de Nowly incluyen también tus envíos.

## Para desarrolladores

En el paso de revisión, **Archivos generados** muestra el código generado. Cuando no quede ningún problema, **Descargar (.zip)** descarga los archivos fuente y las imágenes. Este archivo comprimido contiene código fuente: no se puede instalar tal cual en la extensión.
