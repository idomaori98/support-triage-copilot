# HTTP API

`server/src/api/`: `app.js` defines the routes, `server.js` starts them.

```bash
npm run api
```

Listens on `http://127.0.0.1:3001` (`PORT` changes the port). Local only: there is no login.

## Endpoints

| Method and path | Body | Returns |
| --- | --- | --- |
| `GET /api/health` | | `{ ok: true }` |
| `POST /api/triage` | `{ ticket, variant? }` | `{ ok, result, meta, draft }` |

- `ticket`: 1 to 5000 characters.
- `variant`: `agent` (default, with RAG fallback), `rag` or `baseline`.
- `meta`: what happened in the run (timing, retrieved sections, account lookup, agent trace, fallback).
- `draft`: the pending draft when the status is `escalate`, otherwise `null`. Calling this never creates a ticket.

## Errors

`{ ok: false, error: { code, message, details } }`, plus `meta` when triage ran.

| Status | When |
| --- | --- |
| 400 / 413 | Bad or oversized request |
| 404 | Unknown path |
| 429 | `quota_exceeded` |
| 502 | Triage failed: `llm_failed`, `retrieval_failed`, `invalid_output`, `step_limit` |
| 500 | Unexpected error. Details are logged, not returned |

A request stays open while the model works, which can take minutes.

Draft approval endpoints are not written yet.

Tests: `server/test/api.test.js` (fake triage, in-memory tracker, no network).
