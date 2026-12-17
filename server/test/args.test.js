import { describe, expect, it } from 'vitest';
import { readTicket } from '../src/cli/args.js';

describe('readTicket', () => {
  it('returns free text', () => {
    expect(readTicket(['Export', 'is stuck'])).toBe('Export is stuck');
  });

  it('returns only the ticket text of a development case', () => {
    expect(readTicket(['--case', 'd4'])).toBe('My CSV upload fails with IMPORT_101.');
  });

  it.each([
    ['nothing', [], /No ticket/],
    ['an unknown case', ['--case', 'D99'], /Unknown case/],
    ['both text and a case', ['--case', 'D4', 'hello'], /not both/],
  ])('rejects %s', (_name, argv, message) => {
    expect(() => readTicket(argv)).toThrow(message);
  });
});
