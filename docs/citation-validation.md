# Citation validation

`evidence_ids` are text written by the model, so the RAG variant checks them in code. Code: `server/src/rag/citations.js`, wired in `server/src/triage/rag.js`.

## Rules

- Every ID in `evidence_ids` and in `follow_up_draft.evidence_ids` must be one of the sections retrieved for this ticket. Retrieval returns current sections only, so an archived section cannot be cited.
- `recommend` must cite at least one section.

## When a rule fails

1. The problems are sent back to the model for one repair attempt (the same attempt that handles schema errors).
2. If the repaired answer still has invalid IDs, they are removed and listed in `meta.removedCitations`. The CLI prints a warning.
3. If the answer is not valid without them (a `recommend` with no evidence left), the outcome is `invalid_output`.

## Limits

This proves a cited section exists and was shown to the model. It does not prove the section supports what the answer says.

Tests: `server/test/citations.test.js` (no network).
