import { afterEach, describe, expect, it, vi } from 'vitest';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { lookupAccount } from '../src/mcp/client.js';

// These start the real MCP server as a child process. No network is involved.
describe('lookupAccount', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('returns a known account', async () => {
    expect(await lookupAccount('A104')).toEqual({
      outcome: 'found',
      account: { account_id: 'A104', workspace: 'Bayline Studio', plan: 'starter', scheduled_exports_enabled: false },
    });
  });

  it('returns not_found for an unknown ID', async () => {
    expect(await lookupAccount('A999')).toEqual({ outcome: 'not_found' });
  });

  it('gives up when the server is too slow', async () => {
    vi.stubEnv('MOCK_LOOKUP_DELAY_MS', '10000');
    const startedAt = Date.now();
    expect(await lookupAccount('A104', { timeoutMs: 800 })).toMatchObject({ outcome: 'timeout' });
    expect(Date.now() - startedAt).toBeLessThan(2500);
  });

  it('returns error when the server cannot start', async () => {
    const createTransport = () => new StdioClientTransport({ command: '/nonexistent/mcp-server' });
    expect(await lookupAccount('A104', { createTransport })).toMatchObject({ outcome: 'error' });
  });
});
