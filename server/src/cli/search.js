import { createLlm } from '../llm/gemini.js';
import { retrieve } from '../rag/retrieve.js';
import { createKbStore } from '../rag/supabase.js';

const args = process.argv.slice(2);
const includeArchived = args.includes('--archived');
const query = args.filter((arg) => arg !== '--archived').join(' ');

if (!query.trim()) {
  console.error('Usage: npm run search -- "ticket text" [--archived]');
  process.exit(2);
}

try {
  const sections = await retrieve(query, { llm: createLlm(), store: createKbStore(), includeArchived });
  for (const { similarity, sectionId, status } of sections) {
    console.log(`${similarity.toFixed(3)}  ${sectionId}${status === 'archived' ? '  (archived)' : ''}`);
  }
  if (sections.length === 0) console.log('No sections found. Did you run `npm run index-kb`?');
} catch (err) {
  console.error(`Search failed: ${err.message}`);
  process.exit(1);
}
