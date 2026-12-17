import { LlmError } from '../llm/gemini.js';
import { triageJsonSchema, TriageResult } from './schema.js';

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
 */
export async function generateTriage({ llm, system, prompt, maxRepairs = 1 }) {
  const startedAt = Date.now();
  let currentPrompt = prompt;

  for (let repairs = 0; ; repairs++) {
    let text;
    try {
      ({ text } = await llm.generateJson({ system, prompt: currentPrompt, schema: triageJsonSchema }));
    } catch (err) {
      if (!(err instanceof LlmError)) throw err;
      return {
        ok: false,
        error: { code: 'llm_failed', message: 'The model could not be reached.', details: [err.message] },
        meta: { repairs, latencyMs: Date.now() - startedAt },
      };
    }

    const { result, problems } = parseTriage(text);
    const meta = { repairs, latencyMs: Date.now() - startedAt };
    if (result) return { ok: true, result, meta };
    if (repairs >= maxRepairs) {
      return {
        ok: false,
        error: { code: 'invalid_output', message: 'The model did not return a valid triage result.', details: problems },
        meta,
      };
    }
    currentPrompt = buildRepairPrompt(prompt, text, problems);
  }
}
