// The real API with canned answers, for working on the UI without using the model quota.
// The traces are invented too. The words in the ticket pick the answer: "stuck" escalates, "fail" errors, anything else recommends.
import { createApp } from '../src/api/app.js';
import { createTracker } from '../src/tracker/tracker.js';

const meta = (extra) => ({ latencyMs: 1200, retrieved: [], steps: 2, variant: 'agent', ...extra });
const section = (id) => ({ sectionId: id, similarity: 0.74 });
const steps = (id, sectionId) => [
  { step: 1, tool: 'load_skill', args: { name: 'exports' }, response: { skill: 'exports' } },
  { step: 1, tool: 'lookup_account', args: { account_id: id }, response: { outcome: 'found', account: { plan: 'pro', scheduled_exports_enabled: true } } },
  { step: 1, tool: 'search_knowledge_base', args: { query: '[mock] search' }, response: { sections: [{ id: sectionId }] } },
  { step: 2, tool: 'submit_triage', problems: [] },
];
const base = { account_id: null, next_action: null, question: null, follow_up_draft: null };

async function answer(ticket) {
  await new Promise((resolve) => setTimeout(resolve, 1500));
  if (/fail/i.test(ticket)) {
    return { ok: false, error: { code: 'llm_failed', message: 'The model could not be reached.', details: ['mock'] }, meta: meta() };
  }
  if (/stuck/i.test(ticket)) {
    const evidence_ids = ['EXP-03#escalation-threshold'];
    const follow_up_draft = {
      title: 'Stuck export J381', summary: 'Export J381 is stuck.', reason: 'Over the two hour threshold.',
      evidence_ids, account_id: 'A207', job_id: 'J381', elapsed_time: '3 hours',
    };
    return { ok: true, result: { ...base, status: 'escalate', summary: '[mock] Export stuck.', evidence_ids, follow_up_draft }, meta: meta({ trace: steps('A207', evidence_ids[0]) }) };
  }
  return {
    ok: true,
    result: { ...base, status: 'recommend', summary: '[mock] Missing header.', evidence_ids: ['IMP-01#missing-email-header'], next_action: 'Add the email header and retry.' },
    // Looks like a RAG workflow answer: no agent steps.
    meta: meta({ variant: undefined, retrieved: [section('IMP-01#missing-email-header')] }),
  };
}

createApp({
  tracker: createTracker({ file: ':memory:' }),
  variants: { agent: answer, rag: answer, baseline: answer },
}).listen(3002, '127.0.0.1', (err) => {
  if (err) throw err;
  console.log('MOCK API on http://127.0.0.1:3002 (canned answers, nothing is saved)');
});
