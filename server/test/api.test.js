import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/api/app.js';
import { createTracker } from '../src/tracker/tracker.js';

const escalation = {
  status: 'escalate', summary: 's', evidence_ids: [], account_id: null, next_action: null, question: null,
  follow_up_draft: {
    title: 't', summary: 's', reason: 'r', evidence_ids: [], account_id: null, job_id: null, elapsed_time: null,
  },
};
const ok = { ok: true, result: { status: 'recommend' }, meta: {} };

let tracker, server, variants, log;
beforeEach(async () => {
  tracker = createTracker({ file: ':memory:' });
  variants = { baseline: vi.fn(async () => ok), rag: vi.fn(async () => ok), agent: vi.fn(async () => ok) };
  log = vi.fn();
  server = createApp({ tracker, variants, log }).listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
});
afterEach(() => {
  server.close();
  tracker.close();
});

const request = async (path, body, { raw } = {}) => {
  const res = await fetch(`http://127.0.0.1:${server.address().port}${path}`, {
    method: body === undefined && !raw ? 'GET' : 'POST',
    headers: { 'content-type': 'application/json' },
    body: raw ?? (body && JSON.stringify(body)),
  });
  return { status: res.status, body: await res.json() };
};

describe('API', () => {
  it('answers the health check', async () => {
    expect(await request('/api/health')).toEqual({ status: 200, body: { ok: true } });
  });

  it('runs the agent by default', async () => {
    const res = await request('/api/triage', { ticket: '  Export is stuck ' });
    expect(res).toEqual({ status: 200, body: { ...ok, draft: null } });
    expect(variants.agent).toHaveBeenCalledWith('Export is stuck');
  });

  it('runs the requested variant', async () => {
    await request('/api/triage', { ticket: 't', variant: 'rag' });
    expect(variants.rag).toHaveBeenCalled();
    expect(variants.agent).not.toHaveBeenCalled();
  });

  it('returns a pending draft for an escalation and creates no ticket', async () => {
    variants.agent.mockResolvedValue({ ok: true, result: escalation, meta: {} });
    const res = await request('/api/triage', { ticket: 't' });
    expect(res.body.draft).toMatchObject({ status: 'pending', draftId: expect.stringMatching(/^DR-/) });
    expect(tracker.listTickets()).toEqual([]);
  });

  it.each([
    ['no ticket', {}],
    ['a blank ticket', { ticket: '   ' }],
    ['a huge ticket', { ticket: 'x'.repeat(5001) }],
    ['an unknown variant', { ticket: 't', variant: 'magic' }],
  ])('rejects %s without calling the model', async (_name, body) => {
    expect((await request('/api/triage', body)).status).toBe(400);
    expect(variants.agent).not.toHaveBeenCalled();
  });

  it('rejects a body that is not JSON', async () => {
    expect((await request('/api/triage', null, { raw: '{oops' })).status).toBe(400);
  });

  it.each([
    ['quota_exceeded', 429],
    ['llm_failed', 502],
  ])('answers a %s outcome with %i', async (code, status) => {
    variants.agent.mockResolvedValue({ ok: false, error: { code }, meta: {} });
    expect((await request('/api/triage', { ticket: 't' })).status).toBe(status);
  });

  it('does not expose the details of an unexpected error', async () => {
    variants.agent.mockRejectedValue(new Error('secret internals'));
    const res = await request('/api/triage', { ticket: 't' });
    expect(res.status).toBe(500);
    expect(JSON.stringify(res.body)).not.toContain('secret');
    expect(log).toHaveBeenCalled();
  });

  it('answers 404 for an unknown path', async () => {
    expect((await request('/api/nothing')).status).toBe(404);
  });
});
