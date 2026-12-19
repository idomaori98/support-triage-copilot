import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { config } from '../config.js';

export const USAGE = `Usage:
  npm run triage -- "My CSV upload fails with IMPORT_101."
  npm run triage -- --case D4
  npm run triage -- --case D4 --rag
  npm run triage -- --case D1 --agent`;

/** Returns { ticket, variant } from the command line. */
export function readArgs(argv) {
  const { values, positionals } = parseArgs({
    args: argv,
    options: { case: { type: 'string' }, rag: { type: 'boolean' }, agent: { type: 'boolean' } },
    allowPositionals: true,
  });
  const text = positionals.join(' ').trim();
  if (values.rag && values.agent) throw new Error('Pass either --rag or --agent, not both.');
  const variant = values.agent ? 'agent' : values.rag ? 'rag' : 'baseline';

  if (values.case && text) throw new Error('Pass either ticket text or --case, not both.');
  if (values.case) {
    const cases = JSON.parse(readFileSync(config.paths.evalCases, 'utf8'));
    const found = cases.find((c) => c.id === values.case.toUpperCase());
    if (!found) throw new Error(`Unknown case "${values.case}". Available: ${cases.map((c) => c.id).join(', ')}`);
    // Only the ticket text leaves this function. The expected answer must not reach the app.
    return { ticket: found.ticket, variant };
  }
  if (!text) throw new Error('No ticket given.');
  return { ticket: text, variant };
}
