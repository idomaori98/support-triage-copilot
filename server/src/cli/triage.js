import { triageBaseline } from '../triage/baseline.js';
import { readTicket, USAGE } from './args.js';

let ticket;
try {
  ticket = readTicket(process.argv.slice(2));
} catch (err) {
  console.error(`${err.message}\n\n${USAGE}`);
  process.exit(2);
}

console.log(`Ticket: ${ticket}\nAsking the model (this can take up to a minute or more)...\n`);
const outcome = await triageBaseline(ticket);
const seconds = (outcome.meta.latencyMs / 1000).toFixed(1);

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
