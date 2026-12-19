import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { scoreRun, summarize, toCsv } from './score.js';

// Failures of the service, not answers of the model. They are not saved, so a later run retries them.
const NOT_AN_ANSWER = new Set(['llm_failed', 'retrieval_failed', 'quota_exceeded']);

const readJson = (file, fallback) => (existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : fallback);

/**
 * Runs the cases that have no saved answer yet and writes raw.json, results.csv, summary.md and answers.md.
 * Saves after every run, so it can be stopped and continued on another day.
 */
export async function runEval({ cases, variants, dir, model, limit = Infinity, log = console.log }) {
  mkdirSync(dir, { recursive: true });
  const rawFile = path.join(dir, 'raw.json');
  const raw = readJson(rawFile, { model, runs: [] });
  if (raw.model !== model) {
    throw new Error(`These results were produced with ${raw.model}, not ${model}. Use a new --run name.`);
  }

  const done = new Set(raw.runs.map((r) => `${r.caseId}:${r.variant}`));
  // Both variants of a case run back to back, so they meet similar service conditions.
  const pending = cases.flatMap((c) =>
    Object.keys(variants)
      .filter((variant) => !done.has(`${c.id}:${variant}`))
      .map((variant) => ({ testCase: c, variant })),
  );

  let attempted = 0;
  for (const { testCase, variant } of pending) {
    if (attempted >= limit) break;
    attempted++;
    log(`${testCase.id} ${variant} ...`);
    // Only the ticket text reaches the app.
    const outcome = await variants[variant](testCase.ticket);
    const seconds = (outcome.meta.latencyMs / 1000).toFixed(1);

    if (!outcome.ok && NOT_AN_ANSWER.has(outcome.error.code)) {
      log(`  not saved: ${outcome.error.code} (${seconds}s)`);
      if (outcome.error.code === 'quota_exceeded') break;
      continue;
    }
    log(`  ${outcome.ok ? outcome.result.status : outcome.error.code} (${seconds}s)`);
    raw.runs.push({ caseId: testCase.id, variant, at: new Date().toISOString(), outcome });
    writeFileSync(rawFile, JSON.stringify(raw, null, 2));
  }

  return writeReports({ cases, dir, raw });
}

/** Rebuilds the reports from raw.json and the human review. Makes no model calls. */
export function writeReports({ cases, dir, raw }) {
  const review = readJson(path.join(dir, 'review.json'), {});
  const rows = [];
  const answers = [];
  for (const testCase of cases) {
    for (const variant of ['baseline', 'rag']) {
      const run = raw.runs.find((r) => r.caseId === testCase.id && r.variant === variant);
      if (!run) continue;
      const key = `${testCase.id}:${variant}`;
      rows.push(scoreRun(testCase, run, review[key]));
      answers.push(
        `## ${key}\n\nTicket: ${testCase.ticket}\n\n` +
          `\`\`\`json\n${JSON.stringify(run.outcome.ok ? run.outcome.result : run.outcome.error, null, 2)}\n\`\`\`\n`,
      );
    }
  }
  const summary = summarize(rows, cases.length);
  writeFileSync(path.join(dir, 'results.csv'), toCsv(rows));
  writeFileSync(path.join(dir, 'answers.md'), `# Answers to review\n\n${answers.join('\n')}`);
  writeFileSync(
    path.join(dir, 'summary.md'),
    `# Summary\n\nModel: ${raw.model}\n\n` +
      '| Variant | Done | Correct status | Median latency (ms) | All expected evidence retrieved |\n' +
      '| --- | --- | --- | --- | --- |\n' +
      summary
        .map((s) => `| ${s.variant} | ${s.done} | ${s.routingCorrect} | ${s.medianLatencyMs ?? '-'} | ${s.allEvidenceRetrieved} |`)
        .join('\n') +
      '\n',
  );
  return { rows, summary };
}
