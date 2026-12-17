import { describe, expect, it, vi } from 'vitest';
import { createLlm, LlmError } from '../src/llm/gemini.js';

const httpError = (status) => Object.assign(new Error(`HTTP ${status}`), { status });

function setup(generateContent) {
  const sleep = vi.fn();
  const llm = createLlm({
    client: { models: { generateContent } },
    model: 'fake-model',
    sleep,
  });
  return { llm, sleep };
}

describe('generateJson', () => {
  it('asks for JSON in the given schema and returns the text', async () => {
    const call = vi.fn().mockResolvedValue({ text: '{"a":1}' });
    const { llm } = setup(call);
    const schema = { type: 'object' };

    const result = await llm.generateJson({ prompt: 'hi', system: 'rules', schema });

    expect(result).toMatchObject({ text: '{"a":1}', attempts: 1 });
    expect(call.mock.calls[0][0].config).toMatchObject({
      systemInstruction: 'rules',
      responseMimeType: 'application/json',
      responseJsonSchema: schema,
      thinkingConfig: { thinkingLevel: 'LOW' },
    });
  });

  it('retries a temporary failure, waiting longer each time', async () => {
    const call = vi.fn()
      .mockRejectedValueOnce(httpError(503))
      .mockRejectedValueOnce(httpError(429))
      .mockResolvedValue({ text: '{}' });
    const { llm, sleep } = setup(call);

    const result = await llm.generateJson({ prompt: 'hi' });

    expect(result.attempts).toBe(3);
    expect(sleep.mock.calls).toEqual([[1000], [2000]]);
  });

  it('retries a timeout', async () => {
    const timeout = Object.assign(new Error('timed out'), { name: 'TimeoutError' });
    const call = vi.fn().mockRejectedValueOnce(timeout).mockResolvedValue({ text: '{}' });
    const { llm } = setup(call);

    expect((await llm.generateJson({ prompt: 'hi' })).attempts).toBe(2);
  });

  it('gives up after maxAttempts', async () => {
    const call = vi.fn().mockRejectedValue(httpError(503));
    const { llm } = setup(call);

    await expect(llm.generateJson({ prompt: 'hi' })).rejects.toThrow(LlmError);
    expect(call).toHaveBeenCalledTimes(3);
  });

  it.each([400, 401, 404])('does not retry a %i', async (status) => {
    const call = vi.fn().mockRejectedValue(httpError(status));
    const { llm, sleep } = setup(call);

    await expect(llm.generateJson({ prompt: 'hi' })).rejects.toThrow(LlmError);
    expect(call).toHaveBeenCalledTimes(1);
    expect(sleep).not.toHaveBeenCalled();
  });
});
