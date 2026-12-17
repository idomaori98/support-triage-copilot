import { describe, expect, it, vi } from 'vitest';
import { triageRag } from '../src/triage/rag.js';

const answer = {
  status: 'recommend',
  summary: 'Missing header.',
  evidence_ids: ['IMP-01#missing-email-header'],
  account_id: null,
  next_action: 'Add the header and retry.',
  question: null,
  follow_up_draft: null,
};
const row = {
  section_id: 'IMP-01#missing-email-header', doc_id: 'IMP-01', doc_title: 'Imports', status: 'current',
  title: 'Missing email header', content: 'IMPORT_101 means the header is missing.', similarity: 0.8,
};
const setup = () => ({
  llm: {
    embed: vi.fn(async () => [[1, 2, 3]]),
    generateJson: vi.fn(async () => ({ text: JSON.stringify(answer) })),
  },
  store: { search: vi.fn(async () => [row]) },
});

describe('triageRag', () => {
  it('puts the retrieved sections and the ticket in the prompt', async () => {
    const deps = setup();
    await triageRag('Upload fails', deps);
    const { prompt } = deps.llm.generateJson.mock.calls[0][0];
    expect(prompt).toContain('<section id="IMP-01#missing-email-header"');
    expect(prompt).toContain('IMPORT_101 means the header is missing.');
    expect(prompt).toContain('<ticket>\nUpload fails\n</ticket>');
  });

  it('searches current sections only', async () => {
    const deps = setup();
    await triageRag('Upload fails', deps);
    expect(deps.store.search.mock.calls[0][1].includeArchived).toBe(false);
  });

  it('returns the answer and what was retrieved', async () => {
    const outcome = await triageRag('Upload fails', setup());
    expect(outcome).toMatchObject({
      ok: true,
      result: answer,
      meta: { retrieved: [{ sectionId: 'IMP-01#missing-email-header', similarity: 0.8 }] },
    });
  });

  it('fails explicitly, without asking the model, when the search fails', async () => {
    const deps = setup();
    deps.store.search.mockRejectedValue(new Error('Supabase: project is paused'));
    const outcome = await triageRag('Upload fails', deps);
    expect(outcome).toMatchObject({ ok: false, error: { code: 'retrieval_failed' } });
    expect(deps.llm.generateJson).not.toHaveBeenCalled();
  });
});
