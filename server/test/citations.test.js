import { describe, expect, it, vi } from 'vitest';
import { findCitationProblems, removeInvalidCitations } from '../src/rag/citations.js';
import { triageRag } from '../src/triage/rag.js';

const REAL = 'BILL-01#review-window';
const FAKE = 'BILL-07#instant-refund';

const recommend = (ids) => ({
  status: 'recommend', summary: 's', evidence_ids: ids, account_id: null,
  next_action: 'reply', question: null, follow_up_draft: null,
});
const escalate = (draftIds) => ({
  status: 'escalate', summary: 's', evidence_ids: [], account_id: null, next_action: null, question: null,
  follow_up_draft: { title: 't', summary: 's', reason: 'r', evidence_ids: draftIds, account_id: null, job_id: null, elapsed_time: null },
});

describe('findCitationProblems', () => {
  it('accepts a citation that was retrieved', () => {
    expect(findCitationProblems(recommend([REAL]), [REAL])).toEqual([]);
  });
  it('rejects a citation that was not retrieved', () => {
    expect(findCitationProblems(recommend([REAL, FAKE]), [REAL])).toEqual([expect.stringContaining(FAKE)]);
  });
  it('checks the citations inside a follow-up draft too', () => {
    expect(findCitationProblems(escalate([FAKE]), [REAL])).toEqual([expect.stringContaining('follow_up_draft')]);
  });
  it('rejects a recommendation with no evidence', () => {
    expect(findCitationProblems(recommend([]), [REAL])).toEqual([expect.stringContaining('at least one')]);
  });
  it('allows escalating with no evidence', () => {
    expect(findCitationProblems(escalate([]), [REAL])).toEqual([]);
  });
});

describe('removeInvalidCitations', () => {
  it('keeps the valid IDs and reports the removed ones, without changing the input', () => {
    const input = recommend([REAL, FAKE]);
    expect(removeInvalidCitations(input, [REAL])).toEqual({ result: recommend([REAL]), removed: [FAKE] });
    expect(input.evidence_ids).toEqual([REAL, FAKE]);
  });
});

describe('triageRag citations', () => {
  const run = async (...answers) => {
    const generateJson = vi.fn();
    for (const answer of answers) generateJson.mockResolvedValueOnce({ text: JSON.stringify(answer) });
    const llm = { generateJson, embed: async () => [[1]] };
    const store = { search: async () => [{ section_id: REAL, title: 't', content: 'c', similarity: 0.7 }] };
    return { outcome: await triageRag('refund?', { llm, store }), generateJson };
  };

  it('asks the model to fix an invented citation', async () => {
    const { outcome, generateJson } = await run(recommend([FAKE]), recommend([REAL]));
    expect(generateJson.mock.calls[1][0].prompt).toContain(FAKE);
    expect(outcome).toMatchObject({ ok: true, result: recommend([REAL]), meta: { repairs: 1, removedCitations: [] } });
  });
  it('drops and reports an invented citation that survives the repair', async () => {
    const { outcome } = await run(recommend([REAL, FAKE]), recommend([REAL, FAKE]));
    expect(outcome).toMatchObject({ ok: true, result: recommend([REAL]), meta: { removedCitations: [FAKE] } });
  });
  it('fails if a recommendation has no real evidence left', async () => {
    const { outcome } = await run(recommend([FAKE]), recommend([FAKE]));
    expect(outcome).toMatchObject({ ok: false, error: { code: 'invalid_output' } });
    expect(outcome.result).toBeUndefined();
  });
});
