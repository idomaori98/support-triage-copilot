import { readFileSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

const DEFAULT_ACCOUNTS = new URL('../../case-pack/mock/accounts.json', import.meta.url);

/** Builds an MCP server with one read-only tool. It is not connected to a transport yet. */
export function createServer({ accountsPath = DEFAULT_ACCOUNTS, delayMs = 0 } = {}) {
  const accounts = JSON.parse(readFileSync(accountsPath, 'utf8'));
  const server = new McpServer({ name: 'support-accounts', version: '0.1.0' });

  server.registerTool(
    'lookup_account',
    {
      description:
        'Look up a customer account by its ID (for example A104). ' +
        'Returns the workspace name, the plan and whether scheduled exports are enabled. Read-only.',
      inputSchema: { account_id: z.string().describe('The account ID, for example A104') },
      annotations: { readOnlyHint: true },
    },
    async ({ account_id }) => {
      // Simulates a slow service, so the client's timeout can be exercised.
      if (delayMs > 0) await sleep(delayMs);

      const account = accounts.find((a) => a.account_id === account_id);
      // An unknown ID is a valid answer, not a tool failure.
      const result = account ? { found: true, account } : { found: false, account_id };
      return { content: [{ type: 'text', text: JSON.stringify(result) }] };
    },
  );

  return server;
}
