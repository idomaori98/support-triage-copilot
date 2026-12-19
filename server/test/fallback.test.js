import { describe, expect, it, vi } from 'vitest';
import { LlmError } from '../src/llm/gemini.js';
import { triageWithFallback } from '../src/triage/agent.js';

const answer = {
  status: 'needs_info', summary: 's', evidence_ids: [], account_id: null,
  next_action: null, question: 'q', follow_up_draft: null,
};
const setup = (generateWithTools) => {
  const generateJson = vi.fn(async () => ({ text: JSON.stringify(answer) }));
  const llm = { generateWithTools, generateJson, embed: async () => [[1]] };
  return { deps: { llm, store: { search: async () => [] }, maxSteps: 2 }, generateJson };
};
const submits = async () => ({ calls: [{ id: '1', name: 'submit_triage', args: answer }] });
const fails = (extra) => async () => {
  throw new LlmError('boom', { attempts: 3, ...extra });
};

describe('triageWithFallback', () => {
  it('keeps the agent answer and does not run the workflow', async () => {
    const { deps, generateJson } = setup(submits);
    expect(await triageWithFallback('t', deps)).toMatchObject({ ok: true, meta: { variant: 'agent' } });
    expect(generateJson).not.toHaveBeenCalled();
  });

  it.each([
    ['step_limit', async () => ({ calls: [] })],
    ['llm_failed', fails()],
    ['invalid_output', async () => ({ calls: [{ id: '1', name: 'submit_triage', args: {} }] })],
  ])('uses the workflow after %s, and says why', async (code, generateWithTools) => {
    const { deps } = setup(generateWithTools);
    expect(await triageWithFallback('t', deps)).toMatchObject({
      ok: true,
      result: answer,
      meta: { variant: 'rag', fallback: { error: { code } } },
    });
  });

  it('does not fall back when the daily quota is used up', async () => {
    const { deps, generateJson } = setup(fails({ quotaExhausted: true }));
    expect(await triageWithFallback('t', deps)).toMatchObject({ ok: false, error: { code: 'quota_exceeded' } });
    expect(generateJson).not.toHaveBeenCalled();
  });

  it('reports both failures when the workflow fails too', async () => {
    const { deps, generateJson } = setup(fails());
    generateJson.mockRejectedValue(new LlmError('still down', { attempts: 3 }));
    expect(await triageWithFallback('t', deps)).toMatchObject({
      ok: false,
      error: { code: 'llm_failed' },
      meta: { fallback: { error: { code: 'llm_failed' } } },
    });
  });
});
