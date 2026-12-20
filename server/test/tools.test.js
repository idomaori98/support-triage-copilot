import { describe, expect, it, vi } from 'vitest';
import { createTools, TOOL_DECLARATIONS } from '../src/triage/tools.js';

const row = (id, similarity) => ({ section_id: id, title: 'T', content: 'text', status: 'current', similarity });
const setup = ({ rows = [row('DOC#a', 0.8)], lookup = vi.fn(async () => ({ outcome: 'not_found' })) } = {}) => {
  const llm = { embed: vi.fn(async () => [[1]]) };
  const store = { search: vi.fn(async () => rows) };
  return { tools: createTools({ llm, store, lookup }), llm, store, lookup };
};

it('declares the four tools', () => {
  expect(TOOL_DECLARATIONS.map((t) => t.name)).toEqual([
    'search_knowledge_base', 'lookup_account', 'load_skill', 'submit_triage',
  ]);
});

describe('load_skill', () => {
  const skills = [{ name: 'exports', description: 'd', body: 'Check the plan.' }];
  const tools = createTools({ llm: {}, store: {}, skills });

  it('returns the instructions', async () => {
    expect(await tools.run('load_skill', { name: ' Exports ' })).toEqual({
      skill: 'exports', instructions: 'Check the plan.',
    });
  });

  it('names the available skills when asked for another one', async () => {
    expect((await tools.run('load_skill', { name: 'refunds' })).error).toContain('Available: exports');
  });
});

describe('search_knowledge_base', () => {
  it('returns the sections and remembers them across searches', async () => {
    const { tools, store } = setup();
    expect(await tools.run('search_knowledge_base', { query: 'exports' })).toEqual({
      sections: [{ id: 'DOC#a', title: 'T', content: 'text' }],
    });
    store.search.mockResolvedValue([row('DOC#b', 0.6)]);
    await tools.run('search_knowledge_base', { query: 'billing' });
    expect(tools.retrieved.map((s) => s.sectionId)).toEqual(['DOC#a', 'DOC#b']);
  });

  it('reports a failure to the model instead of throwing', async () => {
    const { tools, store } = setup();
    store.search.mockRejectedValue(new Error('project paused'));
    expect(await tools.run('search_knowledge_base', { query: 'x' })).toEqual({
      error: 'search_knowledge_base failed: project paused',
    });
  });
});

describe('lookup_account', () => {
  it('normalizes the ID and records the outcome', async () => {
    const { tools, lookup } = setup();
    expect(await tools.run('lookup_account', { account_id: ' a999 ' })).toMatchObject({ outcome: 'not_found' });
    expect(lookup).toHaveBeenCalledWith('A999');
    expect(tools.accountLookup).toEqual({ accountId: 'A999', outcome: 'not_found' });
  });

  it('warns the model not to assume anything when the lookup is unavailable', async () => {
    const { tools } = setup({ lookup: async () => ({ outcome: 'timeout', message: 'slow' }) });
    expect((await tools.run('lookup_account', { account_id: 'A104' })).note).toContain('Do not assume');
  });
});

describe('bad calls from the model', () => {
  it.each([
    ['an unknown tool', 'delete_account', {}],
    ['submit_triage, which the loop handles', 'submit_triage', {}],
    ['a missing argument', 'search_knowledge_base', {}],
    ['a blank argument', 'lookup_account', { account_id: '  ' }],
    ['a wrong type', 'lookup_account', { account_id: 104 }],
  ])('returns an error for %s', async (_name, tool, args) => {
    const { tools, llm, lookup } = setup();
    expect(await tools.run(tool, args)).toHaveProperty('error');
    expect(llm.embed).not.toHaveBeenCalled();
    expect(lookup).not.toHaveBeenCalled();
  });
});
