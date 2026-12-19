# MCP relay

Remote MCP endpoint (`POST /mcp`, Streamable HTTP, JSON replies only) that forwards tool calls to the user's own extension.

- Two kinds of caller, two scopes: the AI client uses an `mcp` token on `/mcp`; the extension uses its `sync` token on `/mcp/relay/*`. Never accept one scope for the other, and key every channel by `accountOf(c).userId` only.
- Privacy: tool inputs and results (page outlines, drafts) transit memory only. Never store, log or trace them, in the database, in error messages or in telemetry.
- The extension long-polls `/relay/poll` (25 s; a poll that uploads the catalog answers at once) and answers with `/relay/result`. State is in memory per instance: one API instance, or sticky routing on the user, until a shared bus exists.
- Scopes the user grants (list, edit, page) are enforced in the extension at call time, never here.
- `tools/list` serves the catalog the extension last uploaded in a poll (per user, never shared between users).
- Tests build their own relay with `createRelay` and short timeouts; the singleton `relay` is only for routes.
