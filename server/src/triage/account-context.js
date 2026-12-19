import { lookupAccount } from '../mcp/client.js';

const ACCOUNT_ID = /\bA\d{3}\b/i;
// Words suggesting the answer depends on the customer's plan or on what is enabled for them.
const PLAN_RELATED = /\b(plan|plans|disabled|enabled?|unavailable|available|lost|upgraded?|downgraded?|switch(ed|ing)?)\b/i;

/** The account ID to look up for this ticket, or null if no lookup is needed. */
export function accountToLookUp(ticket) {
  const id = ticket.match(ACCOUNT_ID)?.[0];
  return id && PLAN_RELATED.test(ticket) ? id.toUpperCase() : null;
}

/** Looks up the ticket's account if needed. Returns null, or the lookup outcome with its accountId. */
export async function getAccountContext(ticket, { lookup = lookupAccount } = {}) {
  const accountId = accountToLookUp(ticket);
  return accountId ? { accountId, ...(await lookup(accountId)) } : null;
}
