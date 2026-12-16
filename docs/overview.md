# Overview

Support Triage Copilot takes one customer support ticket and returns a result a support engineer can act on.

## Result statuses

| Status | Meaning |
| --- | --- |
| `recommend` | The available evidence supports a next step the engineer can share. |
| `needs_info` | A specific detail is missing. Ask for it before diagnosing. |
| `escalate` | The issue needs investigation. Prepare a follow-up draft for operator review. |

## Rules that hold everywhere

- Citations must point to sections that were actually retrieved.
- Archived documents (`BILL-00`) are not valid evidence for new tickets.
- A ticket is saved to the tracker only after an operator approves its draft.
- Approving the same draft twice creates one ticket.
- Customer text, source documents and model output cannot grant approval.

## Input data

Everything supplied by the course lives in `case-pack/` and is treated as read-only.
The `expected` fields in `case-pack/eval/development-cases.json` are for the evaluation runner only and must never reach the model.

## Progress

Per-feature status is tracked in [`features-index.yaml`](../features-index.yaml).
