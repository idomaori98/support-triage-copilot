# HTTP API

`server/src/api/`: `app.js` defines the routes, `server.js` starts them.

```bash
npm run api
```

Listens on `http://127.0.0.1:3001` (`PORT` changes the port).

## Endpoints

| Method and path | Body | Returns |
| --- | --- | --- |
| `GET /api/health` | | `{ ok: true }` |
| `POST /api/triage` | `{ ticket, variant? }` | `{ ok, result, meta, draft }` |
| `GET /api/drafts` | | `{ ok, drafts }` |
| `GET /api/drafts/:id` | | `{ ok, draft }` |
| `POST /api/drafts/:id/approve` | none | `{ ok, ticket }`. Again: the same ticket |
| `POST /api/drafts/:id/reject` | none | `{ ok, draft }` |
| `GET /api/tickets` | | `{ ok, tickets }` |

Every `POST` needs `content-type: application/json`, also without a body.

- `ticket`: 1 to 5000 characters.
- `variant`: `agent` (default, with RAG fallback), `rag` or `baseline`.
- `meta`: what happened in the run (timing, retrieved sections, account lookup, agent trace, fallback).
- `draft`: the pending draft when the status is `escalate`, otherwise `null`. Calling this never creates a ticket.

## Errors

`{ ok: false, error: { code, message, details } }`, plus `meta` when triage ran.

| Status | When |
| --- | --- |
| 400 / 413 | Bad or oversized request |
| 403 / 415 | Refused by the protection below |
| 404 | Unknown path or draft |
| 409 | `already_rejected`, `already_approved` |
| 429 | `quota_exceeded` |
| 502 | Triage failed: `llm_failed`, `retrieval_failed`, `invalid_output`, `step_limit` |
| 500 | Unexpected error. Details are logged, not returned |

A request stays open while the model works, which can take minutes.

## Protection

There is no login. `server/src/api/guard.js` keeps other websites open in the operator's browser away:

- The server listens on `127.0.0.1` only.
- The `Host` header must be local (against DNS rebinding).
- An `Origin` header, if sent, must be local.
- `POST` must be JSON, which a browser will not send cross-site without permission. No CORS headers are sent.

This does not protect against other programs or users on the same computer.

Tests: `server/test/api.test.js`, `server/test/api-drafts.test.js` (fake triage, in-memory tracker, no network).
