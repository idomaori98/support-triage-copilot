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

## Approval

An escalation shows its draft with **Approve** and **Reject**. Below it: the ticket count, the tickets, and other drafts still waiting (for example ones created from the CLI). After every decision the screen rereads both lists from the server. **Approve again** stays available to show that the count does not grow.

## How this was decided

A collapsed section under each result, also under a failed one. For an agent run: each tool call, its result and whether the submission was accepted (including the agent's steps before a fallback). For `rag` and `baseline`: the account lookup and the retrieved sections with their similarity. `web/src/Trace.jsx`, text in `web/src/steps.js`.

The mock API invents its traces.

Tests: `web/test/api.test.js`, `web/test/steps.test.js`. The components have no automated tests and were checked by hand against the mock API.
