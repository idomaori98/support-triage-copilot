import { describe, expect, it, vi } from 'vitest';
import { createLlm, LlmError } from '../src/llm/gemini.js';
import { triageAgent } from '../src/triage/agent.js';

const ID = 'EXP-01#format-entitlement';
const answer = (ids = [ID]) => ({
  status: 'recommend', summary: 's', evidence_ids: ids, account_id: 'A104',
  next_action: 'Use CSV.', question: null, follow_up_draft: null,
});
const call = (name, args) => ({ id: `${name}-id`, name, args });
const search = call('search_knowledge_base', { query: 'export plans' });
const lookup = call('lookup_account', { account_id: 'A104' });
const submit = (result = answer()) => call('submit_triage', result);

/** A scripted model: each argument is the list of tool calls of one step. */
function run(steps, { maxSteps, skills } = {}) {
  const seen = [];
  const generateWithTools = vi.fn(async (request) => {
    seen.push(structuredClone(request));
    const calls = steps[Math.min(seen.length, steps.length) - 1];
    return { calls, content: { role: 'model', parts: [{ thoughtSignature: `sig${seen.length}` }] } };
  });
  const deps = {
    llm: { generateWithTools, embed: async () => [[1]] },
    store: { search: vi.fn(async () => [{ section_id: ID, title: 't', content: 'c', similarity: 0.7 }]) },
    lookup: async () => ({ outcome: 'found', account: { plan: 'starter' } }),
    maxSteps,
    skills,
  };
  return { outcome: triageAgent('A104 lost its export', deps), seen };
}

describe('triageAgent', () => {
  it('runs the requested tools and returns the submitted result', async () => {
    const { outcome, seen } = run([[lookup], [search], [submit()]]);
    expect(await outcome).toMatchObject({
      ok: true,
      result: answer(),
      meta: {
        steps: 3,
        retrieved: [{ sectionId: ID, similarity: 0.7 }],
        accountLookup: { accountId: 'A104', outcome: 'found' },
      },
    });
    expect((await outcome).meta.trace.map((t) => t.tool)).toEqual(['lookup_account', 'search_knowledge_base', 'submit_triage']);

    // The second request holds the model's own message, unchanged, followed by the tool result.
    const [, modelTurn, toolTurn] = seen[1].contents;
    expect(modelTurn.parts[0].thoughtSignature).toBe('sig1');
    expect(toolTurn.parts[0].functionResponse).toMatchObject({
      id: 'lookup_account-id', name: 'lookup_account', response: { outcome: 'found' },
    });
  });

  it('lists skills in the prompt and sends the instructions only when asked', async () => {
    const skills = [{ name: 'exports', description: 'Late exports.', body: 'Check the plan.' }];
    const { outcome, seen } = run([[call('load_skill', { name: 'exports' }), search], [submit()]], { skills });
    expect((await outcome).ok).toBe(true);
    expect(seen[0].system).toContain('- exports: Late exports.');
    expect(seen[0].system).not.toContain('Check the plan.');
    expect(JSON.stringify(seen[1].contents.at(-1))).toContain('Check the plan.');
  });

  it('offers no skill tool when there are no skills', async () => {
    const { outcome, seen } = run([[search], [submit()]], { skills: [] });
    await outcome;
    expect(seen[0].tools.map((t) => t.name)).not.toContain('load_skill');
    expect(seen[0].system).not.toContain('## Skills');
  });

  it('answers several calls of one step in one message', async () => {
    const { outcome, seen } = run([[lookup, search], [submit()]]);
    expect((await outcome).ok).toBe(true);
    expect(seen[1].contents.at(-1).parts).toHaveLength(2);
  });

  it('allows only submitting on the last step, and fails at the limit', async () => {
    const { outcome, seen } = run([[search]], { maxSteps: 3 });
    expect(await outcome).toMatchObject({ ok: false, error: { code: 'step_limit' }, meta: { steps: 3 } });
    expect(seen.map((r) => r.allowedTools)).toEqual([undefined, undefined, ['submit_triage']]);
  });

  it('sends a citation that was never retrieved back to be fixed', async () => {
    const { outcome, seen } = run([[search], [submit(answer(['BILL-07#fake']))], [submit()]]);
    expect(await outcome).toMatchObject({ ok: true, meta: { repairs: 1 } });
    expect(JSON.stringify(seen[2].contents.at(-1))).toContain('BILL-07#fake');
  });

  it('does not let a result cite a search made in the same step, which the model has not seen', async () => {
    const { outcome } = run([[search, submit()], [submit()]]);
    expect(await outcome).toMatchObject({ ok: true, meta: { steps: 2, repairs: 1 } });
  });

  it('fails after a second invalid result', async () => {
    const { outcome } = run([[submit({ status: 'recommend' })]]);
    expect(await outcome).toMatchObject({ ok: false, error: { code: 'invalid_output' }, meta: { steps: 2 } });
  });

  it('asks again when the model calls nothing', async () => {
    const { outcome } = run([[], [search], [submit()]]);
    expect((await outcome).meta.steps).toBe(3);
  });

  it('reports a model failure', async () => {
    const llm = { generateWithTools: async () => { throw new LlmError('x', { attempts: 1, quotaExhausted: true }); } };
    expect(await triageAgent('t', { llm, store: {} })).toMatchObject({ ok: false, error: { code: 'quota_exceeded' } });
  });
});

it('generateWithTools requires a tool call and returns the calls with the model message', async () => {
  const content = { role: 'model', parts: [] };
  const generateContent = vi.fn(async () => ({ functionCalls: [search], candidates: [{ content }] }));
  const llm = createLlm({ client: { models: { generateContent } }, model: 'm' });
  const reply = await llm.generateWithTools({ system: 's', contents: [], tools: [{ name: 'x' }] });
  expect(reply).toEqual({ calls: [search], content });
  expect(generateContent.mock.calls[0][0].config).toMatchObject({
    tools: [{ functionDeclarations: [{ name: 'x' }] }],
    toolConfig: { functionCallingConfig: { mode: 'ANY' } },
  });
});
