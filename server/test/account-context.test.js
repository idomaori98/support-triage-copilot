import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { config } from '../src/config.js';
import { accountToLookUp, getAccountContext } from '../src/triage/account-context.js';
import { triageBaseline } from '../src/triage/baseline.js';
import { triageRag } from '../src/triage/rag.js';

describe('accountToLookUp', () => {
  const cases = JSON.parse(readFileSync(config.paths.evalCases, 'utf8'));
  it.each(cases.map((c) => [c.id, c.ticket, c.expected.account_lookup?.account_id ?? null]))(
    '%s',
    (_id, ticket, expected) => expect(accountToLookUp(ticket)).toBe(expected),
  );
});

it('does not call the lookup when it is not needed', async () => {
  const lookup = vi.fn();
  expect(await getAccountContext('My CSV upload fails', { lookup })).toBeNull();
  expect(lookup).not.toHaveBeenCalled();
});

describe.each([
  ['baseline', triageBaseline],
  ['rag', triageRag],
])('%s with an account lookup', (_name, triage) => {
  const answer = {
    status: 'needs_info', summary: 's', evidence_ids: [], account_id: null,
    next_action: null, question: 'q', follow_up_draft: null,
  };
  const promptFor = async (lookupResult) => {
    const generateJson = vi.fn(async () => ({ text: JSON.stringify(answer) }));
    const outcome = await triage('A104 lost its export after switching plans', {
      llm: { generateJson, embed: async () => [[1]] },
      store: { search: async () => [] },
      lookup: async () => lookupResult,
    });
    expect(outcome.meta.accountLookup).toEqual({ accountId: 'A104', ...lookupResult });
    return generateJson.mock.calls[0][0].prompt;
  };

  it('gives the model the account record', async () => {
    expect(await promptFor({ outcome: 'found', account: { plan: 'starter' } })).toContain('"plan": "starter"');
  });
  it('tells the model the account does not exist', async () => {
    expect(await promptFor({ outcome: 'not_found' })).toContain('no account with ID A104 exists');
  });
  it.each(['timeout', 'error'])('tells the model not to assume anything on %s', async (outcome) => {
    const prompt = await promptFor({ outcome, message: 'x' });
    expect(prompt).toContain('unavailable right now');
    expect(prompt).not.toContain('no account with ID');
  });
});
