import { afterEach, expect, it, vi } from 'vitest';
import { decideDraft, listDrafts, listTickets, submitTicket } from '../src/api.js';

afterEach(() => vi.unstubAllGlobals());

it('posts the ticket and variant as JSON and returns the reply', async () => {
  const fetch = vi.fn(async () => new Response('{"ok":true}'));
  vi.stubGlobal('fetch', fetch);
  expect(await submitTicket({ ticket: 't', variant: 'rag' })).toEqual({ ok: true });
  expect(fetch).toHaveBeenCalledWith('/api/triage', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{"ticket":"t","variant":"rag"}',
  });
});

it.each([
  ['the network fails', async () => Promise.reject(new TypeError('failed'))],
  ['the reply is not JSON', async () => new Response('', { status: 500 })],
])('reports the API as unreachable when %s', async (_name, fetch) => {
  vi.stubGlobal('fetch', fetch);
  expect(await submitTicket({ ticket: 't', variant: 'rag' })).toMatchObject({ ok: false, error: { code: 'unreachable' } });
});

it('sends a decision as a JSON POST to the draft, and reads lists with GET', async () => {
  const fetch = vi.fn(async () => new Response('{"ok":true}'));
  vi.stubGlobal('fetch', fetch);
  await decideDraft('DR-1', 'approve');
  await listTickets();
  await listDrafts();
  expect(fetch.mock.calls).toEqual([
    ['/api/drafts/DR-1/approve', { method: 'POST', headers: { 'content-type': 'application/json' }, body: undefined }],
    ['/api/tickets', undefined],
    ['/api/drafts', undefined],
  ]);
});
