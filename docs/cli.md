# CLI

Runs one ticket through the baseline and prints the result. Code: `server/src/cli/`.

```bash
npm run triage -- "My CSV upload fails with IMPORT_101."
```

```bash
npm run triage -- --case D4
```

`--case` loads only the `ticket` field of a case from `case-pack/eval/development-cases.json`. The expected answer is never passed on.

| Exit code | Meaning |
| --- | --- |
| 0 | Valid triage result printed |
| 1 | Triage failed (`llm_failed` or `invalid_output`) |
| 2 | Bad arguments |
