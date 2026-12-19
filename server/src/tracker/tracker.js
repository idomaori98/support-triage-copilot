import { createHash } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import { config } from '../config.js';

const SCHEMA = `
  create table if not exists drafts (
    draft_id   text primary key,
    draft      text not null,
    status     text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
    created_at text not null,
    decided_at text
  );
  create table if not exists tickets (
    ticket_id  integer primary key autoincrement,
    draft_id   text not null unique references drafts (draft_id),
    draft      text not null,
    created_at text not null
  );
`;

/**
 * The same ticket text about the same account, job and evidence always gets the same ID.
 * The wording the model chose (title, summary, reason) is left out, because it changes between runs.
 */
export function draftId(ticketText, draft) {
  const normalize = (value) => (value ?? '').trim().replace(/\s+/g, ' ').toLowerCase();
  const parts = [
    normalize(ticketText),
    normalize(draft.account_id),
    normalize(draft.job_id),
    [...draft.evidence_ids].sort(),
  ];
  return `DR-${createHash('sha256').update(JSON.stringify(parts)).digest('hex').slice(0, 16)}`;
}

export class TrackerError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'TrackerError';
    this.code = code;
  }
}

/**
 * Local storage of follow-up drafts and approved tickets.
 * `approve` is the only way a ticket is created, and only an operator action may call it.
 */
export function createTracker({ file = config.paths.tracker } = {}) {
  if (file !== ':memory:') mkdirSync(path.dirname(file), { recursive: true });
  const db = new Database(file);
  db.pragma('foreign_keys = ON');
  db.exec(SCHEMA);
  const now = () => new Date().toISOString();

  const toDraft = (row) =>
    row && { draftId: row.draft_id, status: row.status, ...JSON.parse(row.draft) };
  const toTicket = (row) =>
    row && { ticketId: row.ticket_id, draftId: row.draft_id, createdAt: row.created_at, ...JSON.parse(row.draft) };

  const getDraft = (id) => toDraft(db.prepare('select * from drafts where draft_id = ?').get(id));
  const getTicket = (id) => toTicket(db.prepare('select * from tickets where draft_id = ?').get(id));

  function existing(id) {
    const draft = getDraft(id);
    if (!draft) throw new TrackerError('not_found', `No draft with ID ${id}`);
    return draft;
  }

  const setStatus = (id, status) =>
    db.prepare('update drafts set status = ?, decided_at = ? where draft_id = ?').run(status, now(), id);

  return {
    /** Stores a proposed follow-up as pending. Saving the same one again changes nothing. */
    saveDraft(ticketText, draft) {
      const id = draftId(ticketText, draft);
      db.prepare('insert or ignore into drafts (draft_id, draft, created_at) values (?, ?, ?)').run(
        id,
        JSON.stringify(draft),
        now(),
      );
      return getDraft(id);
    },

    /** Creates the ticket of a draft. Approving again returns the same ticket. */
    approve: db.transaction((id) => {
      const draft = existing(id);
      if (draft.status === 'rejected') throw new TrackerError('already_rejected', `Draft ${id} was rejected`);
      if (draft.status === 'pending') {
        db.prepare('insert into tickets (draft_id, draft, created_at) select draft_id, draft, ? from drafts where draft_id = ?')
          .run(now(), id);
        setStatus(id, 'approved');
      }
      return getTicket(id);
    }),

    /** Rejects a pending draft. No ticket is created. */
    reject: db.transaction((id) => {
      const draft = existing(id);
      if (draft.status === 'approved') throw new TrackerError('already_approved', `Draft ${id} already has a ticket`);
      if (draft.status === 'pending') setStatus(id, 'rejected');
      return getDraft(id);
    }),

    getDraft,
    listDrafts: () => db.prepare('select * from drafts order by created_at').all().map(toDraft),
    listTickets: () => db.prepare('select * from tickets order by ticket_id').all().map(toTicket),
    close: () => db.close(),
  };
}
