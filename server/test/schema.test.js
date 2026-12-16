import { describe, expect, it } from 'vitest';
import { TriageResult } from '../src/triage/schema.js';

const base = {
  status: 'recommend',
  summary: 'CSV import fails because the email header is missing.',
  evidence_ids: [],
  account_id: null,
  next_action: 'Add a column named email and retry.',
  question: null,
  follow_up_draft: null,
};
const draft = {
  title: 'Stuck export J381',
  summary: 'Scheduled export stuck for three hours.',
  reason: 'Over the escalation threshold.',
  evidence_ids: [],
  account_id: 'A207',
  job_id: 'J381',
  elapsed_time: '3 hours',
};
const isValid = (changes) => TriageResult.safeParse({ ...base, ...changes }).success;

describe('TriageResult', () => {
  it.each([
    ['recommend with a next action', {}, true],
    ['recommend without a next action', { next_action: null }, false],
    ['needs_info with a question', { status: 'needs_info', question: 'Which IdP?' }, true],
    ['needs_info without a question', { status: 'needs_info' }, false],
    ['needs_info with a blank question', { status: 'needs_info', question: '  ' }, false],
    ['escalate with a draft', { status: 'escalate', follow_up_draft: draft }, true],
    ['escalate without a draft', { status: 'escalate' }, false],
    ['recommend with a draft', { follow_up_draft: draft }, false],
    ['an unknown status', { status: 'maybe' }, false],
    ['a missing summary', { summary: undefined }, false],
  ])('%s -> valid: %s', (_name, changes, expected) => {
    expect(isValid(changes)).toBe(expected);
  });
});
