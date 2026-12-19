import { useEffect, useState } from 'react';
import { submitTicket } from './api.js';
import Result from './Result.jsx';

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
    setOutcome(await submitTicket({ ticket, variant }));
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
        {outcome && <Result outcome={outcome} />}
      </div>
    </main>
  );
}
