---
title: Imágenes, identidad, idiomas y descripciones
description: Tamaños de imagen, reglas de nombre y dominio, traducción automática o manual y límites de las descripciones en el creador (beta).
category: creator
order: 2
updated: 2026-11-28
related: create-presence-without-code, presence-creator-pages
---

Los cuatro primeros pasos del [creador de presencias](/guides/create-presence-without-code) definen cómo se ve tu presencia en la biblioteca y en Discord.

> El creador está en **beta**. Las capturas muestran la vista previa de desarrollo de Nowly en inglés, con datos simulados, no una conexión real con Discord.

## Imágenes

![Paso de imágenes con el banner, el logotipo y el icono añadidos](https://images.nowly.me/guides-screenshots/presence-creator/02-visuals.png "Añade Banner, Logo e Icon en el paso Visuals.")

| Imagen | Tamaño final | Reglas |
| --- | --- | --- |
| Banner | 1920 x 1080, JPG | Recortada para llenar el marco |
| Logo | 300 x 300, PNG | Con su fondo, recortado para llenar el cuadrado |
| Icono | 128 x 128, PNG | Fondo transparente, ajustado dentro del cuadrado |

Puedes importar archivos PNG, JPEG, WebP o SVG de hasta **12 MB** cada uno. Nowly cambia su tamaño. Si ha tenido que ampliar una imagen, un aviso indica que puede verse borrosa. Un icono con bordes opacos se rechaza.

También debes marcar la casilla que confirma que el banner es libre de derechos o lo proporciona el servicio, y que puedes usarlo.

## Identidad

![Paso de identidad con Example Tube, example-tube.com, un color y una categoría](https://images.nowly.me/guides-screenshots/presence-creator/03-identity.png "Indica el nombre del servicio, sus sitios, el color principal y la categoría.")

- **Nombre del servicio**: de 1 a 40 caracteres. Se admiten letras, cifras, espacios y `. + ! & ' -`, y debe empezar por una letra o una cifra. El nombre no puede estar ya usado por una presencia de la biblioteca.
- **Sitios web**: añade al menos un dominio, sin `https://` ni `www`. Los subdominios están incluidos. Se admiten hasta 10 dominios.
- **Color principal**: se sugiere a partir del logotipo y puedes cambiarlo.
- **Categoría**: Streaming, Música, Vídeo, Social, Juegos, Herramientas, IA, Aprendizaje, Creación o Otros.

No introduces ningún autor: al enviar, tu cuenta aparece como autora.

## Idioma

![Paso de idioma con el idioma de redacción y la elección de traducción](https://images.nowly.me/guides-screenshots/presence-creator/04-language.png "Elige el idioma de redacción y cómo se obtienen los demás idiomas.")

El campo **Idioma de redacción** se detecta desde tu navegador. Después elige una opción:

- **Traducir automáticamente**: escribes solo en ese idioma. Nowly traduce a todos los idiomas del sitio antes de publicar, con Microsoft Azure AI Translator. Los nombres entre llaves como `{title}` se conservan. Si una traducción es demasiado larga, el texto de un botón mantiene el original y los demás textos se cortan en una palabra.
- **Traducirlo yo**: eliges los idiomas y redactas cada uno. El inglés es obligatorio. Aparecen entonces pestañas de idioma en las descripciones y en los textos de las páginas.

## Descripciones

![Paso de descripciones con la descripción corta, la larga y las funciones](https://images.nowly.me/guides-screenshots/presence-creator/05-descriptions.png "Describe lo que la gente leerá antes de instalar la presencia.")

| Campo | Obligatorio | Límite |
| --- | --- | --- |
| Descripción corta | Sí | 120 caracteres |
| Descripción larga | No | 600 caracteres |
| Funciones | Al menos una | Hasta 5, 80 caracteres cada una |

Con traducción manual, rellena los campos obligatorios en cada idioma elegido. Explica en concreto qué aparece en Discord.

Siguiente: [añadir las páginas del sitio](/guides/presence-creator-pages).
