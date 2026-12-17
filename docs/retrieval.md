# Retrieval

`retrieve(query, { llm, store, topK, includeArchived })` in `server/src/rag/retrieve.js`.

1. Embeds the query with `taskType: RETRIEVAL_QUERY`.
2. Calls the SQL function `match_kb_sections` in Supabase.
3. Returns up to `topK` sections (default 5, `config.rag.topK`), best first, each with a `similarity` score.

Archived sections are excluded unless `includeArchived` is true. Triage never includes them: an archived policy scores almost as high as the current one (D7: 0.737 vs 0.740), and whether a policy is in force is known from `status`, so it is enforced in SQL instead of being left to the model.

Vector search always returns the nearest sections, even for a query unrelated to the knowledge base. A returned section is a candidate, not proof that the knowledge base covers the ticket.

## Try it

```bash
npm run search -- "My CSV upload fails with IMPORT_101."
```

Add `--archived` to include archived sections.

Tests: `server/test/retrieve.test.js` (no network).
