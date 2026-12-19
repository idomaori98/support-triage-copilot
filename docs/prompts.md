# Prompts

Defined in `server/src/triage/prompts.js`.

- `SYSTEM_PROMPT`: role, status definitions, rules and writing style. Shared by all variants.
- `buildTicketPrompt(ticket)`: wraps the customer text in `<ticket>` tags, separating data from instructions.
- `buildTicketPrompt` also takes the account lookup result and puts it in `<account_lookup>` tags: see [workflow.md](workflow.md).
- `buildRagPrompt(ticket, sections, account)`: the retrieved sections in `<knowledge_base>` tags, a note that some may be irrelevant, then the ticket.

## Decisions

| Topic | Decision |
| --- | --- |
| Missing knowledge | Ask the customer for a detail, or escalate. Never guess. |
| `next_action`, `question` | Written to the customer, ready to send |
| `summary`, `follow_up_draft` | Written for internal use |
| Language | Always English, whatever the ticket language |
| Company policy | Never in the prompt. It arrives only through retrieval, so the baseline vs RAG comparison stays fair. A test checks this. |

## Known issues

Deliberately not fixed yet. Candidate for the "diagnose one failure, change one thing, rerun" task in stage 8.

- **Speculated cause in escalation drafts.** On D3 (baseline) the model wrote `reason: "Export job is stuck on the backend and requires internal system check."`. The ticket says nothing about the backend. `Never invent` does not cover inferred causes.
- Proposed change: add to the rules "Do not speculate about the cause of a problem. Describe only what the customer reported. In `follow_up_draft.reason`, state why this needs a human, not what you think went wrong."
