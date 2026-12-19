// npm run eval -- [--run name] [--limit n] [--cases D1,D4]
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { config, ROOT_DIR } from '../server/src/config.js';
import { triageBaseline } from '../server/src/triage/baseline.js';
import { triageRag } from '../server/src/triage/rag.js';
import { runEval } from './runner.js';

const { values } = parseArgs({
  options: {
    run: { type: 'string', default: 'first' },
    limit: { type: 'string' },
    cases: { type: 'string' },
  },
});
const limit = values.limit === undefined ? Infinity : Number(values.limit);
if (!(limit >= 0) || !/^[\w-]+$/.test(values.run)) {
  console.error('Usage: npm run eval -- [--run name] [--limit n] [--cases D1,D4]');
  process.exit(2);
}

let cases = JSON.parse(readFileSync(config.paths.evalCases, 'utf8'));
if (values.cases) {
  const wanted = new Set(values.cases.toUpperCase().split(','));
  cases = cases.filter((c) => wanted.has(c.id));
}

// A sleeping Mac stretches the measured latency and breaks requests.
if (process.platform === 'darwin') {
  spawn('caffeinate', ['-i', '-w', String(process.pid)], { stdio: 'ignore' }).on('error', () => {}).unref();
}

const dir = path.join(ROOT_DIR, 'eval/results', values.run);
const { summary } = await runEval({
  cases,
  variants: { baseline: triageBaseline, rag: triageRag },
  dir,
  model: config.gemini.model,
  limit,
});
console.table(summary);
console.log(`Results: ${path.relative(ROOT_DIR, dir)}/`);
