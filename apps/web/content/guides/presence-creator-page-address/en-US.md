---
title: Use the page address in a status
description: Take a part of the page address, such as an identifier or a search term, as a page element and use it in texts, links and conditions in the Nowly presence creator (beta).
category: creator
order: 10
updated: 2026-12-03
related: presence-creator-clean-text, presence-creator-page-content, presence-creator-detail-vs-profile
---

Some information only appears in the address: a video identifier, a username, a search term. The creator can read it like any other [page element](/guides/presence-creator-page-content).

> The creator is in **beta**. Screenshots show Nowly's development preview in English with simulated data, not a live Discord connection.

## Take a part of the address

1. In **Page elements**, choose **Other information**, then **A part of the address**.
2. Choose **A part of the path** and the **Part number**, or **A ? parameter** and its **Parameter name**.
3. Give it a **Name**, then choose **Save**. **Found on the page** shows the value read on your open tab.

Take `https://site.com/watch/abc123?t=5`: part 1 is `watch`, part 2 is `abc123`, and the parameter `t` is `5`. A missing part gives an empty value, which counts as missing. You can reopen the element with its edit button to change the part.

![Part of the address sheet with the part number and the name](https://images.nowly.me/guides-screenshots/presence-creator/25-address-part-sheet.png "Part of the address sheet with the part number and the name.")

![Page elements list with the element read from the address](https://images.nowly.me/guides-screenshots/presence-creator/26-address-part-element.png "Page elements list with the element read from the address.")

## Add the full page address

1. In **Page elements**, choose **Other information**.
2. In **Hidden page information**, choose **Page address**.

![Hidden page information sheet](https://images.nowly.me/guides-screenshots/presence-creator/27-more-information-sheet.png "Hidden page information sheet.")

This element holds the full address, including the parts after `?` and `#`. That is different from the address of a detected page, which only compares the path and ignores what follows `?` (see [Tell a detail page from a profile](/guides/presence-creator-detail-vs-profile)).

The address is read on your device. It only reaches Discord if you put it in a text or a link, so only use what you are happy to show on your profile.

![Page elements list with the page address element](https://images.nowly.me/guides-screenshots/presence-creator/19-element-page-address.png "Page elements list with the page address element.")

## Read part of it

Choose the magic wand next to the element, then add blocks (see [Clean and split a text](/guides/presence-creator-clean-text)). Take `https://site.com/watch/abc123?t=5`:

- **Find the pattern** `/watch/([^/?#]+)` keeps `abc123`: the part in parentheses.
- Or **Keep what comes after** `/watch/`, then **Split at** `?` and keep the first part: also `abc123`.
- **Find the pattern** `[?&]t=(\d+)` keeps `5`, the value of the `t` parameter.

**Sample** starts with the address read when you picked the element. Type another address to try your blocks. A block that finds nothing gives an empty result, which counts as missing.

## Use the result

- In a text, write the element name in braces, such as `{videoId}`.
- In a button or image link, use a custom link starting with `https://`, such as `https://site.com/watch/{videoId}`. The button or image is skipped while the value is missing.
- In a [condition](/guides/presence-creator-conditions), choose the element under **Page element**, for example the address **contains** `/live/`.

Check the values with the [live test](/guides/presence-creator-test-troubleshooting) on a real page.
