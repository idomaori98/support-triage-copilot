import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { createServer } from './server.js';

// stdout carries the protocol messages. Anything to log must go to stderr.
const server = createServer({ delayMs: Number(process.env.MOCK_LOOKUP_DELAY_MS) || 0 });
await server.connect(new StdioServerTransport());
