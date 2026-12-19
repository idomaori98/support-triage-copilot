import { GoogleGenAI } from '@google/genai';
import { config } from '../config.js';

// Temporary failures: rate limit, server error, overload, gateway timeout.
const RETRYABLE_STATUSES = new Set([429, 500, 503, 504]);

export class LlmError extends Error {
  constructor(message, { cause, attempts, quotaExhausted = false }) {
    super(message, { cause });
    this.name = 'LlmError';
    this.attempts = attempts;
    this.quotaExhausted = quotaExhausted;
  }
}

// A 429 can mean "too fast" (worth retrying) or "no requests left today" (not worth it).
const isDailyQuota = (err) => err.status === 429 && /PerDay/.test(err.message);

const isRetryable = (err) =>
  !isDailyQuota(err) &&
  (RETRYABLE_STATUSES.has(err.status) || err.name === 'AbortError' || err.name === 'TimeoutError');

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function createLlm({
  client = new GoogleGenAI({ apiKey: config.gemini.apiKey }),
  model = config.gemini.model,
  embeddingModel = config.gemini.embeddingModel,
  embeddingDimensions = config.gemini.embeddingDimensions,
  timeoutMs = 90_000,
  // Higher levels roughly double the latency on this task.
  thinkingLevel = 'LOW',
  maxAttempts = 3,
  baseDelayMs = 1_000,
  sleep = wait,
} = {}) {
  /** Runs one API call, retrying temporary failures with exponential backoff. */
  async function withRetry(call) {
    for (let attempt = 1; ; attempt++) {
      try {
        return { response: await call(AbortSignal.timeout(timeoutMs)), attempts: attempt };
      } catch (err) {
        if (!isRetryable(err) || attempt >= maxAttempts) {
          throw new LlmError(`Gemini call failed after ${attempt} attempt(s): ${err.message}`, {
            cause: err,
            attempts: attempt,
            quotaExhausted: isDailyQuota(err),
          });
        }
        await sleep(baseDelayMs * 2 ** (attempt - 1));
      }
    }
  }

  /**
   * Asks the model for a response matching `schema` (JSON Schema).
   * Returns the raw text. Parsing and validation are the caller's job.
   */
  async function generateJson({ prompt, system, schema }) {
    const startedAt = Date.now();
    const { response, attempts } = await withRetry((abortSignal) =>
      client.models.generateContent({
        model,
        contents: prompt,
        config: {
          systemInstruction: system,
          responseMimeType: 'application/json',
          responseJsonSchema: schema,
          thinkingConfig: { thinkingLevel },
          abortSignal,
        },
      }),
    );
    return { text: response.text ?? '', attempts, latencyMs: Date.now() - startedAt };
  }

  /**
   * Turns texts into vectors, one per text and in the same order.
   * taskType is RETRIEVAL_DOCUMENT for stored sections and RETRIEVAL_QUERY for searches.
   */
  async function embed(texts, { taskType }) {
    const { response } = await withRetry((abortSignal) =>
      client.models.embedContent({
        model: embeddingModel,
        contents: texts,
        config: { taskType, outputDimensionality: embeddingDimensions, abortSignal },
      }),
    );
    const vectors = (response.embeddings ?? []).map((e) => e.values);
    if (vectors.length !== texts.length || vectors.some((v) => v?.length !== embeddingDimensions)) {
      throw new LlmError(`Expected ${texts.length} vectors of ${embeddingDimensions} numbers`, { attempts: 1 });
    }
    return vectors;
  }

  /**
   * One turn of a tool-calling conversation. The model must answer with tool calls.
   * Returns the calls it asked for, and its message to append to `contents`.
   */
  async function generateWithTools({ system, contents, tools, allowedTools }) {
    const { response } = await withRetry((abortSignal) =>
      client.models.generateContent({
        model,
        contents,
        config: {
          systemInstruction: system,
          tools: [{ functionDeclarations: tools }],
          toolConfig: { functionCallingConfig: { mode: 'ANY', allowedFunctionNames: allowedTools } },
          thinkingConfig: { thinkingLevel },
          abortSignal,
        },
      }),
    );
    return { calls: response.functionCalls ?? [], content: response.candidates?.[0]?.content };
  }

  return { generateJson, generateWithTools, embed };
}
