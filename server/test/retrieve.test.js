import { describe, expect, it, vi } from 'vitest';
import { retrieve } from '../src/rag/retrieve.js';

const row = {
  section_id: 'DOC#a', doc_id: 'DOC', doc_title: 'Doc', status: 'current',
  title: 'A', content: 'text', similarity: 0.7,
};
const setup = () => ({
  llm: { embed: vi.fn(async () => [[1, 2, 3]]) },
  store: { search: vi.fn(async () => [row]) },
});

describe('retrieve', () => {
  it('embeds the query as a search query, not as a document', async () => {
    const deps = setup();
    await retrieve('why?', deps);
    expect(deps.llm.embed).toHaveBeenCalledWith(['why?'], { taskType: 'RETRIEVAL_QUERY' });
  });

  it('leaves archived sections out by default', async () => {
    const deps = setup();
    await retrieve('why?', deps);
    expect(deps.store.search).toHaveBeenCalledWith([1, 2, 3], { topK: 5, includeArchived: false });
  });

  it('includes archived sections only when asked', async () => {
    const deps = setup();
    await retrieve('why?', { ...deps, includeArchived: true });
    expect(deps.store.search.mock.calls[0][1].includeArchived).toBe(true);
  });

  it('returns sections in the same shape as ingestion, plus similarity', async () => {
    expect(await retrieve('why?', setup())).toEqual([{
      sectionId: 'DOC#a', docId: 'DOC', docTitle: 'Doc', status: 'current',
      title: 'A', content: 'text', similarity: 0.7,
    }]);
  });

  it('rejects an empty query before calling the API', async () => {
    const deps = setup();
    await expect(retrieve('   ', deps)).rejects.toThrow('empty');
    expect(deps.llm.embed).not.toHaveBeenCalled();
  });
});
