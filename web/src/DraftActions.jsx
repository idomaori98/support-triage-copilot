/** The only buttons that create or refuse a ticket. */
export default function DraftActions({ draft, busy, onDecide }) {
  return (
    <div className="decide">
      <button type="button" disabled={busy || draft.status === 'rejected'} onClick={() => onDecide(draft.draftId, 'approve')}>
        {draft.status === 'approved' ? 'Approve again' : 'Approve'}
      </button>
      <button type="button" className="secondary" disabled={busy || draft.status !== 'pending'} onClick={() => onDecide(draft.draftId, 'reject')}>
        Reject
      </button>
    </div>
  );
}
