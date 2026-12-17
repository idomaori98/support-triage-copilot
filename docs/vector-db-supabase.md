# Vector DB (Supabase + pgvector)

Schema: `supabase/migrations/001_kb_sections.sql`. Run it once in the Supabase SQL Editor. It is safe to run again.

## Objects

- Table `kb_sections`: one row per knowledge-base section, with its metadata, a `content_hash` and a 768-dim `embedding`.
- Function `match_kb_sections(query_embedding, match_count = 5, include_archived = false)`: returns the closest sections with a `similarity` score (`1 - cosine distance`), best first. Archived sections are excluded unless requested.

## Access

Row level security is on with no policies, and `anon` / `authenticated` have no privileges. Only the server, using the secret key (`service_role`), can read or search.

## No vector index

With 24 rows Postgres compares against every row, which is exact and fast. An HNSW index would only be worth adding with many thousands of rows.
