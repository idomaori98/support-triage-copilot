import path from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { ErrorCode, McpError } from '@modelcontextprotocol/sdk/types.js';
import { config, ROOT_DIR } from '../config.js';

const defaultTransport = () =>
  new StdioClientTransport({
    command: process.execPath,
    args: [path.join(ROOT_DIR, 'mcp-server/src/index.js')],
    // The server gets only what it needs. Our API keys are not passed on.
    env: { MOCK_LOOKUP_DELAY_MS: process.env.MOCK_LOOKUP_DELAY_MS ?? '0' },
  });

/**
 * Looks up one account through the MCP server. Never throws for lookup problems.
 * Returns one of:
 *   { outcome: 'found', account }
 *   { outcome: 'not_found' }
 *   { outcome: 'timeout', message }
 *   { outcome: 'error', message }
 */
export async function lookupAccount(
  accountId,
  { timeoutMs = config.mcp.timeoutMs, createTransport = defaultTransport } = {},
) {
  const client = new Client({ name: 'support-triage-copilot', version: '0.1.0' });
  const deadline = Date.now() + timeoutMs;
  // One time budget for starting the server and getting the answer.
  const options = () => ({ timeout: Math.max(1, deadline - Date.now()) });

  try {
    await client.connect(createTransport(), options());
    const response = await client.callTool(
      { name: 'lookup_account', arguments: { account_id: accountId } },
      undefined,
      options(),
    );
    if (response.isError) return { outcome: 'error', message: response.content?.[0]?.text ?? 'Tool failed' };

    const data = JSON.parse(response.content[0].text);
    if (data.found === true && data.account) return { outcome: 'found', account: data.account };
    if (data.found === false) return { outcome: 'not_found' };
    return { outcome: 'error', message: 'Unexpected response from the lookup tool' };
  } catch (err) {
    if (err instanceof McpError && err.code === ErrorCode.RequestTimeout) {
      return { outcome: 'timeout', message: `Account lookup did not answer within ${timeoutMs / 1000}s` };
    }
    return { outcome: 'error', message: err.message };
  } finally {
    // Not awaited: stopping a stuck server can take a while, and the caller already has its answer.
    client.close().catch(() => {});
  }
}
