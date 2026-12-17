/** Describes what is wrong with the citations of a triage result. An empty array means they are fine. */
export function findCitationProblems(result, allowedIds) {
  const allowed = new Set(allowedIds);
  const problems = [];

  const check = (field, ids) => {
    for (const id of ids) {
      if (!allowed.has(id)) problems.push(`${field}: "${id}" is not one of the provided section IDs`);
    }
  };
  check('evidence_ids', result.evidence_ids);
  if (result.follow_up_draft) check('follow_up_draft.evidence_ids', result.follow_up_draft.evidence_ids);

  if (result.status === 'recommend' && result.evidence_ids.length === 0) {
    problems.push('evidence_ids: recommend must cite at least one provided section. If none applies, choose needs_info or escalate');
  }
  return problems;
}

/** Returns a copy of the result without citations that are not allowed, and the IDs that were removed. */
export function removeInvalidCitations(result, allowedIds) {
  const allowed = new Set(allowedIds);
  const removed = new Set();
  const keep = (ids) => ids.filter((id) => allowed.has(id) || !removed.add(id));

  const cleaned = {
    ...result,
    evidence_ids: keep(result.evidence_ids),
    follow_up_draft: result.follow_up_draft && {
      ...result.follow_up_draft,
      evidence_ids: keep(result.follow_up_draft.evidence_ids),
    },
  };
  return { result: cleaned, removed: [...removed] };
}
