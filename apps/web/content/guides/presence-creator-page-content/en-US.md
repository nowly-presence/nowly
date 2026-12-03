---
title: Choose what Discord shows
description: Pick elements on a page, write the status lines, then set the image, buttons and time shown in the Nowly presence creator (beta).
category: creator
order: 4
updated: 2026-12-03
related: presence-creator-pages, presence-creator-conditions, presence-creator-test-troubleshooting, presence-creator-clean-text, presence-creator-page-address
---

For each [page](/guides/presence-creator-pages), you pick the information to read and decide how it appears on Discord.

> The creator is in **beta**. Screenshots show Nowly's development preview in English with simulated data, not a live Discord connection.

## Pick elements on the page

1. Open a matching page of the site in the current tab.
2. Under **Page elements**, choose **Select**.
3. Point at what you want. The up and down arrow keys widen or narrow the selection. Click or press Enter to confirm, or Escape to cancel. You can move the floating bar if it is in the way.
4. In **Name this element**, choose to read it as **Text**, **Image** or **Link**, name it, then confirm.

![Name this element sheet shown after picking an element](https://images.nowly.me/guides-screenshots/presence-creator/09-variable-sheet.png "A short name turns the element into a variable.")

The name keeps letters and digits only; non-Latin characters are removed. Use it in braces in your texts, such as `{title}`. For an image or a link, select the image or the link itself, not a block around it. Images must have an `https` address.

If something is hard to click, **Other information** offers the tab title and the title, description or image of the link preview. Not every site provides them. A page can have up to 12 elements, and elements inside an embedded frame cannot be picked. **Page address** gives the full address of the page, with its `?` and `#` parts. It is read on your machine and only reaches Discord if you use it in a text or a link.

To clean up a text before using it, choose **Transform title** on the element (the action carries the element's name). **Add a block** one at a time to split, replace, extract, change the case or limit the text, up to 8 blocks. **Split into parts** creates several elements at once, for example with **Create 3 elements**. See [Clean up a text](/guides/presence-creator-clean-text).

> Each element keeps an **example value** read from the page. It is saved in the draft, synced if draft sync is on, and sent with the presence. Do not pick personal or private content: your name, an email address, private messages.

## Write the two lines

![Page elements title, channel and thumbnail with the lines Watching {title} and by {channel}](https://images.nowly.me/guides-screenshots/presence-creator/08-page-elements.png "Combine your words with page elements.")

The **First line** is required and the **Second line** is optional, with 128 characters at most. **Insert** adds an element at the cursor. For example, `Watching {title}` then `by {channel}`.

If an element used by the first line is missing from the page, **no activity is shown** for that page, unless a [condition](/guides/presence-creator-conditions) replaces that line.

## Large image, buttons and time

![Image choice, a Watch video button and the time shown setting](https://images.nowly.me/guides-screenshots/presence-creator/10-image-buttons.png "Set the large image, the buttons and the time.")

| Large image | Result |
| --- | --- |
| Logo | Your logo, selected by default |
| On the page | An image picked on the page |
| Address | Your own `https` address, which may contain `{variables}` |

If a value needed by the image is missing, the logo is used.

You can add up to **two buttons**, each with a name (32 characters at most) and a link: **Current page** (without the part after `?`), a link picked **On the page**, or a custom `https` address. A button is left out while a value it needs is missing. Users get a **Show buttons** setting, on by default.

Under **Time shown**, **Time spent** counts the time on the page. **Media progress** follows the first video or audio player of the page and falls back to time on the page without one. Discord always shows a time.

Then [test the page](/guides/presence-creator-test-troubleshooting).
