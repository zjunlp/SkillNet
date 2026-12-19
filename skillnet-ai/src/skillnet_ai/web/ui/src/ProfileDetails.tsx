import type { ProfileScenario } from './data'
export function ProfileScenarios({
  scenarios,
  onFocus,
}: {
  scenarios?: ProfileScenario[]
  onFocus: (line: number) => void
}) {
  if (!scenarios?.length) return null
  return (
    <section className="profile-group">
      <h4>使用场景</h4>
      {scenarios.map((scenario, index) => (
        <section key={index} className="profile-scenario">
          <strong translate="no">{scenario.name}</strong>
          {(
            [
              ['前置条件', scenario.before],
              ['产出', scenario.after],
            ] as const
          ).map(
            ([label, fields]) =>
              fields.length > 0 && (
                <div key={label}>
                  <small>{label}</small>
                  {fields.map((field, fieldIndex) => (
                    <div className="profile-item" key={fieldIndex}>
                      <span translate="no">{field.text}</span>
                      {[...new Set(field.evidence.map((citation) => citation.line))].map((line) => (
                        <button
                          key={line}
                          type="button"
                          title={`查看源码第 ${line} 行`}
                          onClick={() => onFocus(line)}
                        >
                          L{line}
                        </button>
                      ))}
                    </div>
                  ))}
                </div>
              ),
          )}
        </section>
      ))}
    </section>
  )
}
