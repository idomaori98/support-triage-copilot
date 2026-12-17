import { describe, expect, it } from 'vitest';
import { loadSections, parseDocument } from '../src/rag/ingest.js';

const doc = `# CSV import errors

Document ID: IMP-01
Status: current

## IMP-01#first First one

Some text.

## IMP-01#second Second one

More text.
`;

describe('parseDocument', () => {
  it('returns one object per section, with the document metadata', () => {
    expect(parseDocument(doc)).toEqual([
      { sectionId: 'IMP-01#first', docId: 'IMP-01', docTitle: 'CSV import errors', status: 'current', title: 'First one', content: 'Some text.' },
      { sectionId: 'IMP-01#second', docId: 'IMP-01', docTitle: 'CSV import errors', status: 'current', title: 'Second one', content: 'More text.' },
    ]);
  });

  it.each([
    ['a missing document ID', doc.replace('Document ID: IMP-01', ''), /Missing "Document ID/],
    ['an unknown status', doc.replace('current', 'draft'), /invalid status/],
    ['a heading without an ID', doc.replace('IMP-01#first ', ''), /no section ID/],
    ['a section from another document', doc.replace('IMP-01#first', 'EXP-01#first'), /another document/],
    ['an empty section', doc.replace('More text.', ''), /section is empty/],
  ])('rejects %s', (_name, markdown, message) => {
    expect(() => parseDocument(markdown)).toThrow(message);
  });
});

describe('loadSections on the real knowledge base', () => {
  const sections = loadSections();

  it('finds 24 sections in 12 documents', () => {
    expect(sections).toHaveLength(24);
    expect(new Set(sections.map((s) => s.docId)).size).toBe(12);
  });

  it('marks exactly the BILL-00 sections as archived', () => {
    const archived = sections.filter((s) => s.status === 'archived').map((s) => s.sectionId);
    expect(archived).toEqual(['BILL-00#previous-window', 'BILL-00#archive-purpose']);
  });
});
