import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useRecord } from '../api/hooks'
import { ActivityForm } from '../components/ActivityForm'
import { DealForm } from '../components/DealForm'
import { DeleteDialog } from '../components/DeleteDialog'
import { Details } from '../components/Details'
import { Page } from '../components/Page'
import { RecordActions } from '../components/RecordActions'
import { LateLabel, StageLabel } from '../components/StageLabel'
import { Loaded } from '../components/States'
import { Timeline } from '../components/Timeline'
import { closeDate, formatDate } from '../lib/dates'
import { usd, usdWhole } from '../lib/money'
import { isOpen } from '../lib/stages'

export function DealPage() {
  const id = Number(useParams().id)
  const navigate = useNavigate()
  const deal = useRecord('deals', id)
  const [open, setOpen] = useState<'edit' | 'delete' | 'log' | null>(null)
  const close = () => setOpen(null)
  return (
    <Loaded query={deal}>
      {(record) => (
        <Page
          title={record.name}
          subtitle={
            <span className="row">
              <StageLabel stage={record.stage} />
              <LateLabel deal={record} />
            </span>
          }
          actions={
            <RecordActions
              onLog={() => setOpen('log')}
              onEdit={() => setOpen('edit')}
              onDelete={() => setOpen('delete')}
            />
          }
        >
          <div className="record">
            <div className="stack">
              <Details
                items={[
                  ['Value', <span className="num big">{usd(record.value)}</span>],
                  ['Probability', <span className="num">{record.probability}%</span>],
                  ...(isOpen(record.stage)
                    ? ([
                        [
                          'Expected revenue',
                          <span className="num">
                            {usdWhole((record.value * record.probability) / 100)}
                          </span>,
                        ],
                      ] as [string, React.ReactNode][])
                    : []),
                  [
                    isOpen(record.stage) ? 'Expected close date' : 'Actual close date',
                    formatDate(closeDate(record)),
                  ],
                  [
                    'Organization',
                    record.organization_id && (
                      <Link className="link" to={`/organizations/${record.organization_id}`}>
                        {record.organization_name}
                      </Link>
                    ),
                  ],
                  [
                    'Main contact',
                    record.contact_id && (
                      <Link className="link" to={`/contacts/${record.contact_id}`}>
                        {record.contact_name}
                      </Link>
                    ),
                  ],
                ]}
              />
            </div>
            <Timeline kind="deals" id={id} />
          </div>
          {open === 'log' && <ActivityForm about={{ deal_id: id }} onClose={close} />}
          {open === 'edit' && <DealForm deal={record} onClose={close} />}
          {open === 'delete' && (
            <DeleteDialog
              kind="deals"
              record={record}
              onClose={close}
              onDeleted={() => navigate('/deals')}
            />
          )}
        </Page>
      )}
    </Loaded>
  )
}
