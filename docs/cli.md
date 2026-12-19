# CLI

Runs one ticket through the baseline, or through RAG with `--rag`, and prints the result. Code: `server/src/cli/`.

```bash
npm run triage -- "My CSV upload fails with IMPORT_101."
```

```bash
npm run triage -- --case D4
```

```bash
npm run triage -- --case D4 --rag
```

`--agent` runs the [agent](agent-loop.md) with its RAG fallback and prints its steps.

```bash
npm run triage -- --case D8 --agent
```

`--case` loads only the `ticket` field of a case from `case-pack/eval/development-cases.json`. The expected answer is never passed on.

| Exit code | Meaning |
| --- | --- |
| 0 | Valid triage result printed |
| 1 | Triage failed (`retrieval_failed`, `llm_failed`, `quota_exceeded` or `invalid_output`) |
| 2 | Bad arguments |
