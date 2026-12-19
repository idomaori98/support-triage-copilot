# Validation and fallback

`server/src/triage/generate.js` turns a model call into a validated triage result. `baseline.js` uses it with the ticket text only.

## Outcomes

| What happened | Behavior | Returned |
| --- | --- | --- |
| Valid output | Return it | `{ ok: true, result, meta }` |
| Not JSON, or breaks the schema / status rules | One repair call that includes the rejected answer and the problems | `ok: true` if the repair is valid |
| Still invalid after the repair | Give up | `{ ok: false, error: { code: 'invalid_output', message, details }, meta }` |
| `LlmError` (after the client's own retries) | Give up, no repair | `{ ok: false, error: { code: 'llm_failed', message, details }, meta }` |
| Daily quota used up | Give up at once | `{ ok: false, error: { code: 'quota_exceeded', ... }, meta }` |
| Any other exception | Rethrown: it is a bug | |

`meta` is `{ repairs, latencyMs }`.

## Decision

A failure never produces a `status`. Mapping it to `needs_info` or `escalate` would blame the customer or create noise drafts, and could be scored as a correct answer in the evaluation.
