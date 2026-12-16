// Checks that the external services are reachable with the keys in .env.
// Usage: npm run smoke
import { GoogleGenAI } from '@google/genai';
import { config } from '../src/config.js';

const ok = (msg) => console.log(`  ✅ ${msg}`);
const skip = (msg) => console.log(`  ⏭️  ${msg}`);
const fail = (msg) => {
  console.log(`  ❌ ${msg}`);
  process.exitCode = 1;
};

async function checkGemini() {
  console.log('\nGemini');
  const { apiKey, model, embeddingModel, embeddingDimensions } = config.gemini;
  if (!apiKey) return fail('GEMINI_API_KEY is empty. Add it to .env');

  const ai = new GoogleGenAI({ apiKey });

  const generation = [];
  const embedding = [];
  try {
    for await (const m of await ai.models.list()) {
      const name = m.name.replace(/^models\//, '');
      if (m.supportedActions?.includes('generateContent')) generation.push(name);
      if (m.supportedActions?.includes('embedContent')) embedding.push(name);
    }
  } catch (err) {
    return fail(`Could not list models: ${err.message}`);
  }
  ok('API key works');
  console.log(`  Generation models:\n    ${generation.sort().join('\n    ')}`);
  console.log(`  Embedding models:\n    ${embedding.sort().join('\n    ')}`);

  try {
    const res = await ai.models.embedContent({
      model: embeddingModel,
      contents: 'My CSV upload fails',
      config: { outputDimensionality: embeddingDimensions },
    });
    const size = res.embeddings?.[0]?.values?.length;
    if (size === embeddingDimensions) ok(`${embeddingModel} returned a ${size}-dim vector`);
    else fail(`${embeddingModel} returned ${size} dims, expected ${embeddingDimensions}`);
  } catch (err) {
    fail(`Embedding call failed: ${err.message}`);
  }

  if (!model) return skip('GEMINI_MODEL is not set yet. Pick one from the list above');
  // Being listed does not guarantee free-tier quota, so make one real call.
  try {
    const res = await ai.models.generateContent({ model, contents: 'Reply with: ok' });
    ok(`${model} answered: ${res.text?.trim()}`);
  } catch (err) {
    fail(`${model} failed: ${err.message}`);
  }
}

async function checkSupabase() {
  console.log('\nSupabase');
  const { url, key } = config.supabase;
  if (!url || !key) return fail('SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is empty. Add them to .env');

  // Legacy service_role keys are JWTs and also go in the Authorization header.
  const headers = { apikey: key };
  if (key.startsWith('eyJ')) headers.Authorization = `Bearer ${key}`;
  try {
    const res = await fetch(`${url}/rest/v1/`, { headers, signal: AbortSignal.timeout(10_000) });
    if (res.ok) ok('Project is reachable and the key is accepted');
    else fail(`Supabase answered ${res.status} ${res.statusText}`);
  } catch (err) {
    fail(`Could not reach Supabase: ${err.cause?.message ?? err.message}`);
  }
}

await checkGemini();
await checkSupabase();
