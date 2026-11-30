---
title: Send, follow the review and manage drafts
description: Send a presence for review, understand each status, and sync, export or delete drafts in the Nowly presence creator (beta).
category: creator
order: 7
updated: 2026-11-28
related: create-presence-without-code, presence-creator-test-troubleshooting
---

When every step is complete, send your presence to the Nowly team for review.

> The creator is in **beta**. Screenshots show Nowly's development preview in English with simulated data, not a real submission or Discord connection.

## Connect your account

Sending requires a Nowly account, signed in with Discord only, and the permission to publish.

1. In **Review and send**, find the **Sign in to submit** or **Allow publishing** card and choose **Continue with Discord**.
2. On account.nowly.me, sign in if asked, then choose **Connect the extension**.
3. Return to the extension.

Your account name and Discord account are shown as the author of the presence.

## Send it

![Review and send step with the summary](https://images.nowly.me/guides-screenshots/presence-creator/13-review.png "The summary lists what is complete and what needs fixing.")

The summary shows each step. **Send for review** stays disabled while problems remain. An account can send at most **5 times per hour**.

> Sending is meant to publish. Images, texts, page definitions, example values and your author name are sent to Nowly. If the presence is added, its code, texts, images and author name end up in a public repository.

## Follow the review

![Submission status timeline after sending](https://images.nowly.me/guides-screenshots/presence-creator/14-submission-status.png "Follow the status from the review step.")

| Status | Meaning |
| --- | --- |
| Draft | Not sent yet |
| Awaiting review | Waiting for the Nowly team |
| Changes requested | Edit the presence and send it again |
| Approved | Accepted, not added yet |
| Being added | Being added through a pull request on the presences repository |
| Published | Available in the library |
| Declined | Not accepted; you can edit and send again |

**Refresh status** updates a pending status. Reviewer comments, general or about a specific field, appear in the review step and on account.nowly.me under **Your creations**, with the history.

After **Changes requested** or **Declined**, edit the draft: **Send again** is enabled once something has changed. You cannot send another version while it is awaiting review, approved or being added. Only one open submission can exist per presence name, and presences not made with the creator cannot be edited with it.

## After publication

Anyone can install your presence from the library. Sending an update of a published presence from the creator is **not possible yet**, even if you can open and edit the draft. Ask on the [Nowly Discord server](https://discord.gg/MnZap7czgB).

## Manage your drafts

![Create tab with drafts and the Import a draft row](https://images.nowly.me/guides-screenshots/presence-creator/15-draft-list.png "Drafts are grouped by progress.")

Drafts are saved in your browser and grouped under **To finish**, **In review**, **Published** and **Declined**.

- **Sync**: with the publishing permission, drafts follow your account across devices. The latest change wins. The account keeps up to 20 drafts of about 3 MB each.
- **Export and import**: **Export the draft** downloads a JSON file. **Import a draft** reads a file of up to 8 MB and creates a new draft with no submission status.
- **Delete**: only a draft that was never sent can be deleted. This is permanent, and with sync it is also deleted from your account.

Exporting or deleting your Nowly account also covers your submissions.

## For developers

In the review step, **Generated files** shows the generated code. Once no problem remains, **Download (.zip)** downloads the source files and images. This archive holds source code: you cannot install it in the extension as it is.
