/** Calls the backend. Always resolves to { ok: true, ... } or { ok: false, error }. */
export async function submitTicket({ ticket, variant }) {
  try {
    const res = await fetch('/api/triage', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ticket, variant }),
    });
    return await res.json();
  } catch {
    // No connection, or a reply that is not JSON (the dev server answers like that when the API is down).
    return {
      ok: false,
      error: { code: 'unreachable', message: 'Could not reach the API. Is it running?', details: [] },
    };
  }
}
