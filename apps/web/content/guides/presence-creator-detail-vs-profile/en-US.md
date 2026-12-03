---
title: Tell a detail page from a profile
description: Tell /movie/42 from /user/42/posts with the start of the address and address elements, use regular expressions, and combine tests with And and Or in the Nowly presence creator (beta).
category: creator
order: 8
updated: 2026-12-03
related: presence-creator-pages, presence-creator-conditions, presence-creator-test-troubleshooting
---

A site often has addresses that look alike: a video at `/watch/42`, a profile at `/user/42` and the list of its posts at `/user/42/posts`. Give each kind of page its own entry so that Discord shows the right status.

> The creator is in **beta**. Nowly's development preview is shown in English with simulated data, not a live Discord connection.

## Keep the part that changes as an element

Write only the fixed start of the address, then take the part that changes as a page element. In **Detected pages**, open a page, keep **Starts with** and write `/movie/` in **Address**. The `42` is not part of the address.

1. In **Page elements**, choose **Other information**, then **A part of the address**.
2. Choose **A part of the path** and the **Part number**: in `/movie/42`, part 1 is `movie` and part 2 is `42`. For `?id=42`, choose **A ? parameter** and write `id` under **Parameter name**.
3. Give it a **Name**, such as `id`, then choose **Save**.

![Part of the address sheet with the part number and the name](https://images.nowly.me/guides-screenshots/presence-creator/25-address-part-sheet.png "Part of the address sheet with the part number and the name.")

Use `{id}` in a text or a link, or pick the element in a [condition](/guides/presence-creator-conditions).

![Page elements list with the element read from the address](https://images.nowly.me/guides-screenshots/presence-creator/26-address-part-element.png "Page elements list with the element read from the address.")

To tell similar pages apart, give each kind its own page:

| Page | Match type | Address |
| --- | --- | --- |
| Posts of a user | **Contains** | `/posts` |
| Profile | **Starts with** | `/user/` |
| Movie | **Starts with** | `/movie/` |

- Nowly uses the first page that matches, so put the posts page above the profile page.
- **Use the current tab address** fills in the field from your open tab. It keeps the start of the address before the first part that looks like an identifier (a number or a long code) and adds an `id` element for it. A readable part such as `/user/alice` stays in the address, so check the result.
- Pages made with the older pattern syntax (`/movie/[id]`) keep working and keep their match type.

![Address field with Starts with and /video/](https://images.nowly.me/guides-screenshots/presence-creator/24-page-address-start.png "Address field with Starts with and /video/.")

## Use a regular expression

For a shape that the start of the address cannot describe, set **Match type** to **Regular expression**. It is tested on the address without the part after `?`, and capital letters are ignored. It is not anchored: start it with `^` and end it with `$` to match the whole address.

For example, `^/(movie|tv)/\d+$` matches `/movie/42` and `/tv/7` but not `/movie/inception`. An invalid expression is reported until you fix it.

![Match type Regular expression with an address](https://images.nowly.me/guides-screenshots/presence-creator/18-page-address-regex.png "Match type Regular expression with an address.")

To cover several shapes with one page, **Add an address** instead: up to 10 addresses with the same match type, and any of them is enough.

## Order the pages

Nowly uses the first page that matches. Put the most specific pages at the top and the broad ones last, as explained in [Add the pages of a site](/guides/presence-creator-pages).

## Combine tests with And and Or

Sometimes the address is not enough, for example when a live stream and a replay share one address. Add a [condition](/guides/presence-creator-conditions) to the page:

1. Under **Conditions**, choose **Add**.
2. Under **If**, choose a **Page element**, the **Condition** and the value, such as the title **contains** `live`.
3. Choose **Add a test** to add another test, such as the page address **matches the pattern** `/live/`.
4. From the second test on, **Combine the tests** offers **And** (every test must be true) and **Or** (one is enough).
5. Under **Then**, choose **Add an action**, then **Done**.

- One choice applies to all the tests, there are no groups. A condition holds up to 4 tests. To mix And and Or, write two conditions: the last one that changes a thing wins.
- If a test points to a removed element or has an invalid value, the whole condition does nothing and is reported.

Finish with the [live test](/guides/presence-creator-test-troubleshooting) on a real page of each kind.
