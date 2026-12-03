---
title: Change the status with conditions
description: If a page element matches a rule, change texts, images, buttons or hide the activity with the Nowly presence creator (beta).
category: creator
order: 5
updated: 2026-12-03
related: presence-creator-page-content, presence-creator-test-troubleshooting
---

A condition changes the status depending on what the page shows: another text for a live stream, a hidden button, or no activity at all. You need at least one [page element](/guides/presence-creator-page-content).

> The creator is in **beta**. The screenshot shows Nowly's development preview in English with simulated data, not a live Discord connection.

![Condition editor: if title contains lo-fi, change the second line](https://images.nowly.me/guides-screenshots/presence-creator/11-condition.png "If title contains lo-fi, change the second line.")

## Create a condition

1. In the page editor, find **Conditions** and choose **Add**.
2. Under **If**, choose the **Page element**, how to **Read the value as**, the comparison and, if needed, the value.
3. Under **Then**, choose **Add an action**.
4. Optionally turn on **Else** to act when the condition is false.
5. Choose **Done**.

To check several things at once, choose **Add a test** (4 tests at most). **Combine the tests** sets whether the rule needs **And** (every test is true) or **Or** (at least one is true). The choice applies to all the tests of the rule, and **Remove this test** deletes one.

![Condition with two tests joined by And](https://images.nowly.me/guides-screenshots/presence-creator/16-condition-and-or.png "Condition with two tests joined by And.")

The sentence under the rule checks it against the example value saved when you picked the element. Use the [live test](/guides/presence-creator-test-troubleshooting) to check the current page.

A part of the page address, such as an identifier, is also a page element: see [Use the page address in a status](/guides/presence-creator-page-address).

## Comparisons

| Read as | Available comparisons |
| --- | --- |
| Text | contains, does not contain, is, is not, starts with, ends with, matches the pattern, is empty, is not empty |
| Number | is greater than, is at least, is less than, is at most, equals, is different from, is between |
| Boolean | is on the page, is not on the page |

- Text comparisons ignore capital letters and surrounding spaces. The pattern is a regular expression, also case insensitive.
- A number keeps only digits, dots and minus signs: `1,284` reads 1284, but `1,5` reads 15 and `1.2K` reads 1.2.
- A missing element is empty text and is not a number. Negative comparisons such as **does not contain** or **is different from** are then true.
- A boolean only checks whether the element has a value.

## Actions

| Group | You can change |
| --- | --- |
| Texts | First line, second line, activity name, text shown over the large image |
| Images | Large image, small image (including your icon) |
| Activity | Activity type, time shown |
| Buttons | Hide a button, change its text or link |
| Presence | Hide the activity |

## Order and limits

Conditions are read from top to bottom, after the page's normal status. When two change the same thing, **the last one wins**. **Hide the presence** removes the activity whatever comes after.

A page can have 10 conditions, each branch 8 actions, and a compared value 128 characters. An incomplete condition, or one pointing to a removed element or button, blocks sending until you fix it.
