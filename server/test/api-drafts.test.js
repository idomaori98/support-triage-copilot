import http from 'node:http';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/api/app.js';
import { createTracker } from '../src/tracker/tracker.js';

const DRAFT = {
  title: 't', summary: 's', reason: 'r', evidence_ids: [], account_id: 'A207', job_id: 'J381', elapsed_time: null,
};
const JSON_TYPE = { 'content-type': 'application/json' };

let tracker, server, id;
beforeEach(async () => {
  tracker = createTracker({ file: ':memory:' });
  id = tracker.saveDraft('ticket', DRAFT).draftId;
  server = createApp({ tracker }).listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
});
afterEach(() => {
  server.close();
  tracker.close();
});

// node:http instead of fetch, which does not allow setting the Host header.
const request = (method, path, headers = JSON_TYPE) =>
  new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port: server.address().port, method, path, headers }, (res) => {
      let text = '';
      res.on('data', (chunk) => (text += chunk));
      res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(text) }));
    });
    req.on('error', reject);
    req.end();
  });
const count = async () => (await request('GET', '/api/tickets')).body.tickets.length;

describe('D3 checks over HTTP', () => {
  it('a pending draft has no ticket', async () => {
    expect((await request('GET', `/api/drafts/${id}`)).body.draft.status).toBe('pending');
    expect(await count()).toBe(0);
  });

  it('approving twice creates one ticket', async () => {
    const first = await request('POST', `/api/drafts/${id}/approve`);
    const second = await request('POST', `/api/drafts/${id}/approve`);
    expect(second).toEqual(first);
    expect(first).toMatchObject({ status: 200, body: { ticket: { draftId: id, job_id: 'J381' } } });
    expect(await count()).toBe(1);
  });

  it('rejecting creates no ticket, and a later approval is refused', async () => {
    expect((await request('POST', `/api/drafts/${id}/reject`)).body.draft.status).toBe('rejected');
    expect(await request('POST', `/api/drafts/${id}/approve`)).toMatchObject({
      status: 409, body: { error: { code: 'already_rejected' } },
    });
    expect(await count()).toBe(0);
  });

  it('answers 404 for an unknown draft', async () => {
    expect((await request('GET', '/api/drafts/DR-nope')).status).toBe(404);
    expect((await request('POST', '/api/drafts/DR-nope/approve')).status).toBe(404);
  });

  it('does not approve on a GET, which any link or image could trigger', async () => {
    expect((await request('GET', `/api/drafts/${id}/approve`)).status).toBe(404);
    expect(await count()).toBe(0);
  });
});

describe('requests from other websites', () => {
  it.each([
    ['another origin', { ...JSON_TYPE, origin: 'https://evil.example' }, 403],
    ['an opaque origin', { ...JSON_TYPE, origin: 'null' }, 403],
    ['a foreign host name (DNS rebinding)', { ...JSON_TYPE, host: 'evil.example' }, 403],
    ['a form post', { 'content-type': 'application/x-www-form-urlencoded' }, 415],
    ['a text post', { 'content-type': 'text/plain' }, 415],
  ])('refuses %s, and creates no ticket', async (_name, headers, status) => {
    expect((await request('POST', `/api/drafts/${id}/approve`, headers)).status).toBe(status);
    expect(tracker.listTickets()).toEqual([]);
  });

  it('accepts the local web UI', async () => {
    const headers = { ...JSON_TYPE, origin: 'http://localhost:5173' };
    expect((await request('POST', `/api/drafts/${id}/approve`, headers)).status).toBe(200);
  });
});
