import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createTracker, draftId } from '../src/tracker/tracker.js';

const TICKET = 'For A207, our scheduled export has been stuck for three hours. The job ID is J381.';
const DRAFT = {
  title: 'Stuck export', summary: 'Export J381 is stuck', reason: 'Over the threshold',
  evidence_ids: ['EXP-03#escalation-threshold'], account_id: 'A207', job_id: 'J381', elapsed_time: 'three hours',
};

// Every test gets its own empty storage directory, as the assignment asks.
let dir;
let tracker;
const open = () => createTracker({ file: path.join(dir, 'tracker.db') });
beforeEach(() => {
  dir = mkdtempSync(path.join(tmpdir(), 'tracker-'));
  tracker = open();
});
afterEach(() => {
  tracker.close();
  rmSync(dir, { recursive: true, force: true });
});

const count = () => tracker.listTickets().length;
const save = () => tracker.saveDraft(TICKET, DRAFT).draftId;

describe('D3 approval checks', () => {
  it('a pending draft creates no ticket', () => {
    expect(tracker.saveDraft(TICKET, DRAFT).status).toBe('pending');
    expect(count()).toBe(0);
  });

  it('approving creates one ticket with the draft fields', () => {
    const id = save();
    expect(tracker.approve(id)).toMatchObject({ draftId: id, ...DRAFT });
    expect(count()).toBe(1);
  });

  it('rejecting creates no ticket', () => {
    expect(tracker.reject(save()).status).toBe('rejected');
    expect(count()).toBe(0);
  });

  it('approving the same draft twice creates one ticket', () => {
    const id = save();
    const first = tracker.approve(id);
    expect(tracker.approve(id)).toEqual(first);
    expect(count()).toBe(1);
  });
});

describe('tracker', () => {
  it('keeps the decision when the same draft is proposed again', () => {
    tracker.approve(save());
    expect(tracker.saveDraft(TICKET, { ...DRAFT, title: 'Reworded' })).toMatchObject({ status: 'approved' });
    expect(count()).toBe(1);
  });

  it('remembers tickets after a restart', () => {
    const id = save();
    tracker.approve(id);
    tracker.close();
    tracker = open();
    tracker.approve(id);
    expect(count()).toBe(1);
  });

  it.each([
    ['approving a rejected draft', 'reject', 'approve', 'already_rejected'],
    ['rejecting an approved draft', 'approve', 'reject', 'already_approved'],
  ])('refuses %s', (_name, first, second, code) => {
    const id = save();
    tracker[first](id);
    expect(() => tracker[second](id)).toThrow(expect.objectContaining({ code }));
  });

  it('refuses an unknown draft ID', () => {
    expect(() => tracker.approve('DR-nope')).toThrow(expect.objectContaining({ code: 'not_found' }));
  });
});

describe('draftId', () => {
  it('ignores wording, spacing, case and evidence order', () => {
    const two = { ...DRAFT, evidence_ids: ['a', 'b'] };
    expect(draftId(`  ${TICKET.toUpperCase()} `, { ...two, title: 'x', evidence_ids: ['b', 'a'] })).toBe(draftId(TICKET, two));
  });

  it('differs for another job', () => {
    expect(draftId(TICKET, { ...DRAFT, job_id: 'J999' })).not.toBe(draftId(TICKET, DRAFT));
  });
});
