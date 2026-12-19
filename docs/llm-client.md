# LLM client

`server/src/llm/gemini.js` is the only place that calls Gemini for generation.

## Usage

```js
const llm = createLlm();
const { text, attempts, latencyMs } = await llm.generateJson({ prompt, system, schema });
```

`generateWithTools({ system, contents, tools, allowedTools })` is one turn of a tool-calling conversation (see [agent-loop.md](agent-loop.md)).

`schema` is a JSON Schema. The returned `text` is raw: parsing and validating it is the caller's job.

## Failure handling

| Failure | Behavior |
| --- | --- |
| 429, 500, 503, 504, timeout | Retried, up to 3 attempts total, waiting 1s then 2s |
| 429 for the daily quota (`...PerDay...`) | Not retried. `LlmError.quotaExhausted` is true |
| Any other error (400, 401, 404, ...) | Not retried |
| Final failure | Throws `LlmError` with `attempts` and the original error as `cause` |

Each attempt times out after 90s. The model runs with `thinkingLevel: LOW`: on the free tier the default level took about 80s per ticket, `LOW` about 40s.

 `latencyMs` covers all attempts and the waits between them.

## Testing

`createLlm` accepts `client` and `sleep`, so tests run with a fake client, without network or delays.
