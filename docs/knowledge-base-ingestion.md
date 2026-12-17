# Knowledge-base ingestion

`server/src/rag/ingest.js` turns the Markdown files in `case-pack/knowledge-base/` into sections, the unit that is embedded, retrieved and cited.

## Output

`loadSections()` returns 24 objects (12 documents, 2 sections each):

```js
{
  sectionId: 'IMP-01#missing-email-header', // used as the citation ID
  docId: 'IMP-01',
  docTitle: 'CSV import errors',
  status: 'current',                        // or 'archived', taken from the document header
  title: 'Missing email header',
  content: 'IMPORT_101 means the CSV has no required email header. ...',
}
```

## Expected file format

A `# Title` line, `Document ID:` and `Status:` lines, then one `## <docId>#<slug> <title>` heading per section.

Malformed documents (missing fields, unknown status, empty sections, duplicate IDs) throw instead of being skipped.
