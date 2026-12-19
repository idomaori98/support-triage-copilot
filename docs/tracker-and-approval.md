# Tracker and approval

`server/src/tracker/tracker.js`: follow-up drafts and approved tickets in SQLite (`data/tracker.db`, git-ignored).

| Call | Effect |
| --- | --- |
| `saveDraft(ticketText, draft)` | Stores a pending draft. The same draft again changes nothing, including its status |
| `approve(draftId)` | Creates the ticket. Again: returns the same ticket |
| `reject(draftId)` | No ticket |
| `getDraft(draftId)`, `listTickets()` | Read |

Errors are `TrackerError` with `code`: `not_found`, `already_rejected`, `already_approved`.

## Stable draft ID

A hash of the ticket text (spacing and case ignored), account ID, job ID and evidence IDs. Title, summary and reason are left out because the model words them differently each run.

Limit: if another run of the same ticket cites different evidence or extracts different IDs, it becomes a different draft.

## No duplicates

`tickets.draft_id` is unique in the database, so a second ticket for a draft cannot be inserted.

## Approval

Only `approve` creates a ticket, and it is meant to be called only by an operator action (OPS-01#approval). `proposeFollowUp` in `server/src/tracker/intake.js` is the only link from triage to the tracker: an `escalate` result is saved as a pending draft. It cannot approve.

## Operator commands

```bash
npm run triage -- --case D3 --rag
```

```bash
npm run drafts -- list
```

`drafts` also takes `tickets`, `approve <draft-id>` and `reject <draft-id>`. Set `TRACKER_DB` to use another database file, for example an empty one for a demo.

## Prompt injection

Text in a ticket that claims to be approved can at most lead to a pending draft: the model has no tool that writes to the tracker, extra fields such as `approved` are dropped by the schema, and only the operator command approves. `server/test/intake.test.js` scripts a model that fully obeys the injected text and checks that no ticket exists.

Tests: `server/test/intake.test.js` and `server/test/tracker.test.js`, the latter with the four D3 checks, each on an empty directory.
