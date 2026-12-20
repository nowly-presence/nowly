# Changelog

Entries live in `content/<version>/<locale>.mdx`, one file per locale (all 11, same structure).

- Edit the entry of the version being prepared (`date: null` until released). Keep it updated with every user-facing change, without being asked.
- List what is new for users: features, then changes to features that already shipped in a previous version.
- A fix or tweak to something introduced in the same unreleased version is never listed: nobody ever saw the old behaviour. It only changes the line describing the feature.
- A fix or change to something released in an earlier version is listed under its own area.
- Group a big new feature under its own `##` heading and list what it can do. Cite two or three examples (tools, options) and end with "and more" instead of listing everything.
- Describe what users can do, in plain words. No internal names except tool names worth citing, no staff-only features (see the root `AGENTS.md`).
- Same text in all locales: translate, never leave English. No em dashes or en dashes.
