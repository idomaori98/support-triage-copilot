import { proposeFollowUp } from '../tracker/intake.js';
import { createTracker } from '../tracker/tracker.js';
import { triageWithFallback } from '../triage/agent.js';
import { triageBaseline } from '../triage/baseline.js';
import { triageRag } from '../triage/rag.js';
import { readArgs, USAGE } from './args.js';
import { formatTrace } from './trace.js';

let ticket, variant;
try {
  ({ ticket, variant } = readArgs(process.argv.slice(2)));
} catch (err) {
  console.error(`${err.message}\n\n${USAGE}`);
  process.exit(2);
}

console.log(`Variant: ${variant}\nTicket: ${ticket}\nAsking the model (this can take up to a minute or more)...\n`);
const triage = { baseline: triageBaseline, rag: triageRag, agent: triageWithFallback }[variant];
const outcome = await triage(ticket);
const seconds = (outcome.meta.latencyMs / 1000).toFixed(1);

const { fallback } = outcome.meta;
const trace = fallback?.trace ?? outcome.meta.trace;
if (trace) {
  console.log('Agent steps:');
  console.log(formatTrace(trace).join('\n'));
  console.log();
}
if (fallback) {
  console.log(`Agent failed [${fallback.error.code}], answered by the RAG workflow instead.`);
  for (const line of fallback.error.details) console.log(`  - ${line}`);
  console.log();
}

const lookup = outcome.meta.accountLookup;
if (lookup) {
  const details = lookup.outcome === 'found' ? JSON.stringify(lookup.account) : (lookup.message ?? '');
  console.log(`Account lookup (${lookup.accountId}): ${lookup.outcome} ${details}\n`);
}

if (outcome.meta.retrieved?.length) {
  console.log('Retrieved:');
  for (const { sectionId, similarity } of outcome.meta.retrieved) console.log(`  ${similarity.toFixed(3)}  ${sectionId}`);
  console.log();
}

if (outcome.meta.removedCitations?.length) {
  console.log(`Warning: removed citations that were not retrieved: ${outcome.meta.removedCitations.join(', ')}\n`);
}

if (outcome.ok) {
  console.log(JSON.stringify(outcome.result, null, 2));
  console.log(`\n${seconds}s, repairs: ${outcome.meta.repairs}`);

  const draft = proposeFollowUp(ticket, outcome, createTracker());
  if (draft) {
    console.log(`\nDraft ${draft.draftId} is ${draft.status}. No ticket is created without your approval:`);
    console.log(`  npm run drafts -- approve ${draft.draftId}`);
    console.log(`  npm run drafts -- reject ${draft.draftId}`);
  }
} else {
  const { code, message, details } = outcome.error;
  console.error(`Triage failed [${code}]: ${message}`);
  for (const line of details) console.error(`  - ${line}`);
  console.error(`\n${seconds}s, repairs: ${outcome.meta.repairs}`);
  process.exitCode = 1;
}
