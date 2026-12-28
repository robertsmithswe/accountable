import { Link } from 'react-router'
import type { Activity } from '../../api/types'
import { ACTIVITY_ICONS, ACTIVITY_LABELS } from '../../components/icons'
import { formatDateTime } from '../../lib/dates'

export const RecentActivity = ({ entries }: { entries: Activity[] }) => (
  <section className="panel recent" aria-label="Recent activity">
    <h2>Recent activity</h2>
    {entries.length === 0 && <p className="soft">Calls, emails, notes and stage changes show here.</p>}
    <ul>
      {entries.map((entry) => {
        const Icon = ACTIVITY_ICONS[entry.type]
        return (
          <li key={entry.id}>
            <span className="soft">
              <Icon size={18} aria-label={ACTIVITY_LABELS[entry.type]} />
            </span>
            <Link to={entry.deal_id ? `/deals/${entry.deal_id}` : `/contacts/${entry.contact_id}`}>
              <span>{entry.description}</span>
              <span className="small soft">
                {entry.deal_name ?? entry.contact_name}, {formatDateTime(entry.happened_at).replace('Today', 'today')}
              </span>
            </Link>
          </li>
        )
      })}
    </ul>
  </section>
)
