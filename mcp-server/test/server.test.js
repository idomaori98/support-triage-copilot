import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createServer } from '../src/server.js';

describe('support-accounts MCP server', () => {
  let client;

  beforeEach(async () => {
    const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
    await createServer().connect(serverSide);
    client = new Client({ name: 'test', version: '0' });
    await client.connect(clientSide);
  });
  afterEach(() => client.close());

  const lookup = async (account_id) => {
    const res = await client.callTool({ name: 'lookup_account', arguments: { account_id } });
    return JSON.parse(res.content[0].text);
  };

  it('exposes exactly one tool, marked read-only', async () => {
    const { tools } = await client.listTools();
    expect(tools.map((t) => t.name)).toEqual(['lookup_account']);
    expect(tools[0].annotations.readOnlyHint).toBe(true);
  });

  it('returns a known account', async () => {
    expect(await lookup('A104')).toEqual({
      found: true,
      account: { account_id: 'A104', workspace: 'Bayline Studio', plan: 'starter', scheduled_exports_enabled: false },
    });
  });

  it('answers found: false for an unknown ID', async () => {
    expect(await lookup('A999')).toEqual({ found: false, account_id: 'A999' });
  });

  it('refuses a call without an account_id', async () => {
    const res = await client.callTool({ name: 'lookup_account', arguments: {} }).catch((e) => ({ isError: true }));
    expect(res.isError).toBe(true);
  });
});
