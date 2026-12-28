import { useState } from 'react'
import { Link } from 'react-router'
import { useSave } from '../../api/hooks'
import type { Activity, Dashboard } from '../../api/types'
import { Empty, Notice } from '../../components/States'
import { daysBetween, formatDate, lateLabel, today } from '../../lib/dates'
import { plural } from '../../lib/money'

const FIRST_UPCOMING = 3

export function FollowUps({ followUps }: { followUps: Dashboard['follow_ups'] }) {
  const [showAll, setShowAll] = useState(false)
  const { overdue, today: due, upcoming } = followUps
  const needDoing = overdue.length + due.length
  const hidden = upcoming.length - FIRST_UPCOMING
  return (
    <section className="panel tasks" aria-label="Follow-ups">
      <h2>
        {needDoing === 0
          ? 'No follow-ups due today'
          : `${plural(needDoing, 'follow-up')} ${needDoing === 1 ? 'needs' : 'need'} doing`}
      </h2>
      <Group title="Overdue" tasks={overdue} />
      <Group title="Today" tasks={due} />
      <Group title="Coming up" tasks={showAll ? upcoming : upcoming.slice(0, FIRST_UPCOMING)} />
      {hidden > 0 && (
        <button className="btn quiet" onClick={() => setShowAll(!showAll)}>
          {showAll ? 'Show fewer' : `Show ${hidden} more`}
        </button>
      )}
      {needDoing + upcoming.length === 0 && (
        <Empty title="You're all caught up">
          Give a call, email or note a follow-up date and it will show here.
        </Empty>
      )}
    </section>
  )
}

const Group = ({ title, tasks }: { title: string; tasks: Activity[] }) =>
  tasks.length > 0 && (
    <>
      <h3>{title}</h3>
      <ul>
        {tasks.map((task) => (
          <Task key={task.id} task={task} />
        ))}
      </ul>
    </>
  )

function Task({ task }: { task: Activity }) {
  const save = useSave<Activity>('activities')
  const due = task.follow_up_on!
  const late = daysBetween(due, today())
  const title = taskTitle(task)
  return (
    <li>
      <div className="task">
        <input
          type="checkbox"
          className="check"
          aria-label={`Mark done: ${title}, ${task.description}`}
          checked={save.isPending || save.isSuccess}
          disabled={save.isPending}
          onChange={() => save.mutate({ id: task.id, done: true })}
        />
        <Link to={task.deal_id ? `/deals/${task.deal_id}` : `/contacts/${task.contact_id}`}>
          <b>{title}</b>
          <span>{task.description}</span>
          {task.deal_name && <span className="small soft">{task.deal_name}</span>}
        </Link>
        {late !== 0 && (
          <time dateTime={due} className={late > 0 ? 'overdue' : 'soft'}>
            {late > 0 ? lateLabel(late) : formatDate(due)}
          </time>
        )}
      </div>
      <Notice message={save.error?.message ?? null} onClose={save.reset} />
    </li>
  )
}

function taskTitle({ type, contact_name }: Activity) {
  const verb = { call: 'Call', email: 'Email', note: 'Follow up', stage_change: 'Follow up' }[type]
  if (!contact_name) return verb
  return verb === 'Follow up' ? `${verb} with ${contact_name}` : `${verb} ${contact_name}`
}
