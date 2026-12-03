---
title: Limpiar y dividir un texto
description: Convierte un título desordenado en un texto limpio con bloques listos, divídelo en partes y reordena los bloques arrastrando en el creador de presencias de Nowly (beta).
category: creator
order: 9
updated: 2026-12-03
related: presence-creator-page-content, presence-creator-page-address, presence-creator-conditions
---

El título de una página suele contener más de lo que quieres mostrar, como `NARUTO - Episode 12 | Site`. Puedes construir un texto nuevo a partir de un elemento, bloque a bloque. Necesitas al menos un [elemento de la página](/guides/presence-creator-page-content). El elemento original no cambia.

> El creador está en **beta**. Las capturas muestran la vista previa de desarrollo de Nowly en inglés con datos simulados, no una conexión real con Discord.

## Transformar un elemento

1. En **Elementos de la página**, elige la varita mágica junto al elemento.
2. El primer bloque, **Empezar desde** tu elemento, queda fijo. En **Ejemplo**, escribe un valor para probar: **Resultado** se actualiza al momento.
3. Elige **Añadir un bloque**, una categoría y toca un bloque. Se añade al final.
4. Rellena los campos de la frase del bloque.
5. Revisa el **Nombre** y elige **Crear**.

El elemento nuevo se usa como cualquier otro: escribe su nombre entre llaves, como `{episode}`, en un texto.

![Hoja de transformación con tres bloques](https://images.nowly.me/guides-screenshots/presence-creator/20-text-blocks.png "Hoja de transformación con tres bloques.")

## Bloques listos para usar

![Paleta de bloques ya preparados](https://images.nowly.me/guides-screenshots/presence-creator/21-text-blocks-palette.png "Paleta de bloques ya preparados.")

| Categoría | Bloques |
| --- | --- |
| **Dividir** | Dividir en ... y quedarse con la ...; Conservar lo que hay antes de ...; Conservar lo que hay después de ...; Conservar lo que hay entre ... y ... |
| **Reemplazar** | Reemplazar ... por ...; Quitar ... al principio; Quitar ... al final |
| **Extraer** | Buscar el patrón ...; Conservar solo los dígitos |
| **Mayúsculas** | Pasar a minúsculas; Pasar a MAYÚSCULAS; Poner la primera letra en mayúscula |
| **Limpiar** | Quitar los espacios alrededor del texto; Unir los espacios repetidos |
| **Limitar** | Cortar a ... caracteres; Conservar las primeras ... palabras |
| **Por defecto** | Si está vacío, usar ... |

- Un elemento admite hasta 8 bloques, y cada campo hasta 64 caracteres.
- La parte que se conserva puede ser la primera, la segunda, la última o un número del 1 al 20.
- **Buscar el patrón** usa una expresión regular, sin distinguir mayúsculas. Conserva el primer grupo entre paréntesis, o toda la coincidencia si no hay grupo.
- **Cortar a ... caracteres** admite de 1 a 128 y añade puntos suspensivos al cortar. **Conservar las primeras ... palabras** admite de 1 a 32.
- Los resultados se recortan de espacios en los extremos y un resultado vacío cuenta como ausente. Usa **Si está vacío, usar** para tener siempre un texto.
- Un bloque con un campo vacío o un patrón no válido se pone en rojo y bloquea **Crear**.

## Ejemplo

Con el título `NARUTO - Episode 12 | Site`:

1. **Quitar ... al final** con ` | Site` da `NARUTO - Episode 12`.
2. **Dividir en ... y quedarse con la ...** con ` - ` y la segunda parte da `Episode 12`.
3. **Conservar solo los dígitos** da `12`.

![Vista previa en directo de un ejemplo y su resultado](https://images.nowly.me/guides-screenshots/presence-creator/23-transform-preview.png "Vista previa en directo de un ejemplo y su resultado.")

## Ordenar arrastrando

Cada bloque trabaja sobre el resultado del bloque de arriba. Arrastra un bloque por su asa (**Arrastra para reordenar**), o selecciónalo y usa las flechas arriba y abajo. El primer bloque queda fijo.

El orden importa. En el ejemplo, si **Conservar solo los dígitos** va primero, queda `12` y la división ya no encuentra su separador: el resultado está vacío.

## Dividir en partes

Cuando un texto contiene varias piezas, como `Naruto - Episode 12 - Site`, créalas todas a la vez:

1. En la hoja de transformación, elige **Dividir en partes**.
2. Define el **Separador** (` - ` por defecto) y el **Número de partes**, de 2 a 6. Cada parte muestra su valor para el ejemplo.
3. Elige el botón de creación, como **Crear 3 elementos**.

Obtienes un elemento por parte, con el nombre del original y el número de la parte. La página debe tener sitio para ellos. Termina con la [prueba en directo](/guides/presence-creator-test-troubleshooting).

![Panel Dividir en partes con un elemento por parte](https://images.nowly.me/guides-screenshots/presence-creator/22-split-parts.png "Panel Dividir en partes con un elemento por parte.")
