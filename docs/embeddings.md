# Embeddings and indexing

```bash
npm run index-kb
```

Loads the 24 knowledge-base sections, embeds them with Gemini and stores them in the Supabase table `kb_sections`. Run it after setting up the table and after any change to `case-pack/knowledge-base/`.

## How it works

`server/src/rag/index-kb.js`:

1. Computes a hash per section from the embedded text, the status, the embedding model and the dimensions.
2. Compares it with `content_hash` in the table.
3. Embeds only new or changed sections, in one batched call (`taskType: RETRIEVAL_DOCUMENT`, 768 dims), and upserts them.
4. Deletes rows whose section no longer exists.

The embedded text is document title + section title + content.

Running it twice in a row embeds nothing the second time.

## Code

- `server/src/llm/gemini.js`: `embed(texts, { taskType })`, with the same timeout and retries as generation.
- `server/src/rag/supabase.js`: the database operations.
- `server/src/cli/index-kb.js`: the command.
- Tests: `server/test/index-kb.test.js` (no network).
