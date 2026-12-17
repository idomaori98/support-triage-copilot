# MCP account lookup

A separate process that exposes customer accounts over the Model Context Protocol (stdio transport). Code: `mcp-server/`.

## Tool

`lookup_account({ account_id })`, read-only, backed by `case-pack/mock/accounts.json`. The result is JSON in a text content block:

| Case | Result |
| --- | --- |
| Known ID | `{ "found": true, "account": { "account_id", "workspace", "plan", "scheduled_exports_enabled" } }` |
| Unknown ID | `{ "found": false, "account_id": "A999" }` (a normal answer, not a tool error) |

## Files

- `src/server.js`: the server and its tool.
- `src/index.js`: entry point, connects the server to stdio. Never log to stdout here, it carries the protocol.
- `src/demo.js`: minimal client for trying it by hand.
- `test/server.test.js`: talks to the server over an in-memory transport.

Set `MOCK_LOOKUP_DELAY_MS` to make the lookup answer slowly (for timeout handling).

## Try it

```bash
npm run mcp-demo -- A104
```

Not connected to triage yet.
