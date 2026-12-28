import { Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { useSave, useTimeline } from '../api/hooks'
import type { Activity } from '../api/types'
import { daysBetween, formatDate, formatDateTime, lateLabel, today } from '../lib/dates'
import { ActivityForm } from './ActivityForm'
import { DeleteActivityDialog } from './DeleteDialog'
import { ACTIVITY_ICONS, ACTIVITY_LABELS } from './icons'
import { Empty, Loaded, Notice } from './States'

/** A contact's or deal's activities and stage changes, newest first. */
export function Timeline({ kind, id }: { kind: 'contacts' | 'deals'; id: number }) {
  const timeline = useTimeline(kind, id)
  const [editing, setEditing] = useState<Activity | null>(null)
  const [deleting, setDeleting] = useState<Activity | null>(null)
  return (
    <section className="panel" aria-label="Timeline">
      <h2>Timeline</h2>
      <Loaded query={timeline}>
        {(entries) =>
          entries.length ? (
            <ol className="timeline">
              {entries.map((entry) => (
                <Entry
                  key={entry.id}
                  entry={entry}
                  showDeal={kind === 'contacts'}
                  onEdit={() => setEditing(entry)}
                  onDelete={() => setDeleting(entry)}
                />
              ))}
            </ol>
          ) : (
            <Empty title="Nothing here yet">
              Use "Log activity" to record a call, an email or a note.
            </Empty>
          )
        }
      </Loaded>
      {editing && <ActivityForm activity={editing} onClose={() => setEditing(null)} />}
      {deleting && <DeleteActivityDialog activity={deleting} onClose={() => setDeleting(null)} />}
    </section>
  )
}

function Entry(props: {
  entry: Activity
  showDeal: boolean
  onEdit: () => void
  onDelete: () => void
}) {
  const { entry } = props
  const Icon = ACTIVITY_ICONS[entry.type]
  const label = ACTIVITY_LABELS[entry.type]
  return (
    <li>
      <span className="soft entry-icon">
        <Icon size={18} aria-label={label} />
      </span>
      <div className="entry-text">
        <p>{entry.description}</p>
        <div className="small soft">
          {formatDateTime(entry.happened_at)}
          {props.showDeal && entry.deal_id && (
            <>
              {' on '}
              <Link className="link" to={`/deals/${entry.deal_id}`}>
                {entry.deal_name}
              </Link>
            </>
          )}
        </div>
        {entry.follow_up_on && <FollowUp entry={entry} on={entry.follow_up_on} />}
      </div>
      {entry.type !== 'stage_change' && (
        <div className="actions">
          <button className="icon" aria-label={`Edit ${label.toLowerCase()}`} onClick={props.onEdit}>
            <Pencil size={16} />
          </button>
          <button className="icon" aria-label={`Delete ${label.toLowerCase()}`} onClick={props.onDelete}>
            <Trash2 size={16} />
          </button>
        </div>
      )}
    </li>
  )
}

function FollowUp({ entry, on }: { entry: Activity; on: string }) {
  const save = useSave<Activity>('activities')
  const late = entry.done ? 0 : daysBetween(on, today())
  return (
    <>
      <label className="follow-up small">
        <input
          type="checkbox"
          className="check"
          checked={save.isPending ? !entry.done : entry.done}
          disabled={save.isPending}
          onChange={() => save.mutate({ id: entry.id, done: !entry.done })}
        />
        <span>
          {entry.done ? 'Followed up' : 'Follow up'} {formatDate(on)}
        </span>
        {late > 0 && <span className="overdue">{lateLabel(late)}</span>}
      </label>
      <Notice message={save.error?.message ?? null} onClose={save.reset} />
    </>
  )
}
