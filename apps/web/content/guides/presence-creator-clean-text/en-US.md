---
title: Clean and split a text
description: Turn a messy title into a clean text with ready-made blocks, split it into parts and reorder the blocks by drag and drop in the Nowly presence creator (beta).
category: creator
order: 9
updated: 2026-12-03
related: presence-creator-page-content, presence-creator-page-address, presence-creator-conditions
---

A page title often holds more than you want to show, such as `NARUTO - Episode 12 | Site`. You can build a new text from an element, one block at a time. You need at least one [page element](/guides/presence-creator-page-content). The original element is not changed.

> The creator is in **beta**. Screenshots show Nowly's development preview in English with simulated data, not a live Discord connection.

## Transform an element

1. In **Page elements**, choose the magic wand next to the element.
2. The first block, **Start from** your element, stays fixed. Under **Sample**, type a value to try: **Result** updates as you go.
3. Choose **Add a block**, pick a category and tap a block. It is added at the end.
4. Fill in the fields of the block's sentence.
5. Check the **Name**, then choose **Create**.

The new element is used like any other: write its name in braces, such as `{episode}`, in a text.

![Transform sheet with a stack of three blocks](https://images.nowly.me/guides-screenshots/presence-creator/20-text-blocks.png "Transform sheet with a stack of three blocks.")

## Ready-made blocks

![Palette of ready-made blocks](https://images.nowly.me/guides-screenshots/presence-creator/21-text-blocks-palette.png "Palette of ready-made blocks.")

| Category | Blocks |
| --- | --- |
| **Split** | Split at ... and keep the ...; Keep what comes before ...; Keep what comes after ...; Keep what is between ... and ... |
| **Replace** | Replace ... with ...; Remove ... at the start; Remove ... at the end |
| **Extract** | Find the pattern ...; Keep only the digits |
| **Case** | Make it lowercase; Make it UPPERCASE; Capitalize the first letter |
| **Clean** | Remove spaces around the text; Merge repeated spaces |
| **Limit** | Cut to ... characters; Keep the first ... words |
| **Default** | If empty, use ... |

- An element holds up to 8 blocks, and each field up to 64 characters.
- The part to keep can be the first, the second, the last, or a number from 1 to 20.
- **Find the pattern** takes a regular expression, capital letters ignored. It keeps the first group in parentheses, or the whole match when there is none.
- **Cut to** accepts 1 to 128 characters and adds an ellipsis when it cuts. **Keep the first ... words** accepts 1 to 32.
- Results are trimmed, and an empty result counts as missing. Use **If empty, use** to always have a text.
- A block with an empty field or an invalid pattern turns red and blocks **Create**.

## Example

With the title `NARUTO - Episode 12 | Site`:

1. **Remove ... at the end** with ` | Site` gives `NARUTO - Episode 12`.
2. **Split at ... and keep the ...** with ` - ` and the second part gives `Episode 12`.
3. **Keep only the digits** gives `12`.

![Live preview of a sample and its result](https://images.nowly.me/guides-screenshots/presence-creator/23-transform-preview.png "Live preview of a sample and its result.")

## Order by drag and drop

Each block works on the result of the one above it. Drag a block by its handle (**Drag to reorder**), or select it and use the up and down arrow keys. The first block stays fixed.

Order matters. In the example, putting **Keep only the digits** first leaves `12`, and the split no longer finds its separator: the result is empty.

## Split into parts

When one text holds several pieces, such as `Naruto - Episode 12 - Site`, make them all at once:

1. In the transform sheet, choose **Split into parts**.
2. Set the **Separator** (` - ` by default) and the **Number of parts**, from 2 to 6. Each part shows its value for the sample.
3. Choose the creation button, such as **Create 3 elements**.

You get one element per part, named after the original and the part number. The page must have room for them. Finish with the [live test](/guides/presence-creator-test-troubleshooting).

![Split into parts panel with one element per part](https://images.nowly.me/guides-screenshots/presence-creator/22-split-parts.png "Split into parts panel with one element per part.")
