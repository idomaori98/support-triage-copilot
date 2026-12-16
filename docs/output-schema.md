# Output schema

Defined in `server/src/triage/schema.js` with zod. All variants (`baseline`, `rag`, `agent`) return this shape.

## Fields

| Field | Type | Description |
| --- | --- | --- |
| `status` | `recommend` \| `needs_info` \| `escalate` | The triage decision |
| `summary` | string | What the ticket is about |
| `evidence_ids` | string[] | Cited section IDs, e.g. `EXP-03#normal-window` |
| `account_id` | string \| null | Account ID, when known |
| `next_action` | string \| null | What the engineer can tell the customer |
| `question` | string \| null | The specific detail to ask for |
| `follow_up_draft` | object \| null | Proposed ticket: `title`, `summary`, `reason`, `evidence_ids`, `account_id`, `job_id`, `elapsed_time` |

## Status rules

| Status | Must have | Must not have |
| --- | --- | --- |
| `recommend` | `next_action` | `follow_up_draft` |
| `needs_info` | `question` | `follow_up_draft` |
| `escalate` | `follow_up_draft` | |

## Two schemas

- `TriageShape`: fields and types only. Exported as JSON Schema (`triageJsonSchema`) to send to the model.
- `TriageResult`: `TriageShape` plus the status rules. Used to validate model output in code.
