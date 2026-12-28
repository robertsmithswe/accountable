import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useRecord, useRecords } from '../api/hooks'
import { ActivityForm } from '../components/ActivityForm'
import { ContactForm } from '../components/ContactForm'
import { DealForm } from '../components/DealForm'
import { DeleteDialog } from '../components/DeleteDialog'
import { Details, LinkedDeals } from '../components/Details'
import { Page } from '../components/Page'
import { RecordActions } from '../components/RecordActions'
import { StatusLabel } from '../components/StageLabel'
import { Loaded } from '../components/States'
import { Timeline } from '../components/Timeline'

export function ContactPage() {
  const id = Number(useParams().id)
  const navigate = useNavigate()
  const contact = useRecord('contacts', id)
  const deals = useRecords('deals')
  const [open, setOpen] = useState<'edit' | 'delete' | 'log' | 'deal' | null>(null)
  const close = () => setOpen(null)
  return (
    <Loaded query={contact}>
      {(record) => (
        <Page
          title={record.name}
          subtitle={record.job_title ?? 'Contact'}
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
                  ['Status', <StatusLabel status={record.status} />],
                  [
                    'Organization',
                    record.organization_id && (
                      <Link className="link" to={`/organizations/${record.organization_id}`}>
                        {record.organization_name}
                      </Link>
                    ),
                  ],
                  [
                    'Email',
                    record.email && (
                      <a className="link" href={`mailto:${record.email}`}>
                        {record.email}
                      </a>
                    ),
                  ],
                  [
                    'Phone',
                    record.phone && (
                      <a className="link" href={`tel:${record.phone}`}>
                        {record.phone}
                      </a>
                    ),
                  ],
                ]}
              />
              <Loaded query={deals}>
                {(all) => (
                  <LinkedDeals
                    deals={all.filter((d) => d.contact_id === id)}
                    onAdd={() => setOpen('deal')}
                  />
                )}
              </Loaded>
            </div>
            <Timeline kind="contacts" id={id} />
          </div>
          {open === 'log' && <ActivityForm about={{ contact_id: id }} onClose={close} />}
          {open === 'edit' && <ContactForm contact={record} onClose={close} />}
          {open === 'deal' && (
            <DealForm
              defaults={{ contact_id: id, organization_id: record.organization_id }}
              onClose={close}
            />
          )}
          {open === 'delete' && (
            <DeleteDialog
              kind="contacts"
              record={record}
              onClose={close}
              onDeleted={() => navigate('/contacts')}
            />
          )}
        </Page>
      )}
    </Loaded>
  )
}
