# Agent loop

`triageAgent(ticket)` in `server/src/triage/agent.js`. The model chooses which [tools](tools.md) to call.

## One step

1. One model call with the conversation so far (`llm.generateWithTools`, function calling mode `ANY`, so the reply is always tool calls).
2. The model's message is appended unchanged: it carries the thought signatures the next call needs.
3. Each requested tool runs, and all results go back in one message.

## Skills

The system prompt lists each [skill](skills.md) by name and description. The model loads instructions with `load_skill`, and is asked to do it in the first step together with other calls, because every step is a model call. `skills: []` removes both the list and the tool.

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

## Try it

```bash
npm run triage -- --case D8 --agent
```

The CLI prints each tool call, then the result.

## Live runs (gemini-3.5-flash configured)

| Date | Case | Result |
| --- | --- | --- |
| 2026-12-19 | D8 | Agent succeeded: lookup and search in step 1, submit in step 2. `needs_info`, as expected. 50s |
| 2026-12-19 | D1 | First model call aborted by the timeout on all 4 attempts. The fallback answered |
| 2026-12-20 | D1 | Agent succeeded with skills: `load_skill(exports)`, lookup and search in step 1, submit in step 2. `recommend`, as expected. 67s |

The cause of the D1 timeouts was never found. They did not repeat in the run of 2026-12-20.

Tests: `server/test/agent.test.js`, `server/test/fallback.test.js` (scripted model, no network).
