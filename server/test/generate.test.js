import { describe, expect, it, vi } from 'vitest';
import { LlmError } from '../src/llm/gemini.js';
import { generateTriage } from '../src/triage/generate.js';

const valid = {
  status: 'needs_info',
  summary: 'SSO login loop.',
  evidence_ids: [],
  account_id: null,
  next_action: null,
  question: 'Which identity provider do you use?',
  follow_up_draft: null,
};
const says = (value) => ({ text: typeof value === 'string' ? value : JSON.stringify(value) });
const run = (generateJson) => generateTriage({ llm: { generateJson }, prompt: 'the ticket' });

describe('generateTriage', () => {
  it('returns valid output after a single call', async () => {
    const call = vi.fn().mockResolvedValue(says(valid));

    expect(await run(call)).toMatchObject({ ok: true, result: valid, meta: { repairs: 0 } });
    expect(call).toHaveBeenCalledTimes(1);
  });

  it('repairs output that is not JSON', async () => {
    const call = vi.fn().mockResolvedValueOnce(says('Sure! I think...')).mockResolvedValue(says(valid));

    expect(await run(call)).toMatchObject({ ok: true, meta: { repairs: 1 } });
    expect(call.mock.calls[1][0].prompt).toContain('not valid JSON');
  });

  it('tells the model which rule it broke', async () => {
    const call = vi.fn()
      .mockResolvedValueOnce(says({ ...valid, question: null }))
      .mockResolvedValue(says(valid));

    expect(await run(call)).toMatchObject({ ok: true, meta: { repairs: 1 } });
    const { prompt } = call.mock.calls[1][0];
    expect(prompt).toContain('the ticket');
    expect(prompt).toContain('needs_info requires a question');
  });

  it('returns invalid_output when the repair fails too', async () => {
    const call = vi.fn().mockResolvedValue(says({ ...valid, question: null }));

    const outcome = await run(call);

    expect(outcome).toMatchObject({ ok: false, error: { code: 'invalid_output' } });
    expect(outcome.result).toBeUndefined();
    expect(call).toHaveBeenCalledTimes(2);
  });

  it('returns llm_failed without a repair attempt when the model is unreachable', async () => {
    const call = vi.fn().mockRejectedValue(new LlmError('503', { attempts: 3 }));

    const outcome = await run(call);

    expect(outcome).toMatchObject({ ok: false, error: { code: 'llm_failed' } });
    expect(outcome.result).toBeUndefined();
    expect(call).toHaveBeenCalledTimes(1);
  });

  it('does not hide bugs in our own code', async () => {
    const call = vi.fn().mockRejectedValue(new TypeError('oops'));

    await expect(run(call)).rejects.toThrow(TypeError);
  });
});
