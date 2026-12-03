---
title: Distinguir una página de detalle de un perfil
description: Distingue /movie/42 de /user/42/posts con el principio de la dirección y elementos de dirección, usa expresiones regulares y combina pruebas con Y y O en el creador de presencias de Nowly (beta).
category: creator
order: 8
updated: 2026-12-03
related: presence-creator-pages, presence-creator-conditions, presence-creator-test-troubleshooting
---

Un sitio suele tener direcciones parecidas: un vídeo en `/watch/42`, un perfil en `/user/42` y la lista de sus publicaciones en `/user/42/posts`. Da a cada tipo de página su propia entrada para que Discord muestre el estado correcto.

> El creador está en **beta**. Se muestra la vista previa de desarrollo de Nowly en inglés con datos simulados, no una conexión real con Discord.

## Conservar como elemento la parte que cambia

Escribe solo el principio fijo de la dirección y toma la parte que cambia como elemento de la página. En **Páginas detectadas**, abre una página, deja **Empieza por** y escribe `/movie/` en **Dirección**. El `42` no forma parte de la dirección.

1. En **Elementos de la página**, elige **Otra información** y después **Una parte de la dirección**.
2. Elige **Una parte de la ruta** y el **Número de la parte**: en `/movie/42`, la parte 1 es `movie` y la parte 2 es `42`. Para `?id=42`, elige **Un parámetro ?** y escribe `id` en **Nombre del parámetro**.
3. Ponle un **Nombre**, como `id`, y elige **Guardar**.

![Hoja Parte de la dirección con el número y el nombre](https://images.nowly.me/guides-screenshots/presence-creator/25-address-part-sheet.png "Hoja Parte de la dirección con el número y el nombre.")

Usa `{id}` en un texto o un enlace, o elige el elemento en una [condición](/guides/presence-creator-conditions).

![Lista de elementos de la página con el elemento leído de la dirección](https://images.nowly.me/guides-screenshots/presence-creator/26-address-part-element.png "Lista de elementos de la página con el elemento leído de la dirección.")

Para distinguir páginas parecidas, da a cada tipo su propia página:

| Página | Tipo de coincidencia | Dirección |
| --- | --- | --- |
| Publicaciones de un usuario | **Contiene** | `/posts` |
| Perfil | **Empieza por** | `/user/` |
| Película | **Empieza por** | `/movie/` |

- Nowly usa la primera página que coincide: pon la página de publicaciones encima de la del perfil.
- **Usar la dirección de la pestaña actual** rellena el campo con tu pestaña abierta. Conserva el principio de la dirección hasta la primera parte que parece un identificador (un número o un código largo) y añade un elemento `id` para ella. Una parte legible como `/user/alice` se queda en la dirección: revisa el resultado.
- Las páginas creadas con la antigua sintaxis de patrón (`/movie/[id]`) siguen funcionando y mantienen su tipo de coincidencia.

![Campo de dirección con Empieza por y /video/](https://images.nowly.me/guides-screenshots/presence-creator/24-page-address-start.png "Campo de dirección con Empieza por y /video/.")

## Usar una expresión regular

Para una forma que el principio de la dirección no puede describir, elige el **Tipo de coincidencia** **Expresión regular**. Se prueba sobre la dirección sin la parte posterior a `?` y se ignoran las mayúsculas. No está anclada: empiézala con `^` y termínala con `$` para abarcar toda la dirección.

Por ejemplo, `^/(movie|tv)/\d+$` coincide con `/movie/42` y `/tv/7`, pero no con `/movie/inception`. Una expresión no válida se señala hasta que la corrijas.

![Tipo de coincidencia Expresión regular con una dirección](https://images.nowly.me/guides-screenshots/presence-creator/18-page-address-regex.png "Tipo de coincidencia Expresión regular con una dirección.")

Para cubrir varias formas con una sola página, usa mejor **Añadir una dirección**: hasta 10 direcciones con el mismo tipo de coincidencia, y basta con una.

## Ordenar las páginas

Nowly usa la primera página que coincide. Pon las más específicas arriba y las más amplias al final, como se explica en [Añadir las páginas de un sitio](/guides/presence-creator-pages).

## Combinar pruebas con Y y O

A veces la dirección no basta, por ejemplo cuando un directo y su repetición comparten dirección. Añade una [condición](/guides/presence-creator-conditions) a la página:

1. En **Condiciones**, elige **Añadir**.
2. En **Si**, elige un **Elemento de la página**, la **Condición** y el valor, por ejemplo el título **contiene** `live`.
3. Elige **Añadir una prueba** para añadir otra, por ejemplo la dirección de la página **coincide con el patrón** `/live/`.
4. A partir de la segunda prueba, **Combinar las pruebas** ofrece **Y** (todas deben cumplirse) y **O** (basta con una).
5. En **Entonces**, elige **Añadir una acción** y después **Listo**.

- Una sola opción se aplica a todas las pruebas, no hay grupos. Una condición admite hasta 4 pruebas. Para mezclar Y y O, escribe dos condiciones: gana la última que cambia algo.
- Si una prueba apunta a un elemento eliminado o tiene un valor no válido, toda la condición no hace nada y se señala.

Termina con la [prueba en directo](/guides/presence-creator-test-troubleshooting) en una página real de cada tipo.
