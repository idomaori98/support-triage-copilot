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

## Client

`lookupAccount(accountId)` in `server/src/mcp/client.js` starts the server, calls the tool and stops the server. It never throws for lookup problems:

| `outcome` | Meaning |
| --- | --- |
| `found` | `account` holds the record |
| `not_found` | The service answered: there is no such account |
| `timeout` | No answer within `config.mcp.timeoutMs` (5s), including server startup |
| `error` | The server could not start, or answered with something unexpected |

```bash
npm run lookup -- A104
```

Tests: `server/test/mcp-client.test.js` (starts the real server, no network).

How triage uses the result: [workflow.md](workflow.md).
