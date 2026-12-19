import { LlmError } from '../llm/gemini.js';
import { triageJsonSchema, TriageResult } from './schema.js';

/** The error to report when a model call failed. Anything but an LlmError is a bug and is rethrown. */
export function llmFailure(err) {
  if (!(err instanceof LlmError)) throw err;
  return err.quotaExhausted
    ? { code: 'quota_exceeded', message: 'The daily model quota is used up. Try again tomorrow.', details: [err.message] }
    : { code: 'llm_failed', message: 'The model could not be reached.', details: [err.message] };
}

/** Returns { result } for valid output, or { problems } describing what is wrong with it. */
export function parseTriage(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch (err) {
    return { problems: [`Output is not valid JSON: ${err.message}`] };
  }
  const parsed = TriageResult.safeParse(data);
  if (parsed.success) return { result: parsed.data };
  return {
    problems: parsed.error.issues.map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`),
  };
}

function buildRepairPrompt(prompt, text, problems) {
  return `${prompt}

Your previous answer was rejected:
<previous_answer>
${text}
</previous_answer>

Problems:
${problems.map((p) => `- ${p}`).join('\n')}

Return a corrected answer.`;
}

/**
 * Gets a validated triage result from the model. Invalid output gets one repair attempt.
 * Never throws for model failures: returns { ok: false, error } so callers must handle them.
 *
 * `check(result)` can add rules beyond the schema by returning a list of problems. They get the same
 * repair attempt. If they still fail, the schema-valid answer is returned as `rejected`.
 */
export async function generateTriage({ llm, system, prompt, maxRepairs = 1, check = () => [] }) {
  const startedAt = Date.now();
  let currentPrompt = prompt;

  for (let repairs = 0; ; repairs++) {
    let text;
    try {
      ({ text } = await llm.generateJson({ system, prompt: currentPrompt, schema: triageJsonSchema }));
    } catch (err) {
      return { ok: false, error: llmFailure(err), meta: { repairs, latencyMs: Date.now() - startedAt } };
    }

    const parsed = parseTriage(text);
    const problems = parsed.result ? check(parsed.result) : parsed.problems;
    const meta = { repairs, latencyMs: Date.now() - startedAt };
    if (problems.length === 0) return { ok: true, result: parsed.result, meta };
    if (repairs >= maxRepairs) {
      return {
        ok: false,
        error: { code: 'invalid_output', message: 'The model did not return a valid triage result.', details: problems },
        ...(parsed.result && { rejected: parsed.result }),
        meta,
      };
    }
    currentPrompt = buildRepairPrompt(prompt, text, problems);
  }
}
