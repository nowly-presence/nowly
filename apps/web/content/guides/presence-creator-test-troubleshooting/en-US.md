---
title: Test and troubleshoot
description: Use the live test, show the result on your Discord and fix missing elements or addresses in the Nowly presence creator (beta).
category: creator
order: 6
updated: 2026-11-28
related: presence-creator-pages, presence-creator-page-content, rich-presence-not-showing
---

Test every page on the real site before [sending your presence](/guides/presence-creator-submit).

> The creator is in **beta**. The screenshot shows Nowly's development preview in English with simulated data, not a live Discord connection.

## Run a live test

![Live test of a page with the Discord preview](https://images.nowly.me/guides-screenshots/presence-creator/12-live-test.png "The preview follows what the current tab shows.")

1. Open the page of the site in the current tab.
2. In the page editor, under **Live test**, choose **Test**.
3. The creator reads the tab about every 3 seconds and updates the preview.
4. Choose **Stop** when you are done.

Turn on **Show on my Discord** to see it on your profile. **Nowly Desktop** must be connected and sharing must not be paused. This only lasts during the test, then your usual activity returns. Your logo and icon are not sent during this test, because they are not online yet.

## What the test does not cover

- It tests only the page you are editing. It does not tell you whether a page higher in the list also matches.
- It does not show the status for [other pages of the site](/guides/presence-creator-pages).
- The preview may still appear when an element of the first line is missing. The published presence shows nothing in that case, unless a condition replaces that line.

## Warnings

| Message | What to do |
| --- | --- |
| The current tab doesn't match this page's address. | Check the address and the match type, or open the right page |
| {title} wasn't found on the page. | Open a page that has it, or select the element again |
| Open the site in the current tab first. | Make the site's tab the current one |
| Nowly can't reach this tab. Reload the page and try again. | Reload the page |
| Sharing is paused. Resume it to test on Discord. | Resume sharing |
| Nowly Desktop isn't connected. | Open Nowly Desktop and check the connection |

## Common problems

- **A tab was open before Nowly was installed or updated.** Reload it.
- **An element is no longer found.** It is located from the site's HTML. After a layout change, remove it and select it again.
- **An element cannot be picked.** Content inside an embedded frame (iframe) cannot be read. The tab title or link preview information may help.
- **The media progress is wrong.** Only the first video or audio player of the main page is read.
- **An image or link reads empty.** Select the image or link itself. Images must use `https`.
- **Nothing appears.** Check the first line and any [condition](/guides/presence-creator-conditions) that hides the activity.
- **Next step is disabled.** Fix the messages shown above the buttons.

If the creator works but Discord stays empty, follow the [Rich Presence troubleshooting guide](/guides/rich-presence-not-showing).
