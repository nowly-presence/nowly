---
title: Create a Discord presence without coding
description: Use the Nowly presence creator (beta) to show a website on Discord: what you need, the six steps and a first walkthrough, with no code.
category: creator
order: 1
updated: 2026-11-28
related: presence-creator-identity, presence-creator-pages, presence-creator-submit, create-your-first-presence
---

A presence tells Nowly what to show on Discord while you use a website. With the presence creator, you build one from the extension: you add images and texts, then click on the page to pick what Discord should display. Nowly generates the code for you.

> The presence creator is in **beta**: some screens and rules may still change. Screenshots show Nowly's development preview in English with simulated data. They illustrate the extension interface, not a live Discord connection.

## Before you start

- Use Nowly **2.6.0 or later** on a desktop browser: Chrome, another Chromium browser or Firefox. Firefox for mobile cannot run the extension.
- No account is needed to create and edit drafts. [Sending your presence](/guides/presence-creator-submit) requires a Nowly account, signed in with Discord.
- To test on your own profile, open **Nowly Desktop** and the Discord desktop app. New to Nowly? Follow [Set up Nowly](/guides/set-up-nowly).
- Pick a website that is not in the library yet: two presences cannot share a name.

## Open the creator

![Create tab with the welcome card and the New presence button](https://images.nowly.me/guides-screenshots/presence-creator/01-create-tab.png "Start from the Create tab with New presence.")

1. Open Nowly's side panel, then the **Create** tab. The screen is titled **Create a presence**, with a **Beta** badge.
2. Choose **New presence**.

When a library search returns nothing, the **Create the presence** button also leads there. If you do not see the tab, check **Settings**, **Navigation**: it can be hidden.

## The six steps

| Step | What you do | Guide |
| --- | --- | --- |
| Visuals | Add a banner, a logo and an icon | [Images and identity](/guides/presence-creator-identity) |
| Identity | Name the service, its websites, colour and category | [Images and identity](/guides/presence-creator-identity) |
| Language | Choose your writing language and how to translate | [Languages](/guides/presence-creator-identity) |
| Descriptions | Describe the presence for the library | [Descriptions](/guides/presence-creator-identity) |
| Detected pages | Say which pages count and what Discord shows | [Pages](/guides/presence-creator-pages) |
| Review and send | Check everything, then send it | [Review](/guides/presence-creator-submit) |

## A first walkthrough

Take a video site. Replace the example values with yours.

1. Add the three images and confirm that you may use the banner.
2. Enter the service name and its domain, such as `example-tube.com`.
3. Keep **Translate automatically** to write in one language only.
4. Write a short description and at least one feature.
5. Choose **Add a page**, name it Video and enter the address `/watch`.
6. Open a video in the current tab, choose **Select**, click the title and name it `title`. [Page content](/guides/presence-creator-page-content) explains this step.
7. Write `Watching {title}` as the first line.
8. Under **Live test**, choose **Test** to [check the result](/guides/presence-creator-test-troubleshooting).

## Move between steps

**Next step** stays disabled while the current step has a problem: the message above the buttons says what to fix. The step selector at the top opens **Jump to**, where you can reach any step or page. **Continue later** leaves the creator. Your draft is saved in the browser as you go; page changes are saved when you confirm them.

You can later change the status depending on the page with [conditions](/guides/presence-creator-conditions). If you prefer to write code, see [Create your first Nowly presence](/guides/create-your-first-presence).
