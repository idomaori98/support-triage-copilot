// A minimal MCP client, for seeing the server work from the terminal.
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const accountId = process.argv[2] ?? 'A104';
const client = new Client({ name: 'demo', version: '0.1.0' });
await client.connect(
  new StdioClientTransport({
    command: process.execPath,
    args: [fileURLToPath(new URL('./index.js', import.meta.url))],
  }),
);

try {
  const { tools } = await client.listTools();
  console.log('1. Client: which tools do you have?');
  for (const tool of tools) console.log(`   Server: ${tool.name}: ${tool.description}`);

  console.log(`\n2. Client: call lookup_account with { account_id: "${accountId}" }`);
  const result = await client.callTool({ name: 'lookup_account', arguments: { account_id: accountId } });
  console.log(`   Server: ${result.content[0].text}`);
} finally {
  await client.close();
}
