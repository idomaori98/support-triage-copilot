import DraftActions from './DraftActions.jsx';

export default function Tracker({ tickets, pending, busy, onDecide }) {
  return (
    <section className="card">
      <h2>Tickets in the tracker: {tickets.length}</h2>
      {tickets.length > 0 && (
        <ul className="rows">
          {tickets.map((t) => (
            <li key={t.ticketId}>
              <strong>#{t.ticketId}</strong> {t.title}
              <div className="muted">
                <code>{t.draftId}</code>
                {t.account_id && `, account ${t.account_id}`}
                {t.job_id && `, job ${t.job_id}`}
              </div>
            </li>
          ))}
        </ul>
      )}

      {pending.length > 0 && (
        <>
          <h2>Other drafts waiting for a decision</h2>
          <ul className="rows">
            {pending.map((draft) => (
              <li key={draft.draftId}>
                {draft.title}
                <div className="muted">
                  <code>{draft.draftId}</code>
                </div>
                <DraftActions draft={draft} busy={busy} onDecide={onDecide} />
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
