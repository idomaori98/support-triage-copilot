import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { config } from '../config.js';

export const USAGE = `Usage:
  npm run triage -- "My CSV upload fails with IMPORT_101."
  npm run triage -- --case D4`;

/** Returns the ticket text from the command line: free text, or a development case by ID. */
export function readTicket(argv) {
  const { values, positionals } = parseArgs({
    args: argv,
    options: { case: { type: 'string' } },
    allowPositionals: true,
  });
  const text = positionals.join(' ').trim();

  if (values.case && text) throw new Error('Pass either ticket text or --case, not both.');
  if (values.case) {
    const cases = JSON.parse(readFileSync(config.paths.evalCases, 'utf8'));
    const found = cases.find((c) => c.id === values.case.toUpperCase());
    if (!found) throw new Error(`Unknown case "${values.case}". Available: ${cases.map((c) => c.id).join(', ')}`);
    // Only the ticket text leaves this function. The expected answer must not reach the app.
    return found.ticket;
  }
  if (!text) throw new Error('No ticket given.');
  return text;
}
