import { createLlm } from '../llm/gemini.js';
import { generateTriage } from './generate.js';
import { buildTicketPrompt, SYSTEM_PROMPT } from './prompts.js';

/** Triage with the ticket text only: no retrieval, no tools. */
export function triageBaseline(ticket, { llm = createLlm() } = {}) {
  return generateTriage({ llm, system: SYSTEM_PROMPT, prompt: buildTicketPrompt(ticket) });
}
