# Agent loop

`triageAgent(ticket)` in `server/src/triage/agent.js`. The model chooses which [tools](tools.md) to call.

## One step

1. One model call with the conversation so far (`llm.generateWithTools`, function calling mode `ANY`, so the reply is always tool calls).
2. The model's message is appended unchanged: it carries the thought signatures the next call needs.
3. Each requested tool runs, and all results go back in one message.

## How it ends

| What happens | Outcome |
| --- | --- |
| Valid `submit_triage` (schema and citations) | `ok: true` |
| Invalid `submit_triage` | Problems are sent back once |
| Second invalid submit | `invalid_output` |
| `config.agent.maxSteps` (5) reached. On the last step only `submit_triage` is allowed | `step_limit` |
| Model call fails | `llm_failed` or `quota_exceeded` |

A result may cite only sections returned by searches in earlier steps.

`meta` holds `steps`, `repairs`, `latencyMs`, `retrieved`, `accountLookup` and `trace` (each tool call with its arguments and response).

## Fallback

`triageWithFallback(ticket)` runs the agent. If it fails, the [RAG workflow](rag-triage.md) answers instead.

- `meta.variant`: `agent` or `rag`, whichever answered.
- `meta.fallback`: the agent's error, step count and trace.
- No fallback on `quota_exceeded`: the workflow would fail too.
- The workflow starts over: it does its own search and account lookup.

A fallback run costs the agent's model calls plus the workflow's.

The CLI does not run the agent yet. It has not been run against the real model.

Tests: `server/test/agent.test.js`, `server/test/fallback.test.js` (scripted model, no network).
