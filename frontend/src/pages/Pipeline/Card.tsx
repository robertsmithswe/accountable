import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { memo } from 'react'
import { useNavigate } from 'react-router'
import type { Deal, Stage } from '../../api/types'
import { LateLabel } from '../../components/StageLabel'
import { closeDate, formatDate } from '../../lib/dates'
import { usd } from '../../lib/money'
import { isOpen } from '../../lib/stages'

/** A card on the board. Click or press Enter to open the deal. */
export function Card({ deal, stage }: { deal: Deal; stage: Stage }) {
  const navigate = useNavigate()
  const open = () => navigate(`/deals/${deal.id}`)
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: deal.id,
    data: { stage },
  })
  return (
    <div
      ref={setNodeRef}
      className={isDragging ? 'card-slot dragging' : 'card-slot'}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      {...attributes}
      {...listeners}
      onClick={open}
      onKeyDown={(event) => {
        if (event.key === 'Enter' && !isDragging) open()
        else listeners?.onKeyDown(event)
      }}
    >
      <CardFace deal={deal} />
    </div>
  )
}

export const CardFace = memo(({ deal, lifted }: { deal: Deal; lifted?: boolean }) => (
  <article className={lifted ? 'card lifted' : 'card'}>
    <LateLabel deal={deal} />
    <b>{deal.name}</b>
    <span className="small soft">{deal.organization_name ?? 'No organization'}</span>
    <div className="num value">{usd(deal.value)}</div>
    <div className="small soft row between">
      <span>{formatDate(closeDate(deal))}</span>
      {isOpen(deal.stage) && <span>{deal.probability}%</span>}
    </div>
  </article>
))
