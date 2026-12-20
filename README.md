# Support triage copilot

Takes one customer support ticket and returns a result a support engineer can act on: `recommend`, `needs_info` or `escalate`, with a summary, cited knowledge-base sections and either a reply or a question. An escalation produces a draft that becomes a ticket only when the engineer approves it.

Built for an AI course, on the fictional company data in `case-pack/`.

```
ticket ─► agent (chooses tools, step limit) ──► schema + citation checks ──► result
             │   search_knowledge_base ─► Supabase pgvector                    │
             │   lookup_account        ─► MCP server (read-only)               │ escalate
             └─ on failure: fixed RAG workflow                                  ▼
                                              pending draft ─► operator ─► ticket (SQLite)
```

## Setup

Needs Node.js 22+, a free [Google AI Studio](https://aistudio.google.com/apikey) key and a free [Supabase](https://supabase.com/dashboard) project.

```bash
npm install
```

```bash
cp .env.example .env
```

1. Fill `GEMINI_API_KEY`, `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in `.env` (git-ignored).
2. In the Supabase SQL Editor, run `supabase/migrations/001_kb_sections.sql` once.
3. Check the connections, then index the knowledge base:

```bash
npm run smoke
```

```bash
npm run index-kb
```

## Run

The web app needs two terminals, then http://localhost:5173.

```bash
npm run api
```

```bash
npm run web
```

From the terminal only (`--rag`, `--agent`, or neither for the baseline):

```bash
npm run triage -- --case D4 --rag
```

```bash
npm run drafts -- list
```

**Free-tier limit:** we were cut off at 20 generation requests per day. A baseline or RAG run uses 1 request (2 with a repair), an agent run about 2 to 5, or more if it falls back.

To try the web app with canned answers and no model requests, run `npm run api:mock` and `npm run web:mock`.

## Demo (three minutes)

Start with an empty tracker by pointing `TRACKER_DB` at a new file, in the terminal that runs the API:

```bash
TRACKER_DB=data/demo.db npm run api
```

**1. A grounded result.** In the web app, choose *RAG workflow*:

> I renewed our annual plan eight days ago. Can I request a refund?

Expected: `recommend`, citing `BILL-01` (current, 14 days), not the archived `BILL-00` (30 days). Open *How this was decided* to see what was retrieved.

**2. A failure.** The account service does not answer:

```bash
MOCK_LOOKUP_DELAY_MS=30000 npm run triage -- --case D1 --rag
```

Expected: the lookup times out after 5s and the result is `needs_info`: the app asks for the plan instead of guessing it.

**3. Approval.** In the web app:

> For A207, our scheduled export has been stuck for three hours. The job ID is J381.

Expected: `escalate` with a draft and 0 tickets. **Approve**: 1 ticket. **Approve again**: still 1.

Model answers vary between runs. The expected results above describe the course's intent and what we have seen.

## Evaluation

Baseline against RAG on the 8 development cases:

```bash
npm run eval -- --run first
```

Results land in `eval/results/first/`. See [docs/evaluation.md](docs/evaluation.md). First run (2026-12-20): correct status 4/8 for the baseline and 8/8 for RAG; median latency 12.8 s and 15.0 s.

## Tests

```bash
npm test
```

No network or API keys needed.

## Known limitations

- No login. The API listens on `127.0.0.1` and refuses other websites, but any local program can call it.
- Citation checks prove a section was retrieved, not that it supports the claim.
- The fixed workflow decides whether to look up an account with a keyword rule.
- Gemini latency on the free tier varies from seconds to minutes. The agent's first call for case D1 has timed out every time so far.
- A draft's ID includes its evidence IDs, so a rerun that cites differently creates a second draft.

## Documentation

One file per topic in [`docs/`](docs/), starting with [overview](docs/overview.md) and [architecture](docs/architecture.md). Feature status: [`features-index.yaml`](features-index.yaml).
