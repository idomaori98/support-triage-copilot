import { createLlm } from '../llm/gemini.js';
import { findCitationProblems, removeInvalidCitations } from '../rag/citations.js';
import { retrieve } from '../rag/retrieve.js';
import { createKbStore } from '../rag/supabase.js';
import { getAccountContext } from './account-context.js';
import { generateTriage } from './generate.js';
import { buildRagPrompt, SYSTEM_PROMPT } from './prompts.js';

/** Triage with retrieval: search the knowledge base first, then one model call with what was found. */
export async function triageRag(ticket, { llm = createLlm(), store = createKbStore(), lookup } = {}) {
  const startedAt = Date.now();
  // Runs in parallel with the search. It reports problems in its result and does not throw.
  const accountPromise = getAccountContext(ticket, { lookup });

  let sections;
  try {
    sections = await retrieve(ticket, { llm, store });
  } catch (err) {
    return {
      ok: false,
      error: { code: 'retrieval_failed', message: 'The knowledge base could not be searched.', details: [err.message] },
      meta: { repairs: 0, latencyMs: Date.now() - startedAt, retrieved: [], accountLookup: await accountPromise },
    };
  }

  const account = await accountPromise;
  const allowedIds = sections.map((s) => s.sectionId);
  const generated = await generateTriage({
    llm,
    system: SYSTEM_PROMPT,
    prompt: buildRagPrompt(ticket, sections, account),
    check: (result) => findCitationProblems(result, allowedIds),
  });
  const { outcome, removedCitations } = settle(generated, allowedIds);

  return {
    ...outcome,
    meta: {
      ...outcome.meta,
      removedCitations,
      accountLookup: account,
      // Includes the search and the lookup, so it is comparable with the baseline's total time.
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
