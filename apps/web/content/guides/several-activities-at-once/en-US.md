---
title: Show several activities on Discord at once
description: Why Discord shows one Nowly activity at a time, which presences can show together, and how to give a custom activity its own application.
category: discord
order: 20
updated: 2026-12-01
related: create-custom-discord-activity, control-what-discord-shows, rich-presence-not-showing, set-up-nowly
---

You watch a video while a game, a document or music is open: Discord can list more than one activity, as long as each comes from a different **Discord application**.

## What shows together

- Presences marked **Several activities** in the library have their own application. They show next to your other activities.
- The other presences share Nowly's application: only one of them shows, chosen by your **activity selection** setting (focused tab or priority order).
- Up to **five** activities show at once.

## What you need

- A recent version of the extension and of **Nowly Desktop**. With an older Nowly Desktop, a single activity shows under Nowly.
- The Discord desktop app, with activity sharing allowed.

## Turn it off

Activities from tabs in the background can show too. To keep a single activity, open **Settings** in the extension and switch off **Several activities at once**.

## Custom activities

A custom activity normally takes the place of the presences that use Nowly's application. Give it its own **Discord application ID** in the editor to show it next to them. If a presence uses the same ID, the custom activity replaces it.

To create an ID, follow the [Discord application ID documentation](https://docs.nowly.me/presence-development/discord-application). The ID is public: never share a client secret or a bot token.

## If only one activity shows

1. Check that the presences you opened are marked **Several activities**.
2. Check that **Several activities at once** is on.
3. Update Nowly Desktop, then restart it.
4. Follow the [troubleshooting guide](/guides/rich-presence-not-showing) if nothing shows at all.
