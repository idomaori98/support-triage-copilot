import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const ROOT_DIR = path.resolve(here, '../..');

// Variables already set in the shell take precedence over .env.
try {
  process.loadEnvFile(path.join(ROOT_DIR, '.env'));
} catch (err) {
  if (err.code !== 'ENOENT') throw err;
}

const env = (name, fallback = '') => process.env[name]?.trim() || fallback;

export const config = {
  gemini: {
    apiKey: env('GEMINI_API_KEY'),
    model: env('GEMINI_MODEL'),
    embeddingModel: env('EMBEDDING_MODEL', 'gemini-embedding-001'),
    embeddingDimensions: 768,
  },
  supabase: {
    url: env('SUPABASE_URL').replace(/\/+$/, ''),
    key: env('SUPABASE_SERVICE_ROLE_KEY'),
  },
  rag: {
    topK: 5,
  },
  mcp: {
    timeoutMs: 5_000,
  },
  agent: {
    maxSteps: 5,
  },
  api: {
    port: Number(env('PORT', '3001')),
  },
  paths: {
    tracker: env('TRACKER_DB', path.join(ROOT_DIR, 'data/tracker.db')),
    skills: path.join(ROOT_DIR, 'skills'),
    knowledgeBase: path.join(ROOT_DIR, 'case-pack/knowledge-base'),
    accounts: path.join(ROOT_DIR, 'case-pack/mock/accounts.json'),
    evalCases: path.join(ROOT_DIR, 'case-pack/eval/development-cases.json'),
  },
};
