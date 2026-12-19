import { describeLookup, describeStep } from './steps.js';

/** How the result was reached: what the agent or the workflow actually did. */
export default function Trace({ meta }) {
  const agentSteps = meta.fallback?.trace ?? meta.trace;
  const { accountLookup, retrieved = [] } = meta;
  // In an agent run these are already listed in the steps.
  const showContext = !meta.trace && (accountLookup || retrieved.length > 0);
  if (!agentSteps?.length && !showContext) return null;

  return (
    <details className="trace">
      <summary>How this was decided</summary>

      {agentSteps?.length > 0 && (
        <>
          <h2>Agent steps</h2>
          <ul className="rows">
            {agentSteps.map(describeStep).map((s, i) => (
              <li key={i}>
                <strong>{s.step}.</strong> <code>{s.action}</code>
                <div className="muted">{s.result}</div>
              </li>
            ))}
          </ul>
        </>
      )}

      {showContext && accountLookup && (
        <>
          <h2>Account lookup</h2>
          <p>
            <code>{accountLookup.accountId}</code>: {describeLookup(accountLookup)}
          </p>
        </>
      )}

      {showContext && retrieved.length > 0 && (
        <>
          <h2>Retrieved sections (similarity)</h2>
          <ul className="rows">
            {retrieved.map((s) => (
              <li key={s.sectionId}>
                <code>{s.sectionId}</code> <span className="muted">{s.similarity.toFixed(3)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </details>
  );
}
