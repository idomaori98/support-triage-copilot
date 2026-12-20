const LOOKUP_TEXT = {
  found: (r) => `found: plan ${r.account.plan}, scheduled exports ${r.account.scheduled_exports_enabled ? 'on' : 'off'}`,
  not_found: () => 'no account has this ID',
  timeout: () => 'the lookup did not answer in time',
  error: () => 'the lookup failed',
};

export const describeLookup = (lookup) => LOOKUP_TEXT[lookup.outcome](lookup);

/** Turns one entry of the agent's trace into what was asked and what came back. */
export function describeStep({ step, tool, args, response, problems }) {
  if (!tool) return { step, action: 'No tool was called', result: 'Asked again to call a tool.' };
  if (tool === 'submit_triage') {
    return {
      step,
      action: 'Submitted the result',
      result: problems.length ? `Rejected: ${problems.join('; ')}` : 'Accepted.',
    };
  }
  const argument = args.query ?? args.account_id ?? args.name ?? JSON.stringify(args);
  const action = `${tool}(${argument})`;
  if (response.error) return { step, action, result: `Error: ${response.error}` };
  if (response.skill) return { step, action, result: 'Instructions loaded.' };
  if (response.sections) {
    return { step, action, result: response.sections.map((s) => s.id).join(', ') || 'Nothing found.' };
  }
  return { step, action, result: describeLookup(response) };
}
