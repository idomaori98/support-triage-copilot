# Web UI

React + Vite, in `web/`. It sends a ticket to `POST /api/triage` and shows the result.

With the real backend, in two terminals:

```bash
npm run api
```

```bash
npm run web
```

Then open http://localhost:5173.

## Without using the model quota

`npm run api:mock` (port 3002) and `npm run web:mock`. The API is real, the answers are canned: "stuck" escalates, "fail" errors, anything else recommends. Nothing is saved.

## Files

| File | Role |
| --- | --- |
| `web/src/App.jsx` | Ticket form, variant choice, waiting state |
| `web/src/Result.jsx` | Result, errors, fallback notice, draft fields |
| `web/src/api.js` | The request to the backend |
| `web/vite.config.js` | Forwards `/api` to the backend, so no CORS is needed |

Approve, reject, the ticket list and the agent trace are not shown yet.

Tests: `web/test/api.test.js`. The components have no automated tests and were checked by hand against the mock API.
