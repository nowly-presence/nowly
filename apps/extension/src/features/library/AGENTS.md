# Library

## How to

- Add a sort: `LibrarySort` and its comparator in `filterCatalog`, the option in `library-results-section.tsx`, a `library.sort*` key in every locale.

## Rules

- Keep filtering, sorting and pagination pure in `library-catalog.ts`.
- "New" uses the API's `addedAt` only, never install dates.
- The category choice lives in `useNav().libraryCategory`. Category icons take their colour from `.category-<id>` in `ui/tokens.css`.
