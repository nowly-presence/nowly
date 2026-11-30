---
title: Crear una presencia de Discord sin programar
description: Muestra un sitio web en Discord con el creador de presencias de Nowly (beta): requisitos, los seis pasos y un primer ejemplo, sin código.
category: creator
order: 1
updated: 2026-11-28
related: presence-creator-identity, presence-creator-pages, presence-creator-submit, create-your-first-presence
---

Una presencia indica a Nowly qué mostrar en Discord mientras usas un sitio web. Con el creador de presencias la construyes desde la extensión: añades imágenes y textos y después haces clic en la página para elegir lo que Discord debe mostrar. Nowly genera el código por ti.

> El creador de presencias está en **beta**: algunas pantallas y reglas aún pueden cambiar. Las capturas muestran la vista previa de desarrollo de Nowly en inglés, con datos simulados. Ilustran la interfaz de la extensión, no una conexión real con Discord.

## Antes de empezar

- Usa Nowly **2.6.0 o posterior** en un navegador de escritorio: Chrome, otro navegador Chromium o Firefox. Firefox para móviles no puede ejecutar la extensión.
- No necesitas cuenta para crear y editar borradores. Para [enviar tu presencia](/guides/presence-creator-submit) hace falta una cuenta de Nowly conectada con Discord.
- Para probar en tu perfil, abre **Nowly Desktop** y la aplicación de escritorio de Discord. Si es tu primera vez con Nowly, sigue [Configurar Nowly](/guides/set-up-nowly).
- Elige un sitio que aún no esté en la biblioteca: dos presencias no pueden compartir nombre.

## Abrir el creador

![Pestaña de creación con la tarjeta de bienvenida y el botón de nueva presencia](https://images.nowly.me/guides-screenshots/presence-creator/01-create-tab.png "Empieza en la pestaña Crear (Create) con New presence.")

1. Abre el panel lateral de Nowly y luego la pestaña **Crear**. La pantalla se titula **Crear una presencia** y lleva la etiqueta **Beta**.
2. Elige **Nueva presencia**.

Cuando una búsqueda en la biblioteca no da resultados, el botón **Crear la presencia** también lleva allí. Si no ves la pestaña, revisa **Ajustes**, **Navegación**: puede estar oculta.

## Los seis pasos

| Paso | Qué haces | Guía |
| --- | --- | --- |
| Imágenes | Añadir un banner, un logotipo y un icono | [Imágenes e identidad](/guides/presence-creator-identity) |
| Identidad | Nombrar el servicio, sus sitios, color y categoría | [Imágenes e identidad](/guides/presence-creator-identity) |
| Idioma | Elegir el idioma de redacción y la traducción | [Idiomas](/guides/presence-creator-identity) |
| Descripciones | Describir la presencia para la biblioteca | [Descripciones](/guides/presence-creator-identity) |
| Páginas detectadas | Indicar qué páginas cuentan y qué muestra Discord | [Páginas](/guides/presence-creator-pages) |
| Revisar y enviar | Comprobar todo y enviarlo | [Revisión](/guides/presence-creator-submit) |

## Un primer ejemplo

Tomemos un sitio de vídeos. Sustituye los valores de ejemplo por los tuyos.

1. Añade las tres imágenes y confirma que puedes usar el banner.
2. Escribe el nombre del servicio y su dominio, por ejemplo `example-tube.com`.
3. Mantén **Traducir automáticamente** para escribir en un solo idioma.
4. Redacta una descripción corta y al menos una función.
5. Elige **Añadir una página**, llámala Vídeo y escribe la dirección `/watch`.
6. Abre un vídeo en la pestaña actual, elige **Seleccionar**, haz clic en el título y llámalo `title`. La guía [Contenido de la página](/guides/presence-creator-page-content) explica este paso.
7. Escribe `Viendo {title}` como primera línea.
8. En **Prueba en directo**, elige **Probar** para [comprobar el resultado](/guides/presence-creator-test-troubleshooting).

## Moverse entre pasos

**Siguiente paso** permanece desactivado mientras el paso actual tenga un problema: el mensaje sobre los botones indica qué corregir. El selector de pasos de arriba abre **Ir a**, desde donde llegas a cualquier paso o página. **Continuar más tarde** sale del creador. El borrador se guarda en el navegador mientras avanzas; los cambios de una página se guardan cuando los confirmas.

Después podrás cambiar el estado según la página con [condiciones](/guides/presence-creator-conditions). Si prefieres escribir código, consulta [Crea tu primera presencia de Nowly](/guides/create-your-first-presence).
