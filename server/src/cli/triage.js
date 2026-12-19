import { triageBaseline } from '../triage/baseline.js';
import { triageRag } from '../triage/rag.js';
import { readArgs, USAGE } from './args.js';

let ticket, rag;
try {
  ({ ticket, rag } = readArgs(process.argv.slice(2)));
} catch (err) {
  console.error(`${err.message}\n\n${USAGE}`);
  process.exit(2);
}

console.log(`Variant: ${rag ? 'rag' : 'baseline'}\nTicket: ${ticket}\nAsking the model (this can take up to a minute or more)...\n`);
const outcome = await (rag ? triageRag : triageBaseline)(ticket);
const seconds = (outcome.meta.latencyMs / 1000).toFixed(1);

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
} else {
  const { code, message, details } = outcome.error;
  console.error(`Triage failed [${code}]: ${message}`);
  for (const line of details) console.error(`  - ${line}`);
  console.error(`\n${seconds}s, repairs: ${outcome.meta.repairs}`);
  process.exitCode = 1;
}
