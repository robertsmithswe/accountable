import type { Stage, Status } from '../api/types'
import { daysLate, lateLabel } from '../lib/dates'
import { stageInfo, STATUSES } from '../lib/stages'

export function StageLabel({ stage }: { stage: Stage }) {
  const { label, color } = stageInfo(stage)
  return (
    <span className="stage">
      <i className="dot" style={{ background: color }} />
      {label}
    </span>
  )
}

export const StatusLabel = ({ status }: { status: Status }) => (
  <span className={`status ${status}`}>{STATUSES.find((s) => s.id === status)!.label}</span>
)

export function LateLabel({ deal }: { deal: Parameters<typeof daysLate>[0] }) {
  const days = daysLate(deal)
  return days > 0 ? <span className="late">{lateLabel(days)}</span> : null
}
