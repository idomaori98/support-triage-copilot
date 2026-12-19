import { expect, it, vi } from 'vitest';
import { createLlm } from '../src/llm/gemini.js';
import { generateTriage } from '../src/triage/generate.js';

const llmThatFails = (message) => {
  const generateContent = vi.fn(async () => {
    throw Object.assign(new Error(message), { status: 429 });
  });
  const llm = createLlm({ client: { models: { generateContent } }, model: 'm', sleep: async () => {} });
  return { llm, generateContent };
};

it('does not retry when the daily quota is used up, and says so', async () => {
  const { llm, generateContent } = llmThatFails('quotaId: GenerateRequestsPerDayPerProjectPerModel-FreeTier');
  const outcome = await generateTriage({ llm, system: 's', prompt: 'p' });
  expect(generateContent).toHaveBeenCalledTimes(1);
  expect(outcome.error.code).toBe('quota_exceeded');
});

it('still retries a short-term rate limit', async () => {
  const { llm, generateContent } = llmThatFails('quotaId: GenerateRequestsPerMinutePerProject');
  const outcome = await generateTriage({ llm, system: 's', prompt: 'p' });
  expect(generateContent).toHaveBeenCalledTimes(3);
  expect(outcome.error.code).toBe('llm_failed');
});
