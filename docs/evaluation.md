# Evaluation: baseline vs RAG

```bash
npm run eval -- --run first
```

Runs the 8 development cases through both variants (same model, schema and account lookup). Code: `eval/`.

| Option | Meaning |
| --- | --- |
| `--run <name>` | Folder under `eval/results/` |
| `--limit <n>` | At most n new runs this time |
| `--cases D1,D4` | Only these cases |

The expected answers stay in the runner. The app receives the ticket text only.

## Free-tier quota

A full run needs at least 16 model requests. Each finished run is saved in `raw.json`, so running the command again continues. Failures of the service (`llm_failed`, `retrieval_failed`, `quota_exceeded`) are not saved and are retried next time. An `invalid_output` is the model's answer and counts as wrong. On `quota_exceeded` the run stops.

## Output

| File | Content |
| --- | --- |
| `raw.json` | Every saved outcome |
| `results.csv` | The course template |
| `summary.md` | Correct status, median latency and evidence retrieval per variant |
| `answers.md` | Each answer, for review |

## Human review

`supporting_evidence` (are the claims supported by the inputs?) cannot be checked by code. Write it in `eval/results/<name>/review.json` and run the command again:

```json
{ "D1:rag": { "supported": "yes", "notes": "" } }
```

Tests: `eval/test/eval.test.js` (fake triage, no network). ## First run (2026-12-20, `eval/results/first/`)

| Variant | Correct status | Median latency | Claims supported (yes / partly / no) |
| --- | --- | --- | --- |
| baseline | 4/8 | 12.8 s | 6 / 2 / 0 |
| rag | 8/8 | 15.0 s | 8 / 0 / 0 |

The support review was done by the AI coding assistant against the knowledge base, not by an independent person. These are 8 development cases, run once.
