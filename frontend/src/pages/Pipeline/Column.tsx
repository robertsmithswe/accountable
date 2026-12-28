import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import type { Deal, Stage } from '../../api/types'
import { StageLabel } from '../../components/StageLabel'
import { totals } from '../../lib/board'
import { usd, usdWhole } from '../../lib/money'
import { isOpen, stageInfo } from '../../lib/stages'
import { Card } from './Card'

/** How many cards the button on Won and Lost adds. */
export const SHOW_MORE = 20

export function Column(props: {
  stage: Stage
  /** Every deal in the column, for its totals. */
  deals: Deal[]
  /** The cards to show, which include one being dragged in. */
  cards: Deal[]
  onAdd: () => void
  onShowMore: () => void
}) {
  const { stage, deals, cards } = props
  const { setNodeRef } = useDroppable({ id: stage })
  const { value, expected } = totals(deals)
  const hidden = deals.filter((deal) => !cards.includes(deal)).length
  return (
    <section className="col" ref={setNodeRef} aria-label={stageInfo(stage).label}>
      <header>
        <div className="row between">
          <h2>
            <StageLabel stage={stage} />
          </h2>
          <span className="num soft" aria-label="Number of deals">
            {deals.length}
          </span>
        </div>
        <div className="num" aria-label="Total value">
          {usd(value)}
        </div>
        <div className="small soft">
          {isOpen(stage) ? `${usdWhole(expected)} expected` : 'All time'}
        </div>
      </header>
      <SortableContext items={cards.map((d) => d.id)} strategy={verticalListSortingStrategy}>
        {cards.map((deal) => (
          <Card key={deal.id} deal={deal} stage={stage} />
        ))}
      </SortableContext>
      {!isOpen(stage) && hidden > 0 && (
        <button className="add" onClick={props.onShowMore}>
          Show {Math.min(hidden, SHOW_MORE)} more
        </button>
      )}
      <button className="add" onClick={props.onAdd}>
        Add deal
      </button>
    </section>
  )
}
