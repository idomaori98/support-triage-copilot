import { useEffect, useState } from 'react';
import { decideDraft, listDrafts, listTickets, submitTicket } from './api.js';
import Result from './Result.jsx';
import Tracker from './Tracker.jsx';

const VARIANTS = [
  ['agent', 'Agent (the model picks the tools)'],
  ['rag', 'RAG workflow (search, then answer)'],
  ['baseline', 'Baseline (no documents)'],
];

export default function App() {
  const [ticket, setTicket] = useState('');
  const [variant, setVariant] = useState('agent');
  const [outcome, setOutcome] = useState(null);
  const [loading, setLoading] = useState(false);
  const [seconds, setSeconds] = useState(0);

  const [tracker, setTracker] = useState({ tickets: [], drafts: [] });
  const [busy, setBusy] = useState(false);
  const [decisionError, setDecisionError] = useState(null);

  // Always reread from the server, so the screen shows what is really stored.
  async function refreshTracker() {
    const [tickets, drafts] = await Promise.all([listTickets(), listDrafts()]);
    if (tickets.ok && drafts.ok) setTracker({ tickets: tickets.tickets, drafts: drafts.drafts });
  }
  useEffect(() => {
    refreshTracker();
  }, []);

  async function decide(draftId, decision) {
    setBusy(true);
    setDecisionError(null);
    const reply = await decideDraft(draftId, decision);
    if (!reply.ok) setDecisionError(reply.error.message);
    await refreshTracker();
    setBusy(false);
  }

  // The stored draft is newer than the copy that came with the triage result.
  const current = outcome?.draft && (tracker.drafts.find((d) => d.draftId === outcome.draft.draftId) ?? outcome.draft);
  const pending = tracker.drafts.filter((d) => d.status === 'pending' && d.draftId !== current?.draftId);

  // The model can take minutes, so show that something is still happening.
  useEffect(() => {
    if (!loading) return undefined;
    setSeconds(0);
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [loading]);

  async function submit(event) {
    event.preventDefault();
    setLoading(true);
    setOutcome(null);
    setDecisionError(null);
    setOutcome(await submitTicket({ ticket, variant }));
    await refreshTracker();
    setLoading(false);
  }

  return (
    <main>
      <h1>Support triage copilot</h1>

      <form onSubmit={submit} className="card">
        <label htmlFor="ticket">Customer ticket</label>
        <textarea
          id="ticket"
          dir="auto"
          rows={5}
          maxLength={5000}
          placeholder="For A207, our scheduled export has been stuck for three hours. The job ID is J381."
          value={ticket}
          onChange={(e) => setTicket(e.target.value)}
        />
        <div className="actions">
          <label htmlFor="variant">Variant</label>
          <select id="variant" value={variant} onChange={(e) => setVariant(e.target.value)}>
            {VARIANTS.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <button type="submit" disabled={loading || !ticket.trim()}>
            {loading ? 'Working…' : 'Triage'}
          </button>
        </div>
      </form>

      <div aria-live="polite">
        {loading && <p className="muted">Waiting for the model: {seconds}s. This can take a few minutes.</p>}
        {outcome && <Result outcome={outcome} draft={current} busy={busy} onDecide={decide} />}
        {decisionError && <p className="notice">{decisionError}</p>}
      </div>

      <Tracker tickets={tracker.tickets} pending={pending} busy={busy} onDecide={decide} />
    </main>
  );
}
