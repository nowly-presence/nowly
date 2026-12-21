---
title: Add the pages of a site
description: Match page addresses, order them, handle browsing and choose the activity type in the Nowly presence creator (beta).
category: creator
order: 3
updated: 2026-12-03
related: presence-creator-page-content, presence-creator-test-troubleshooting, create-presence-without-code, presence-creator-page-address
---

A presence shows something different on each kind of page: a video, a search, a profile. In the **Detected pages** step, you describe at least one page, and up to 100.

> The creator is in **beta**. Screenshots show Nowly's development preview in English with simulated data, not a live Discord connection.

![Detected pages step listing the Video and Search pages with the browsing option](https://images.nowly.me/guides-screenshots/presence-creator/06-pages-list.png "Your pages, in the order in which they are tried.")

## Add a page

Choose **Add a page**, then give it a name (40 characters at most), an address and an activity type.

![Top of the page editor with the name Video, the address /watch and the activity type](https://images.nowly.me/guides-screenshots/presence-creator/07-page-address.png "Set the page name, its address and the activity type.")

The address is the part after the domain, such as `/watch`. The part after `?` is not compared.

| Match type | The page applies when the address |
| --- | --- |
| Starts with | begins with your text |
| Is exactly | is your text, with or without a final `/` |
| Contains | includes your text anywhere |
| Regular expression | matches your regular expression, ignoring capital letters |
| Every page | is any address of the site |

`/movie/` with **Starts with** matches `/movie/42` and every page under it. To tell `/user/42` from `/user/42/posts`, put the more specific page first: Nowly uses the first page that matches. The part that changes, such as the `42`, is not written in the address: take it as a page element (see [Tell a detail page from a profile](/guides/presence-creator-detail-vs-profile)). Use **Regular expression** only for a shape the other types cannot describe. An invalid expression blocks sending until you fix it. More in [Match page addresses](/guides/presence-creator-page-address).

- **Add an address** lets one page cover up to 10 addresses with the same match type, such as `/movie/` and `/tv/`. Any of them is enough.
- **Use the current tab address** fills in the field from your open tab. The tab must be on the first website of your list. With **Starts with**, it keeps the start of the address before the first part that looks like an identifier, such as a number, and adds that part as a page element.
- If you paste a full address, only its path is kept. An address from another site is reported.

![Address field with Starts with and /video/](https://images.nowly.me/guides-screenshots/presence-creator/24-page-address-start.png "Address field with Starts with and /video/.")

## Order the pages

Nowly tries the pages from top to bottom and uses the **first one that matches**. Drag them so that the most specific come first. A page with an empty address, or set to **Every page**, matches everything: it must be last.

## Other pages of the site

Turn on **Other pages of the site** to show the presence name with a "Browsing" line on pages that match none of yours. People who install the presence get a **Show browsing activity** setting, which is **off by default**.

## Activity type

| Type | Suited to |
| --- | --- |
| Watching | Videos, shows and streams |
| Listening | Music, podcasts and radio |
| Playing | Games and everything else |
| Competing | Matches and tournaments |

## Save or cancel

Changes to a page are kept aside until you confirm them. **Save, and next step** saves and moves on to **Review and send**; use **Back** to return to your pages. **Cancel** discards the changes. If you leave another way, the creator asks whether to **Save** or **Discard** them.

The save button stays disabled while the page has a problem, for example an empty first line. Next, [choose what Discord shows](/guides/presence-creator-page-content).
