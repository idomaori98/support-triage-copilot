/** Calls the backend. Always resolves to { ok: true, ... } or { ok: false, error }. */
async function request(path, options) {
  try {
    const res = await fetch(path, options);
    return await res.json();
  } catch {
    // No connection, or a reply that is not JSON (the dev server answers like that when the API is down).
    return {
      ok: false,
      error: { code: 'unreachable', message: 'Could not reach the API. Is it running?', details: [] },
    };
  }
}

// The API accepts a POST only as JSON, also when there is no body.
const post = (path, body) =>
  request(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: body && JSON.stringify(body),
  });

export const submitTicket = ({ ticket, variant }) => post('/api/triage', { ticket, variant });

/** The operator's decision on a draft: 'approve' or 'reject'. */
export const decideDraft = (draftId, decision) => post(`/api/drafts/${encodeURIComponent(draftId)}/${decision}`);

export const listDrafts = () => request('/api/drafts');
export const listTickets = () => request('/api/tickets');
