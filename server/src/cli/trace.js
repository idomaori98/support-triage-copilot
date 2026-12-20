/** One line per agent step: the tool, what it was asked and what came back. */
export function formatTrace(trace) {
  return trace.map(({ step, tool, args, response, problems }) => {
    if (!tool) return `  ${step}. (no tool call)`;
    if (tool === 'submit_triage') {
      return `  ${step}. ${tool} -> ${problems.length ? `rejected: ${problems.join('; ')}` : 'accepted'}`;
    }
    const result = response.error
      ? `error: ${response.error}`
      : response.skill
        ? 'loaded'
        : (response.outcome ?? response.sections.map((s) => s.id).join(', '));
    return `  ${step}. ${tool} ${JSON.stringify(args)} -> ${result}`;
  });
}
