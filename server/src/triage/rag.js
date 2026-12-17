import { createLlm } from '../llm/gemini.js';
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

  const outcome = await generateTriage({ llm, system: SYSTEM_PROMPT, prompt: buildRagPrompt(ticket, sections) });
  return {
    ...outcome,
    meta: {
      ...outcome.meta,
      // Includes the search, so it is comparable with the baseline's total time.
      latencyMs: Date.now() - startedAt,
      retrieved: sections.map(({ sectionId, similarity }) => ({ sectionId, similarity })),
    },
  };
}
