// Turns saved runs into the course's CSV and a summary. Expected answers are used only here and in the runner.
const HEADER =
  'case_id,variant,expected_status,actual_status,routing_correct,expected_evidence_ids,retrieved_ids,citation_ids,supporting_evidence,latency_ms,notes';

const citations = ({ result }) =>
  result ? [...new Set([...result.evidence_ids, ...(result.follow_up_draft?.evidence_ids ?? [])])] : [];

/** One CSV row. `judgement` is the human review: { supported: 'yes' | 'no' | 'partly', notes }. */
export function scoreRun(testCase, run, judgement = {}) {
  const { expected } = testCase;
  const { outcome, variant } = run;
  const retrieved = (outcome.meta.retrieved ?? []).map((s) => s.sectionId);
  const notes = [];
  if (variant === 'rag') {
    const hits = expected.evidence_ids.filter((id) => retrieved.includes(id)).length;
    notes.push(`expected evidence retrieved: ${hits}/${expected.evidence_ids.length}`);
  }
  if (outcome.meta.accountLookup) {
    notes.push(`lookup ${outcome.meta.accountLookup.accountId}: ${outcome.meta.accountLookup.outcome}`);
  }
  if (!outcome.ok) notes.push(outcome.error.details.join(' | '));
  if (judgement.notes) notes.push(judgement.notes);

  const actual = outcome.ok ? outcome.result.status : outcome.error.code;
  return {
    case_id: testCase.id,
    variant,
    expected_status: expected.status,
    actual_status: actual,
    routing_correct: actual === expected.status ? 'yes' : 'no',
    expected_evidence_ids: expected.evidence_ids.join(' '),
    // The baseline retrieves and cites nothing it was given, so the course asks to leave these blank.
    retrieved_ids: variant === 'rag' ? retrieved.join(' ') : '',
    citation_ids: variant === 'rag' ? citations(outcome).join(' ') : '',
    supporting_evidence: judgement.supported ?? '',
    latency_ms: outcome.meta.latencyMs,
    notes: notes.join('; '),
  };
}

const csvCell = (value) => {
  const text = String(value);
  return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
};

export function toCsv(rows) {
  const columns = HEADER.split(',');
  return [HEADER, ...rows.map((row) => columns.map((c) => csvCell(row[c])).join(','))].join('\n') + '\n';
}

export function median(numbers) {
  if (numbers.length === 0) return null;
  const sorted = [...numbers].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : Math.round((sorted[middle - 1] + sorted[middle]) / 2);
}

export function summarize(rows, totalCases) {
  return ['baseline', 'rag'].map((variant) => {
    const mine = rows.filter((r) => r.variant === variant);
    return {
      variant,
      done: `${mine.length}/${totalCases}`,
      routingCorrect: `${mine.filter((r) => r.routing_correct === 'yes').length}/${mine.length}`,
      medianLatencyMs: median(mine.map((r) => r.latency_ms)),
      allEvidenceRetrieved:
        variant === 'rag'
          ? `${mine.filter((r) => /retrieved: (\d+)\/\1\b/.test(r.notes)).length}/${mine.length}`
          : '-',
    };
  });
}
