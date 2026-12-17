import { createLlm } from '../llm/gemini.js';
import { indexSections } from '../rag/index-kb.js';
import { loadSections } from '../rag/ingest.js';
import { createKbStore } from '../rag/supabase.js';

try {
  const sections = loadSections();
  console.log(`Found ${sections.length} sections in the knowledge base.`);
  const { embedded, skipped, removed } = await indexSections({
    sections,
    llm: createLlm(),
    store: createKbStore(),
  });
  console.log(`Embedded: ${embedded}   Unchanged (skipped): ${skipped}   Removed: ${removed}`);
} catch (err) {
  console.error(`Indexing failed: ${err.message}`);
  process.exit(1);
}
