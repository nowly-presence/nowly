# Feature flags

Only extensions >= `FEATURE_FLAG_MIN_VERSION` read flags.

## Rules

- Public `GET /extension/flags` answers only `{ flags: { <id>: <percent> } }`. Never labels, notes or authors: the id must not say what the feature is.
- A flag the code asks for that does not exist, or any load failure, means hidden.
- The share is picked on the device with `flagEnabled` (`@nowly/shared/feature-flags`) from a per-install seed that never leaves the device. Raising the percent only adds people.
- Publish locks the flag at 100 (`PATCH` refuses it) and keeps it served. Delete it only after a release removed the wrapper, otherwise older versions hide the feature.
- Admin routes need `manage` or `API_SECRET_KEY` and are audited as `feature-flag.*`.
- A flag hides a feature, not its code.

## How to use in the extension

`useFlag("f_xxxxxxxx")` or `<Flag id="f_xxxxxxxx">` under `FeatureFlagsProvider`.
