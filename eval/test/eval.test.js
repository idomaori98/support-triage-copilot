import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { runEval } from '../runner.js';
import { median, toCsv } from '../score.js';

const cases = [
  { id: 'D1', ticket: 'ticket one', expected: { status: 'recommend', evidence_ids: ['A#a'], decision: 'SECRET' } },
  { id: 'D2', ticket: 'ticket two', expected: { status: 'needs_info', evidence_ids: ['B#b'] } },
];
const answer = (status = 'recommend') => ({
  ok: true,
  result: { status, evidence_ids: ['A#a'], follow_up_draft: null },
  meta: { latencyMs: 1000, retrieved: [{ sectionId: 'A#a' }] },
});
const failure = (code) => ({ ok: false, error: { code, details: ['x'] }, meta: { latencyMs: 5 } });

let dir;
beforeEach(() => (dir = mkdtempSync(path.join(tmpdir(), 'eval-'))));
afterEach(() => rmSync(dir, { recursive: true, force: true }));

const fakes = () => ({ baseline: vi.fn(async () => answer()), rag: vi.fn(async () => answer()) });
const run = (variants, extra) => runEval({ cases, variants, dir, model: 'm', log: () => {}, ...extra });
const read = (file) => readFileSync(path.join(dir, file), 'utf8');

describe('runEval', () => {
  it('gives the app only the ticket text', async () => {
    const variants = fakes();
    await run(variants);
    expect(variants.rag.mock.calls).toEqual([['ticket one'], ['ticket two']]);
  });

  it('scores routing, retrieval and latency per variant', async () => {
    const { rows, summary } = await run(fakes());
    expect(rows).toHaveLength(4);
    expect(summary[1]).toMatchObject({ variant: 'rag', routingCorrect: '1/2', allEvidenceRetrieved: '1/2', medianLatencyMs: 1000 });
    expect(rows[0]).toMatchObject({ variant: 'baseline', retrieved_ids: '', citation_ids: '' });
  });

  it('continues where it stopped, and stops at the limit', async () => {
    const variants = fakes();
    expect((await run(variants, { limit: 3 })).rows).toHaveLength(3);
    expect((await run(variants)).rows).toHaveLength(4);
    expect(variants.baseline.mock.calls.length + variants.rag.mock.calls.length).toBe(4);
  });

  it('does not save service failures, and stops when the quota is used up', async () => {
    const variants = { baseline: vi.fn(async () => failure('llm_failed')), rag: vi.fn(async () => failure('quota_exceeded')) };
    expect((await run(variants)).rows).toEqual([]);
    expect(variants.baseline).toHaveBeenCalledTimes(1);
    expect(variants.rag).toHaveBeenCalledTimes(1);
  });

  it('counts an invalid model answer as a wrong one', async () => {
    const { rows } = await run({ baseline: async () => failure('invalid_output') });
    expect(rows[0]).toMatchObject({ actual_status: 'invalid_output', routing_correct: 'no' });
  });

  it('keeps the human review when the reports are rebuilt', async () => {
    await run(fakes());
    writeFileSync(path.join(dir, 'review.json'), JSON.stringify({ 'D1:rag': { supported: 'yes' } }));
    const { rows } = await run(fakes());
    expect(rows.find((r) => r.case_id === 'D1' && r.variant === 'rag').supporting_evidence).toBe('yes');
  });

  it('refuses to mix results of two models', async () => {
    await run(fakes());
    await expect(run(fakes(), { model: 'other' })).rejects.toThrow('new --run name');
  });

  it('writes the course CSV columns', async () => {
    await run(fakes());
    const template = readFileSync(new URL('../../case-pack/eval/results-template.csv', import.meta.url), 'utf8');
    expect(read('results.csv').split('\n')[0]).toBe(template.split(/\r?\n/)[0]);
    expect(read('results.csv')).not.toContain('SECRET');
  });
});

it('median and CSV escaping', () => {
  expect(median([5, 1, 3])).toBe(3);
  expect(median([4, 2])).toBe(3);
  expect(toCsv([{ case_id: 'a,"b"' }])).toContain('"a,""b"""');
});
