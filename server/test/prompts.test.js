import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { config } from '../src/config.js';
import { buildTicketPrompt, SYSTEM_PROMPT } from '../src/triage/prompts.js';

it('wraps the ticket text in ticket tags', () => {
  expect(buildTicketPrompt('Export is stuck')).toBe('<ticket>\nExport is stuck\n</ticket>');
});

it('does not leak knowledge-base answers or expected results into the baseline prompt', () => {
  const cases = JSON.parse(readFileSync(config.paths.evalCases, 'utf8'));
  for (const { expected } of cases) {
    expect(SYSTEM_PROMPT).not.toContain(expected.decision);
    for (const id of expected.evidence_ids) expect(SYSTEM_PROMPT).not.toContain(id);
  }
  expect(SYSTEM_PROMPT).not.toMatch(/IMPORT_101|14 (calendar )?days|two hours|30 minutes/i);
});
