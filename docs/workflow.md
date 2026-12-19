# Fixed workflow

The `baseline` and `rag` variants run the same steps in the same order. The code decides what happens, the model is called once at the end.

1. **Account lookup**, if needed. `server/src/triage/account-context.js` looks up the account when the ticket contains an ID like `A104` and a plan-related word (plan, disabled, lost, switched, ...).
2. **Search** the knowledge base (`rag` only, in parallel with step 1).
3. **One model call** with the ticket, the lookup result and, for `rag`, the retrieved sections.
4. **Validation** of the schema and, for `rag`, of the citations.

Both variants get the same lookup context, as the assignment requires for the comparison.

## What the model is told about the account

| Lookup outcome | In the prompt |
| --- | --- |
| no lookup | nothing |
| `found` | the account record |
| `not_found` | no account with this ID exists, it may be mistyped |
| `timeout`, `error` | the lookup is unavailable, do not assume the account exists or what its plan is |

The outcome is also returned in `meta.accountLookup`.

## Limits

Deciding whether to look up is a keyword rule. A ticket that depends on the plan but is phrased differently gets no lookup. The agent variant (stage 5) lets the model make this decision.

Tests: `server/test/account-context.test.js` (no network).
