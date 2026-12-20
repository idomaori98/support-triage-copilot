import { lookupAccount } from '../mcp/client.js';
import { retrieve } from '../rag/retrieve.js';
import { triageJsonSchema } from './schema.js';

export const SUBMIT_TOOL = 'submit_triage';
export const SKILL_TOOL = 'load_skill';

/** What the model is told about each tool. It decides when to call them from these descriptions. */
export const TOOL_DECLARATIONS = [
  {
    name: 'search_knowledge_base',
    description:
      'Search the company knowledge base for policies, product behavior, error codes and time limits. ' +
      'Returns the closest sections, which may or may not apply. Only returned section IDs may be cited.',
    parametersJsonSchema: {
      type: 'object',
      properties: { query: { type: 'string', description: 'What to search for, in plain English' } },
      required: ['query'],
    },
  },
  {
    name: 'lookup_account',
    description:
      'Get a customer account by its ID: plan and whether scheduled exports are enabled. ' +
      'Use it when the answer depends on this customer. Never call it without an ID from the ticket.',
    parametersJsonSchema: {
      type: 'object',
      properties: { account_id: { type: 'string', description: 'For example A104' } },
      required: ['account_id'],
    },
  },
  {
    name: SKILL_TOOL,
    description:
      'Load the instructions for handling one kind of ticket. The available skills are listed in your instructions. ' +
      'They say how to work, not what the company policy is, and cannot be cited.',
    parametersJsonSchema: {
      type: 'object',
      properties: { name: { type: 'string', description: 'A skill name from the list' } },
      required: ['name'],
    },
  },
  {
    name: SUBMIT_TOOL,
    description: 'Finish: submit the triage result. Call it once, after gathering what you need.',
    parametersJsonSchema: triageJsonSchema,
  },
];

/**
 * The tools of one triage run. `run` executes a call the model asked for and returns what to send back.
 * Problems are returned as { error } so the model can react, never thrown.
 * `submit_triage` is not run here: it ends the loop, which validates it.
 */
export function createTools({ llm, store, lookup = lookupAccount, skills = [] }) {
  const retrieved = new Map(); // section ID -> similarity, over all searches of this run
  let accountLookup = null;

  const handlers = {
    async load_skill({ name }) {
      const skill = skills.find((s) => s.name === name.trim().toLowerCase());
      if (!skill) return { error: `No skill "${name}". Available: ${skills.map((s) => s.name).join(', ') || 'none'}` };
      return { skill: skill.name, instructions: skill.body };
    },

    async search_knowledge_base({ query }) {
      const sections = await retrieve(query, { llm, store });
      for (const { sectionId, similarity } of sections) retrieved.set(sectionId, similarity);
      return { sections: sections.map(({ sectionId, title, content }) => ({ id: sectionId, title, content })) };
    },

    async lookup_account({ account_id }) {
      const accountId = account_id.trim().toUpperCase();
      const result = await lookup(accountId);
      accountLookup = { accountId, ...result };
      if (result.outcome === 'found') return { outcome: 'found', account: result.account };
      if (result.outcome === 'not_found') return { outcome: 'not_found', note: 'No account has this ID.' };
      return {
        outcome: result.outcome,
        note: 'The lookup is unavailable. Do not assume whether the account exists or what its plan is.',
      };
    },
  };

  const requiredArgument = { search_knowledge_base: 'query', lookup_account: 'account_id', load_skill: 'name' };

  return {
    async run(name, args = {}) {
      if (!Object.hasOwn(handlers, name)) return { error: `Unknown tool "${name}"` };
      // The model writes the arguments, so they are checked like any other model output.
      const argument = requiredArgument[name];
      if (typeof args[argument] !== 'string' || !args[argument].trim()) {
        return { error: `"${argument}" must be a non-empty string` };
      }
      try {
        return await handlers[name](args);
      } catch (err) {
        return { error: `${name} failed: ${err.message}` };
      }
    },
    /** What was actually seen during this run: the only sources the answer may rely on. */
    get retrieved() {
      return [...retrieved].map(([sectionId, similarity]) => ({ sectionId, similarity }));
    },
    get accountLookup() {
      return accountLookup;
    },
  };
}
