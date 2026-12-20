import { expect, it } from 'vitest';
import { formatTrace } from '../src/cli/trace.js';

it('formats every kind of trace entry', () => {
  expect(
    formatTrace([
      { step: 1, tool: 'search_knowledge_base', args: { query: 'x' }, response: { sections: [{ id: 'A#a' }] } },
      { step: 1, tool: 'lookup_account', args: { account_id: 'A1' }, response: { outcome: 'not_found' } },
      { step: 2, tool: null },
      { step: 2, tool: 'load_skill', args: { name: 'exports' }, response: { skill: 'exports' } },
      { step: 3, tool: 'x', args: {}, response: { error: 'Unknown tool' } },
      { step: 4, tool: 'submit_triage', problems: ['bad'] },
      { step: 5, tool: 'submit_triage', problems: [] },
    ]),
  ).toEqual([
    '  1. search_knowledge_base {"query":"x"} -> A#a',
    '  1. lookup_account {"account_id":"A1"} -> not_found',
    '  2. (no tool call)',
    '  2. load_skill {"name":"exports"} -> loaded',
    '  3. x {} -> error: Unknown tool',
    '  4. submit_triage -> rejected: bad',
    '  5. submit_triage -> accepted',
  ]);
});
