import { config } from '../config.js';

/**
 * Finds the knowledge-base sections closest in meaning to `query`, best first.
 * Archived sections are left out unless `includeArchived` is true.
 */
export async function retrieve(query, { llm, store, topK = config.rag.topK, includeArchived = false }) {
  if (!query?.trim()) throw new Error('Query is empty');

  const [vector] = await llm.embed([query], { taskType: 'RETRIEVAL_QUERY' });
  const rows = await store.search(vector, { topK, includeArchived });

  return rows.map((row) => ({
    sectionId: row.section_id,
    docId: row.doc_id,
    docTitle: row.doc_title,
    status: row.status,
    title: row.title,
    content: row.content,
    similarity: row.similarity,
  }));
}
