import { describe, expect, it, vi } from 'vitest';
import { contentHash, indexSections } from '../src/rag/index-kb.js';

const opts = { model: 'm', dimensions: 3 };
const section = (id, content = 'text') => ({
  sectionId: id, docId: 'DOC', docTitle: 'Doc', status: 'current', title: 'T', content,
});
const setup = (storedSections = []) => ({
  llm: { embed: vi.fn(async (texts) => texts.map(() => [1, 2, 3])) },
  store: {
    getHashes: async () => new Map(storedSections.map((s) => [s.sectionId, contentHash(s, opts)])),
    upsert: vi.fn(),
    remove: vi.fn(),
  },
});
const run = (sections, deps) => indexSections({ sections, ...deps, ...opts });

describe('indexSections', () => {
  const a = section('DOC#a');
  const b = section('DOC#b');

  it('embeds everything when the table is empty', async () => {
    const deps = setup();
    expect(await run([a, b], deps)).toEqual({ embedded: 2, skipped: 0, removed: 0 });
    expect(deps.llm.embed.mock.calls[0][1]).toEqual({ taskType: 'RETRIEVAL_DOCUMENT' });
  });

  it('makes no calls when nothing changed', async () => {
    const deps = setup([a, b]);
    expect(await run([a, b], deps)).toEqual({ embedded: 0, skipped: 2, removed: 0 });
    expect(deps.llm.embed).not.toHaveBeenCalled();
    expect(deps.store.upsert).not.toHaveBeenCalled();
  });

  it('embeds only the section that changed', async () => {
    const deps = setup([a, b]);
    await run([a, section('DOC#b', 'edited')], deps);
    expect(deps.store.upsert.mock.calls[0][0].map((r) => r.section_id)).toEqual(['DOC#b']);
  });

  it('re-indexes a section whose status changed', async () => {
    const deps = setup([a]);
    expect((await run([{ ...a, status: 'archived' }], deps)).embedded).toBe(1);
  });

  it('removes rows of sections that no longer exist', async () => {
    const deps = setup([a, b]);
    await run([a], deps);
    expect(deps.store.remove).toHaveBeenCalledWith(['DOC#b']);
  });

  it('refuses to run on an empty list, which would wipe the table', async () => {
    await expect(run([], setup([a]))).rejects.toThrow('No sections');
  });

  it('writes nothing when embedding fails', async () => {
    const deps = setup();
    deps.llm.embed.mockRejectedValue(new Error('503'));
    await expect(run([a], deps)).rejects.toThrow('503');
    expect(deps.store.upsert).not.toHaveBeenCalled();
  });
});
