import { config } from '../config.js';
import { createLlm } from '../llm/gemini.js';
import { findCitationProblems } from '../rag/citations.js';
import { createKbStore } from '../rag/supabase.js';
import { loadSkills, skillCatalog } from '../skills/loader.js';
import { llmFailure, parseTriage } from './generate.js';
import { buildTicketPrompt, SYSTEM_PROMPT } from './prompts.js';
import { triageRag } from './rag.js';
import { createTools, SKILL_TOOL, SUBMIT_TOOL, TOOL_DECLARATIONS } from './tools.js';

export const AGENT_PROMPT = `${SYSTEM_PROMPT}

## Tools
- Work by calling tools. The "context" mentioned above is what the tools return.
- Search the knowledge base before stating any policy or product behavior. Search again with other words
  if the results do not cover the ticket.
- Look up the account only if the answer depends on it.
- When you have enough, call ${SUBMIT_TOOL}. You have a limited number of steps.`;

/** The prompt and tools of a run. With no skills, the agent is as it was without them. */
function setup(skills) {
  if (skills.length === 0) {
    return { system: AGENT_PROMPT, declarations: TOOL_DECLARATIONS.filter((t) => t.name !== SKILL_TOOL) };
  }
  const system = `${AGENT_PROMPT}

## Skills
Instructions for specific kinds of tickets. Load the ones that fit this ticket with ${SKILL_TOOL}, in your
first step, together with your other calls. Load none if none fits.
${skillCatalog(skills)}`;
  return { system, declarations: TOOL_DECLARATIONS };
}

/**
 * Triage where the model chooses which tools to call. One step is one model call.
 * The loop ends on a valid submit_triage, on a second invalid one, or at the step limit.
 * Never throws for model failures: returns { ok: false, error }.
 */
export async function triageAgent(
  ticket,
  {
    llm = createLlm(),
    store = createKbStore(),
    lookup,
    skills = loadSkills(),
    maxSteps = config.agent.maxSteps,
    maxRepairs = 1,
  } = {},
) {
  const startedAt = Date.now();
  const { system, declarations } = setup(skills);
  const tools = createTools({ llm, store, lookup, skills });
  const contents = [{ role: 'user', parts: [{ text: buildTicketPrompt(ticket) }] }];
  const trace = [];
  let repairs = 0;
  let steps = 0;

  const finish = (outcome) => ({
    ...outcome,
    meta: {
      steps,
      repairs,
      latencyMs: Date.now() - startedAt,
      retrieved: tools.retrieved,
      accountLookup: tools.accountLookup,
      trace,
    },
  });
  const failure = (code, message, details = []) => finish({ ok: false, error: { code, message, details } });

  while (steps < maxSteps) {
    steps++;
    let reply;
    try {
      reply = await llm.generateWithTools({
        system,
        contents,
        tools: declarations,
        // On the last step the model may only submit, so a run does not end with nothing.
        allowedTools: steps === maxSteps ? [SUBMIT_TOOL] : undefined,
      });
    } catch (err) {
      return finish({ ok: false, error: llmFailure(err) });
    }

    // Sent back exactly as received: it carries the model's reasoning state between steps.
    if (reply.content) contents.push(reply.content);
    if (reply.calls.length === 0) {
      trace.push({ step: steps, tool: null });
      contents.push({ role: 'user', parts: [{ text: `Call a tool. Finish with ${SUBMIT_TOOL}.` }] });
      continue;
    }

    // Only what the model had seen when it wrote this reply may be cited.
    const seenIds = tools.retrieved.map((s) => s.sectionId);
    const responses = [];

    for (const { id, name, args } of reply.calls) {
      let response;
      if (name === SUBMIT_TOOL) {
        const parsed = parseTriage(JSON.stringify(args ?? {}));
        const problems = parsed.result ? findCitationProblems(parsed.result, seenIds) : parsed.problems;
        trace.push({ step: steps, tool: name, problems });
        if (problems.length === 0) return finish({ ok: true, result: parsed.result });
        if (repairs >= maxRepairs) {
          return failure('invalid_output', 'The model did not return a valid triage result.', problems);
        }
        repairs++;
        response = { error: 'Rejected. Fix the problems and submit again.', problems };
      } else {
        response = await tools.run(name, args);
        trace.push({ step: steps, tool: name, args, response });
      }
      responses.push({ functionResponse: { id, name, response } });
    }
    contents.push({ role: 'user', parts: responses });
  }

  return failure('step_limit', `No valid result after ${maxSteps} steps.`);
}

/**
 * The agent, with the fixed RAG workflow as a safety net for when it fails.
 * `meta.variant` says which one answered; `meta.fallback` keeps what went wrong with the agent.
 */
export async function triageWithFallback(ticket, { llm = createLlm(), store = createKbStore(), ...options } = {}) {
  const startedAt = Date.now();
  const agent = await triageAgent(ticket, { llm, store, ...options });

  // With no quota left the workflow would fail too.
  if (agent.ok || agent.error.code === 'quota_exceeded') {
    return { ...agent, meta: { ...agent.meta, variant: 'agent' } };
  }

  const workflow = await triageRag(ticket, { llm, store, lookup: options.lookup });
  return {
    ...workflow,
    meta: {
      ...workflow.meta,
      variant: 'rag',
      latencyMs: Date.now() - startedAt,
      fallback: { error: agent.error, steps: agent.meta.steps, trace: agent.meta.trace },
    },
  };
}
