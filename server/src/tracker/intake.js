/**
 * What happens to a triage outcome: an escalation is stored as a pending draft.
 * Nothing here can create a ticket. Returns the draft, or null when there is nothing to approve.
 */
export function proposeFollowUp(ticketText, outcome, tracker) {
  if (!outcome.ok || outcome.result.status !== 'escalate') return null;
  return tracker.saveDraft(ticketText, outcome.result.follow_up_draft);
}
