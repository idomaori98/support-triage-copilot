import { createLlm } from '../llm/gemini.js';
import { findCitationProblems, removeInvalidCitations } from '../rag/citations.js';
import { retrieve } from '../rag/retrieve.js';
import { createKbStore } from '../rag/supabase.js';
import { generateTriage } from './generate.js';
import { buildRagPrompt, SYSTEM_PROMPT } from './prompts.js';

/** Triage with retrieval: search the knowledge base first, then one model call with what was found. */
export async function triageRag(ticket, { llm = createLlm(), store = createKbStore() } = {}) {
  const startedAt = Date.now();

  let sections;
  try {
    sections = await retrieve(ticket, { llm, store });
  } catch (err) {
    return {
      ok: false,
      error: { code: 'retrieval_failed', message: 'The knowledge base could not be searched.', details: [err.message] },
      meta: { repairs: 0, latencyMs: Date.now() - startedAt, retrieved: [] },
    };
  }

  const allowedIds = sections.map((s) => s.sectionId);
  const generated = await generateTriage({
    llm,
    system: SYSTEM_PROMPT,
    prompt: buildRagPrompt(ticket, sections),
    check: (result) => findCitationProblems(result, allowedIds),
  });
  const { outcome, removedCitations } = settle(generated, allowedIds);

  return {
    ...outcome,
    meta: {
      ...outcome.meta,
      removedCitations,
      // Includes the search, so it is comparable with the baseline's total time.
      latencyMs: Date.now() - startedAt,
      retrieved: sections.map(({ sectionId, similarity }) => ({ sectionId, similarity })),
    },
  };
}

/**
 * If the citations are still wrong after the repair attempt, drop the invalid ones.
 * The answer survives only if it is valid without them: a recommendation with no evidence left is a failure.
 */
function settle(generated, allowedIds) {
  const { rejected, ...outcome } = generated;
  if (!rejected) return { outcome, removedCitations: [] };

  const { result, removed } = removeInvalidCitations(rejected, allowedIds);
  if (findCitationProblems(result, allowedIds).length > 0) return { outcome, removedCitations: [] };
  return { outcome: { ok: true, result, meta: outcome.meta }, removedCitations: removed };
}
