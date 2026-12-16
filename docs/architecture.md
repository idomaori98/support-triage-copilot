# Architecture

This is the target design. What is already built is tracked in [`features-index.yaml`](../features-index.yaml). Currently only the skeleton, config and smoke test exist.

## Components

| Component | Location | Technology | Responsibility |
| --- | --- | --- | --- |
| Backend | `server/` | Node 22, ESM, Express | Triage, RAG, agent loop, tracker, API |
| LLM and embeddings | external | Gemini via `@google/genai` | Generation, tool calling, embeddings (768 dims) |
| Vector DB | external | Supabase (Postgres + pgvector) | Stores and searches knowledge-base sections |
| Account lookup | `mcp-server/` | MCP over stdio | Read-only tool over `case-pack/mock/accounts.json` |
| Tracker and memory | `server/` | SQLite | Drafts, approved tickets, per-account history |
| Operator UI | `web/` | React + Vite | Submit tickets, inspect traces, approve or reject |

## Triage variants

- `baseline`: ticket text to the model, no retrieval.
- `rag`: fixed workflow. Retrieve sections, look up the account when needed, one model call.
- `agent`: default. The model chooses tools in a loop with a step limit. Falls back to `rag` on failure.

## Request flow (`agent`)

1. The model receives the ticket and the tool definitions.
2. It calls `search_knowledge_base` and/or `lookup_account`; the backend runs the tool and returns the result.
3. It finishes with `submit_triage`. The backend validates the schema and the citations.
4. If the status is `escalate`, a pending draft is stored.
5. An operator approves or rejects the draft. Only approval creates a ticket.
