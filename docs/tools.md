# Agent tools

`server/src/triage/tools.js`. `TOOL_DECLARATIONS` is what the model sees; `createTools({ llm, store, lookup })` makes the tools of one run.

| Tool | Arguments | Returns to the model |
| --- | --- | --- |
| `search_knowledge_base` | `query` | `{ sections: [{ id, title, content }] }`, current sections only |
| `lookup_account` | `account_id` | `{ outcome: found, account }`, `{ outcome: not_found, note }`, or `timeout` / `error` with a note not to assume anything |
| `load_skill` | `name` | `{ skill, instructions }`, or `{ error }` with the available names. See [skills.md](skills.md) |
| `submit_triage` | the triage result schema | nothing: it ends the loop, which validates it |

## Rules

- `run(name, args)` never throws. An unknown tool, a bad argument or a failure comes back as `{ error }`.
- `tools.retrieved` and `tools.accountLookup` record what was actually seen in the run.
- All tools are read-only. No tool creates or approves a ticket.

The loop that uses these tools: [agent-loop.md](agent-loop.md).

Tests: `server/test/tools.test.js` (no network).
