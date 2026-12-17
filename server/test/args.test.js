import { describe, expect, it } from 'vitest';
import { readArgs } from '../src/cli/args.js';

describe('readArgs', () => {
  it('returns free text', () => {
    expect(readArgs(['Export', 'is stuck'])).toEqual({ ticket: 'Export is stuck', rag: false });
  });

  it('returns only the ticket text of a development case', () => {
    expect(readArgs(['--case', 'd4'])).toEqual({ ticket: 'My CSV upload fails with IMPORT_101.', rag: false });
  });

  it('selects the RAG variant with --rag', () => {
    expect(readArgs(['--case', 'd4', '--rag']).rag).toBe(true);
  });

  it.each([
    ['nothing', [], /No ticket/],
    ['an unknown case', ['--case', 'D99'], /Unknown case/],
    ['both text and a case', ['--case', 'D4', 'hello'], /not both/],
  ])('rejects %s', (_name, argv, message) => {
    expect(() => readArgs(argv)).toThrow(message);
  });
});
