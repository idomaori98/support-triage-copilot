import { lookupAccount } from '../mcp/client.js';

const accountId = process.argv[2];
if (!accountId) {
  console.error('Usage: npm run lookup -- A104');
  process.exit(2);
}

const startedAt = Date.now();
const result = await lookupAccount(accountId);
console.log(result);
console.log(`${((Date.now() - startedAt) / 1000).toFixed(1)}s`);
