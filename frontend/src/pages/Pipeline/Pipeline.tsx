import { useState } from 'react'
import { useMoveDeal, useRecords } from '../../api/hooks'
import type { Stage } from '../../api/types'
import { DealForm } from '../../components/DealForm'
import { Page } from '../../components/Page'
import { Loaded, Notice } from '../../components/States'
import { openDeals, totals } from '../../lib/board'
import { daysLate } from '../../lib/dates'
import { usd, usdWhole } from '../../lib/money'
import { Board } from './Board'

export function Pipeline() {
  const deals = useRecords('deals')
  const [adding, setAdding] = useState<Stage | null>(null)
  const [error, setError] = useState<string | null>(null)
  const move = useMoveDeal(setError)
  return (
    <Page
      title="Pipeline"
      subtitle="Drag a card to change its stage or place"
      actions={
        <button className="btn" onClick={() => setAdding('new')}>
          Add deal
        </button>
      }
    >
      <Notice message={error} onClose={() => setError(null)} />
      <Loaded query={deals}>
        {(all) => {
          const open = openDeals(all)
          const { value, expected, count } = totals(open)
          return (
            <>
              <dl className="sum">
                {[
                  ['Open pipeline', usd(value)],
                  ['Expected revenue', usdWhole(expected)],
                  ['Open deals', count],
                  ['Late deals', open.filter((d) => daysLate(d) > 0).length],
                ].map(([label, figure]) => (
                  <div key={label}>
                    <dt className="small soft">{label}</dt>
                    <dd className="num">{figure}</dd>
                  </div>
                ))}
              </dl>
              <Board
                deals={all}
                onAdd={setAdding}
                onMove={(deal, stage, beforeId) => {
                  setError(null)
                  move(deal, stage, beforeId)
                }}
              />
            </>
          )
        }}
      </Loaded>
      {adding && <DealForm defaults={{ stage: adding }} onClose={() => setAdding(null)} />}
    </Page>
  )
}
