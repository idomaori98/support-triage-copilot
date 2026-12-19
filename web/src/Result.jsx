import DraftActions from './DraftActions.jsx';
import Trace from './Trace.jsx';

export default function Result({ outcome, draft, busy, onDecide }) {
  if (!outcome.ok) {
    const meta = outcome.meta;
    const { code, message, details = [] } = outcome.error;
    return (
      <section className="card error">
        <h2>Triage failed</h2>
        <p>{message}</p>
        <p className="muted">
          <code>{code}</code>
        </p>
        {details.length > 0 && (
          <ul>
            {details.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        )}
        {meta && <Trace meta={meta} />}
      </section>
    );
  }

  const { result, meta } = outcome;
  const draftFields = result.follow_up_draft && Object.entries(result.follow_up_draft);

  return (
    <section className="card">
      <span className={`status ${result.status}`}>{result.status}</span>
      {meta.fallback && (
        <p className="notice">The agent failed ({meta.fallback.error.code}). The RAG workflow answered instead.</p>
      )}
      {meta.removedCitations?.length > 0 && (
        <p className="notice">Removed citations that were not retrieved: {meta.removedCitations.join(', ')}</p>
      )}

      <h2>Summary</h2>
      <p>{result.summary}</p>

      {result.next_action && (
        <>
          <h2>Reply to the customer</h2>
          <p>{result.next_action}</p>
        </>
      )}
      {result.question && (
        <>
          <h2>Ask the customer</h2>
          <p>{result.question}</p>
        </>
      )}

      <h2>Evidence</h2>
      {result.evidence_ids.length === 0 ? (
        <p className="muted">None cited.</p>
      ) : (
        <ul className="chips">
          {result.evidence_ids.map((id) => (
            <li key={id}>
              <code>{id}</code>
            </li>
          ))}
        </ul>
      )}

      {draftFields && (
        <>
          <h2>Follow-up draft</h2>
          {draft && (
            <p className="muted">
              <code>{draft.draftId}</code> is <strong>{draft.status}</strong>.
              {draft.status === 'pending' && ' No ticket is created without approval.'}
            </p>
          )}
          <dl>
            {draftFields.map(([name, value]) => (
              <div key={name}>
                <dt>{name.replaceAll('_', ' ')}</dt>
                <dd>{(Array.isArray(value) ? value.join(', ') : value) || '—'}</dd>
              </div>
            ))}
          </dl>
          {draft && <DraftActions draft={draft} busy={busy} onDecide={onDecide} />}
        </>
      )}

      <Trace meta={meta} />

      <p className="muted">
        {(meta.latencyMs / 1000).toFixed(1)}s{meta.variant === 'agent' && `, ${meta.steps} agent steps`}
      </p>
    </section>
  );
}
