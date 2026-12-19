import { createLlm } from '../llm/gemini.js';
import { getAccountContext } from './account-context.js';
import { generateTriage } from './generate.js';
import { buildTicketPrompt, SYSTEM_PROMPT } from './prompts.js';

/** Triage without retrieval. Gets the same account lookup as the RAG variant, so the two are comparable. */
export async function triageBaseline(ticket, { llm = createLlm(), lookup } = {}) {
  const startedAt = Date.now();
  const account = await getAccountContext(ticket, { lookup });
  const outcome = await generateTriage({ llm, system: SYSTEM_PROMPT, prompt: buildTicketPrompt(ticket, account) });
  return { ...outcome, meta: { ...outcome.meta, latencyMs: Date.now() - startedAt, accountLookup: account } };
}
