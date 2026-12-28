import type { Dashboard } from '../../api/types'
import { plural, usd, usdShort } from '../../lib/money'
import { stageInfo } from '../../lib/stages'

export function Funnel({ steps }: { steps: Dashboard['funnel'] }) {
  const most = Math.max(...steps.map((s) => s.value), 1)
  return (
    <section className="panel funnel" aria-label="Sales funnel">
      <h2>Sales funnel</h2>
      <p className="small soft">Value of deals that reached each stage</p>
      <ul>
        {steps.map(({ stage, value, deals }) => {
          const { label, color } = stageInfo(stage)
          return (
            <li key={stage}>
              <span>{label}</span>
              <span className="track">
                <i style={{ width: `${(value / most) * 100}%`, background: color }} />
              </span>
              <span className="num">{usdShort(value)}</span>
              <span className="tip">
                {label}: {usd(value)} from {plural(deals, 'deal')}
              </span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
