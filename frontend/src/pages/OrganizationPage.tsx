import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { useRecord, useRecords } from '../api/hooks'
import { ContactForm } from '../components/ContactForm'
import { DealForm } from '../components/DealForm'
import { DeleteDialog } from '../components/DeleteDialog'
import { Details, LinkedContacts, LinkedDeals } from '../components/Details'
import { OrganizationForm } from '../components/OrganizationForm'
import { Page } from '../components/Page'
import { RecordActions } from '../components/RecordActions'
import { Loaded } from '../components/States'
import { Website } from '../components/Website'
import { usd } from '../lib/money'

export function OrganizationPage() {
  const id = Number(useParams().id)
  const navigate = useNavigate()
  const organization = useRecord('organizations', id)
  const contacts = useRecords('contacts')
  const deals = useRecords('deals')
  const [open, setOpen] = useState<'edit' | 'delete' | 'contact' | 'deal' | null>(null)
  const close = () => setOpen(null)
  return (
    <Loaded query={organization}>
      {(record) => (
        <Page
          title={record.name}
          subtitle="Organization"
          actions={
            <RecordActions onEdit={() => setOpen('edit')} onDelete={() => setOpen('delete')} />
          }
        >
          <div className="record">
            <div className="stack">
              <Details
                items={[
                  ['Industry', record.industry],
                  ['Website', record.website && <Website url={record.website} />],
                  ['Open pipeline', <span className="num">{usd(record.open_value)}</span>],
                  ['Notes', record.notes && <span className="notes">{record.notes}</span>],
                ]}
              />
            </div>
            <div className="stack">
              <Loaded query={contacts}>
                {(all) => (
                  <LinkedContacts
                    contacts={all.filter((c) => c.organization_id === id)}
                    onAdd={() => setOpen('contact')}
                  />
                )}
              </Loaded>
              <Loaded query={deals}>
                {(all) => (
                  <LinkedDeals
                    deals={all.filter((d) => d.organization_id === id)}
                    onAdd={() => setOpen('deal')}
                  />
                )}
              </Loaded>
            </div>
          </div>
          {open === 'edit' && <OrganizationForm organization={record} onClose={close} />}
          {open === 'contact' && <ContactForm organizationId={id} onClose={close} />}
          {open === 'deal' && <DealForm defaults={{ organization_id: id }} onClose={close} />}
          {open === 'delete' && (
            <DeleteDialog
              kind="organizations"
              record={record}
              onClose={close}
              onDeleted={() => navigate('/organizations')}
            />
          )}
        </Page>
      )}
    </Loaded>
  )
}
