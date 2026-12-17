# Legal documents

## Rules

- Compare each document by its own date; any change needs a new confirmation. Reject confirmations for dates that changed while the dialog was open.
- Receipts and dates live only in `chrome.storage.local.legalDocuments`, never synced. No bundled fallback: a fresh install needs one successful fetch.
- Stop broadcasting, resuming and image uploads while a confirmation is pending.
- The dialog cannot be dismissed (Escape records nothing). Its footer holds only the confirm button and the optional analytics note.
- Neither choice enables analytics.
- Show the error screen only when nothing usable is known. A failed re-check with cached dates never blocks.
- Preview: `?legal=first`, `?legal=update`, `?legal=offline`. Final screenshots come from the built extension.
