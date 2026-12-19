// The real API with canned answers, for working on the UI without using the model quota.
// The words in the ticket pick the answer: "stuck" escalates, "fail" errors, anything else recommends.
import { createApp } from '../src/api/app.js';
import { createTracker } from '../src/tracker/tracker.js';

const meta = (extra) => ({ latencyMs: 1200, retrieved: [], steps: 2, variant: 'agent', ...extra });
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
    return { ok: true, result: { ...base, status: 'escalate', summary: '[mock] Export stuck.', evidence_ids, follow_up_draft }, meta: meta() };
  }
  return {
    ok: true,
    result: { ...base, status: 'recommend', summary: '[mock] Missing header.', evidence_ids: ['IMP-01#missing-email-header'], next_action: 'Add the email header and retry.' },
    meta: meta(),
  };
}

createApp({
  tracker: createTracker({ file: ':memory:' }),
  variants: { agent: answer, rag: answer, baseline: answer },
}).listen(3002, '127.0.0.1', (err) => {
  if (err) throw err;
  console.log('MOCK API on http://127.0.0.1:3002 (canned answers, nothing is saved)');
});
