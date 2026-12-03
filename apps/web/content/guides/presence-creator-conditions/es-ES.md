---
title: Cambiar el estado con condiciones
description: Según un elemento de la página, cambia textos, imágenes o botones, u oculta la actividad con el creador de presencias de Nowly (beta).
category: creator
order: 5
updated: 2026-12-03
related: presence-creator-page-content, presence-creator-test-troubleshooting
---

Una condición cambia el estado según lo que muestra la página: otro texto para un directo, un botón oculto o ninguna actividad. Necesitas al menos un [elemento de la página](/guides/presence-creator-page-content).

> El creador está en **beta**. La captura muestra la vista previa de desarrollo de Nowly en inglés, con datos simulados, no una conexión real con Discord.

![Editor de condiciones: si title contiene lo-fi, cambiar la segunda línea](https://images.nowly.me/guides-screenshots/presence-creator/11-condition.png "Si title contiene lo-fi, cambia la segunda línea.")

## Crear una condición

1. En el editor de página, busca **Condiciones** y elige **Añadir**.
2. En **Si**, elige el **Elemento de la página**, la opción **Leer el valor como**, la comparación y, si hace falta, el valor.
3. En **Entonces**, elige **Añadir una acción**.
4. Si quieres, activa **Si no** para actuar cuando la condición sea falsa.
5. Elige **Listo**.

Para comprobar varias cosas a la vez, elige **Añadir una prueba** (4 pruebas como máximo). **Combinar las pruebas** define si la regla exige **Y** (todas las pruebas se cumplen) u **O** (se cumple al menos una). La elección vale para todas las pruebas de la regla, y **Quitar esta prueba** elimina una.

![Condición con dos pruebas unidas por Y](https://images.nowly.me/guides-screenshots/presence-creator/16-condition-and-or.png "Condición con dos pruebas unidas por Y.")

La frase bajo la regla la comprueba con el valor de ejemplo guardado al seleccionar el elemento. Para comprobar la página actual usa la [prueba en directo](/guides/presence-creator-test-troubleshooting).

Una parte de la dirección de la página, como un identificador, también es un elemento de la página: consulta [Usar la dirección de la página en un estado](/guides/presence-creator-page-address).

## Comparaciones

| Leído como | Comparaciones disponibles |
| --- | --- |
| Texto | contiene, no contiene, es, no es, empieza por, termina en, coincide con el patrón, está vacío, no está vacío |
| Número | es mayor que, es al menos, es menor que, es como máximo, es igual a, es distinto de, está entre |
| Booleano | está en la página, no está en la página |

- Las comparaciones de texto ignoran las mayúsculas y los espacios al principio y al final. El patrón es una expresión regular, que tampoco distingue mayúsculas.
- Un número solo conserva cifras, puntos y signos menos: `1,284` se lee 1284, pero `1,5` se lee 15 y `1.2K` se lee 1.2.
- Un elemento ausente es un texto vacío y no es un número. Las comparaciones negativas como **no contiene** o **es distinto de** son entonces verdaderas.
- Un booleano solo comprueba si el elemento tiene un valor.

## Acciones

| Grupo | Qué puedes cambiar |
| --- | --- |
| Textos | Primera línea, segunda línea, nombre de la actividad, texto al pasar sobre la imagen grande |
| Imágenes | Imagen grande, imagen pequeña (incluido tu icono) |
| Actividad | Tipo de actividad, tiempo mostrado |
| Botones | Ocultar un botón, cambiar su texto o enlace |
| Presencia | Ocultar la actividad |

## Orden y límites

Las condiciones se leen de arriba abajo, después del estado normal de la página. Si dos cambian lo mismo, **gana la última**. **Ocultar la presencia** elimina la actividad venga lo que venga después.

Una página admite 10 condiciones, cada rama 8 acciones y un valor comparado 128 caracteres. Una condición incompleta, o que apunte a un elemento o botón eliminado, bloquea el envío hasta que la corrijas.
