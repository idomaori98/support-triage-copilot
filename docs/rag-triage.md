# RAG triage

`triageRag(ticket)` in `server/src/triage/rag.js`. A fixed workflow:

1. Search the knowledge base with the ticket text (top 5, current sections only).
2. Build a prompt with the sections and the ticket (`buildRagPrompt`).
3. One model call through `generateTriage`, with the same system prompt, schema, validation and repair as the baseline.

The result's `meta.retrieved` lists the section IDs and similarity scores. `meta.latencyMs` includes the search.

If the search fails, the outcome is `{ ok: false, error: { code: 'retrieval_failed' } }` and the model is not called.

`evidence_ids` are checked against the retrieved sections: see [citation-validation.md](citation-validation.md).

Tests: `server/test/rag.test.js` (no network).
