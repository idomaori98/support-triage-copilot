import { createClient } from '@supabase/supabase-js';
import { config } from '../config.js';

const TABLE = 'kb_sections';

function check({ data, error }) {
  if (error) throw new Error(`Supabase: ${error.message}`, { cause: error });
  return data;
}

/** The few database operations that indexing needs. */
export function createKbStore({ url = config.supabase.url, key = config.supabase.key } = {}) {
  const db = createClient(url, key, { auth: { persistSession: false } });

  return {
    /** Map of section ID to the content hash that is currently stored. */
    async getHashes() {
      const rows = check(await db.from(TABLE).select('section_id, content_hash'));
      return new Map(rows.map((row) => [row.section_id, row.content_hash]));
    },
    async upsert(rows) {
      check(await db.from(TABLE).upsert(rows));
    },
    async remove(sectionIds) {
      check(await db.from(TABLE).delete().in('section_id', sectionIds));
    },
  };
}
