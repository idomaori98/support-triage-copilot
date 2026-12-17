import { createHash } from 'node:crypto';
import { config } from '../config.js';

/** The text that gets embedded. Titles are included because they carry meaning too. */
export function embeddingText({ docTitle, title, content }) {
  return `${docTitle}\n${title}\n\n${content}`;
}

/** Fingerprint of a section. Changes if its text, its status or the embedding setup changes. */
export function contentHash(section, { model, dimensions }) {
  const parts = [model, dimensions, section.status, embeddingText(section)];
  return createHash('sha256').update(JSON.stringify(parts)).digest('hex');
}

/**
 * Makes the stored sections match `sections`: embeds new and changed ones,
 * skips unchanged ones and removes the ones that no longer exist.
 */
export async function indexSections({
  sections,
  llm,
  store,
  model = config.gemini.embeddingModel,
  dimensions = config.gemini.embeddingDimensions,
}) {
  // An empty list is almost certainly a wrong path, and would wipe the table.
  if (sections.length === 0) throw new Error('No sections to index');

  const stored = await store.getHashes();
  const hashed = sections.map((section) => ({ section, hash: contentHash(section, { model, dimensions }) }));
  const changed = hashed.filter(({ section, hash }) => stored.get(section.sectionId) !== hash);

  if (changed.length > 0) {
    const vectors = await llm.embed(
      changed.map(({ section }) => embeddingText(section)),
      { taskType: 'RETRIEVAL_DOCUMENT' },
    );
    await store.upsert(
      changed.map(({ section, hash }, i) => ({
        section_id: section.sectionId,
        doc_id: section.docId,
        doc_title: section.docTitle,
        status: section.status,
        title: section.title,
        content: section.content,
        content_hash: hash,
        embedding: vectors[i],
      })),
    );
  }

  const ids = new Set(sections.map((s) => s.sectionId));
  const removed = [...stored.keys()].filter((id) => !ids.has(id));
  if (removed.length > 0) await store.remove(removed);

  return { embedded: changed.length, skipped: sections.length - changed.length, removed: removed.length };
}
