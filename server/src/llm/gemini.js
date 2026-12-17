import { GoogleGenAI } from '@google/genai';
import { config } from '../config.js';

// Temporary failures: rate limit, server error, overload, gateway timeout.
const RETRYABLE_STATUSES = new Set([429, 500, 503, 504]);

export class LlmError extends Error {
  constructor(message, { cause, attempts }) {
    super(message, { cause });
    this.name = 'LlmError';
    this.attempts = attempts;
  }
}

const isRetryable = (err) =>
  RETRYABLE_STATUSES.has(err.status) || err.name === 'AbortError' || err.name === 'TimeoutError';

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function createLlm({
  client = new GoogleGenAI({ apiKey: config.gemini.apiKey }),
  model = config.gemini.model,
  timeoutMs = 90_000,
  // Higher levels roughly double the latency on this task.
  thinkingLevel = 'LOW',
  maxAttempts = 3,
  baseDelayMs = 1_000,
  sleep = wait,
} = {}) {
  /**
   * Asks the model for a response matching `schema` (JSON Schema).
   * Returns the raw text. Parsing and validation are the caller's job.
   */
  async function generateJson({ prompt, system, schema }) {
    const startedAt = Date.now();

    for (let attempt = 1; ; attempt++) {
      try {
        const response = await client.models.generateContent({
          model,
          contents: prompt,
          config: {
            systemInstruction: system,
            responseMimeType: 'application/json',
            responseJsonSchema: schema,
            thinkingConfig: { thinkingLevel },
            abortSignal: AbortSignal.timeout(timeoutMs),
          },
        });
        return { text: response.text ?? '', attempts: attempt, latencyMs: Date.now() - startedAt };
      } catch (err) {
        if (!isRetryable(err) || attempt >= maxAttempts) {
          throw new LlmError(`Gemini call failed after ${attempt} attempt(s): ${err.message}`, {
            cause: err,
            attempts: attempt,
          });
        }
        await sleep(baseDelayMs * 2 ** (attempt - 1));
      }
    }
  }

  return { generateJson };
}
