// The operator's actions. Running `approve` here is the human approval.
import { createTracker } from '../tracker/tracker.js';

const [command, id] = process.argv.slice(2);
const tracker = createTracker();

const commands = {
  list: () => tracker.listDrafts(),
  tickets: () => tracker.listTickets(),
  approve: () => tracker.approve(id),
  reject: () => tracker.reject(id),
};

if (!Object.hasOwn(commands, command) || (['approve', 'reject'].includes(command) && !id)) {
  console.error('Usage: npm run drafts -- list | tickets | approve <draft-id> | reject <draft-id>');
  process.exit(2);
}

try {
  console.log(JSON.stringify(commands[command](), null, 2));
  console.log(`\nTickets in the tracker: ${tracker.listTickets().length}`);
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
}
