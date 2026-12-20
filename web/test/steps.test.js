import { expect, it } from 'vitest';
import { describeStep } from '../src/steps.js';

it.each([
  [
    { step: 1, tool: 'lookup_account', args: { account_id: 'A104' }, response: { outcome: 'found', account: { plan: 'starter', scheduled_exports_enabled: false } } },
    'lookup_account(A104)', 'found: plan starter, scheduled exports off',
  ],
  [
    { step: 1, tool: 'lookup_account', args: { account_id: 'A999' }, response: { outcome: 'not_found' } },
    'lookup_account(A999)', 'no account has this ID',
  ],
  [
    { step: 2, tool: 'search_knowledge_base', args: { query: 'exports' }, response: { sections: [{ id: 'A#a' }, { id: 'B#b' }] } },
    'search_knowledge_base(exports)', 'A#a, B#b',
  ],
  [{ step: 2, tool: 'approve', args: {}, response: { error: 'Unknown tool "approve"' } }, 'approve({})', 'Error: Unknown tool "approve"'],
  [{ step: 3, tool: 'submit_triage', problems: ['bad citation'] }, 'Submitted the result', 'Rejected: bad citation'],
  [{ step: 4, tool: 'submit_triage', problems: [] }, 'Submitted the result', 'Accepted.'],
  [{ step: 1, tool: 'load_skill', args: { name: 'exports' }, response: { skill: 'exports' } }, 'load_skill(exports)', 'Instructions loaded.'],
  [{ step: 5, tool: null }, 'No tool was called', 'Asked again to call a tool.'],
])('describes a trace entry', (entry, action, result) => {
  expect(describeStep(entry)).toEqual({ step: entry.step, action, result });
});
