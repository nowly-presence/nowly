---
title: Images, identity, languages and descriptions
description: Image sizes, name and domain rules, automatic or manual translation and description limits in the Nowly presence creator (beta).
category: creator
order: 2
updated: 2026-11-28
related: create-presence-without-code, presence-creator-pages
---

The first four steps of the [presence creator](/guides/create-presence-without-code) set how your presence looks in the library and on Discord.

> The creator is in **beta**. Screenshots show Nowly's development preview in English with simulated data, not a live Discord connection.

## Visuals

![Visuals step with a banner, a logo and an icon added](https://images.nowly.me/guides-screenshots/presence-creator/02-visuals.png "Add the Banner, Logo and Icon in the Visuals step.")

| Image | Final size | Rules |
| --- | --- | --- |
| Banner | 1920 x 1080, JPG | Cropped to fill the frame |
| Logo | 300 x 300, PNG | With its background, cropped to fill the square |
| Icon | 128 x 128, PNG | Transparent background, fitted inside the square |

You can import PNG, JPEG, WebP or SVG files of up to **12 MB** each. Nowly resizes them. If an image had to be enlarged, a warning tells you it may look blurry. An icon with opaque edges is refused.

You must also tick the box confirming that the banner is royalty free or provided by the service, and that you may use it.

## Identity

![Identity step filled in with Example Tube, example-tube.com, a colour and a category](https://images.nowly.me/guides-screenshots/presence-creator/03-identity.png "Name the service, its websites, its main colour and its category.")

- **Service name**: 1 to 40 characters. Letters, digits, spaces and `. + ! & ' -` are allowed, and it must start with a letter or a digit. The name must not already be used by a presence in the library.
- **Websites**: add at least one domain, without `https://` or `www`. Subdomains are included. Up to 10 domains are accepted.
- **Main colour**: suggested from your logo, and you can change it.
- **Category**: Streaming, Music, Video, Social, Gaming, Tools, AI, Learning, Creator or Other.

You do not enter an author: your account is shown as the author when you send the presence.

## Language

![Language step with the writing language and the translation choice](https://images.nowly.me/guides-screenshots/presence-creator/04-language.png "Choose the writing language, then how the other languages are produced.")

The **Writing language** is detected from your browser. Then choose one option:

- **Translate automatically**: you write only in that language. Nowly translates it into all the site languages before publication, using Microsoft Azure AI Translator. Names in braces such as `{title}` are preserved. If a translation is too long, a button label keeps the original text and other texts are cut at a word.
- **Translate it myself**: you choose the languages and write each one. English is required. Language tabs then appear on the description and page texts.

## Descriptions

![Descriptions step with the short description, long description and features](https://images.nowly.me/guides-screenshots/presence-creator/05-descriptions.png "Describe what people will see before installing the presence.")

| Field | Required | Limit |
| --- | --- | --- |
| Short description | Yes | 120 characters |
| Long description | No | 600 characters |
| Features | At least one | Up to 5, 80 characters each |

With manual translation, fill in the required fields in every chosen language. Say concretely what appears on Discord.

Next: [add the pages of the site](/guides/presence-creator-pages).
