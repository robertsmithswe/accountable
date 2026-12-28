import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { useRecords } from '../api/hooks'
import type { Contact, Status } from '../api/types'
import { ContactForm } from '../components/ContactForm'
import { DataTable, type Column } from '../components/DataTable'
import { DeleteDialog } from '../components/DeleteDialog'
import { Page } from '../components/Page'
import { StatusLabel } from '../components/StageLabel'
import { Loaded } from '../components/States'
import { STATUSES } from '../lib/stages'

const COLUMNS: Column<Contact>[] = [
  {
    header: 'Name',
    value: (c) => c.name,
    cell: (c) => (
      <Link className="link strong" to={`/contacts/${c.id}`}>
        {c.name}
      </Link>
    ),
  },
  { header: 'Job title', value: (c) => c.job_title },
  {
    header: 'Organization',
    value: (c) => c.organization_name,
    cell: (c) =>
      c.organization_id && (
        <Link className="link" to={`/organizations/${c.organization_id}`}>
          {c.organization_name}
        </Link>
      ),
  },
  {
    header: 'Status',
    value: (c) => STATUSES.findIndex((s) => s.id === c.status),
    cell: (c) => <StatusLabel status={c.status} />,
  },
  {
    header: 'Email',
    value: (c) => c.email,
    cell: (c) =>
      c.email && (
        <a className="link" href={`mailto:${c.email}`}>
          {c.email}
        </a>
      ),
  },
  {
    header: 'Phone',
    value: (c) => c.phone,
    cell: (c) => <span className="nowrap">{c.phone}</span>,
  },
]
const searchText = (c: Contact) => [c.name, c.job_title, c.organization_name, c.email, c.phone]

export function Contacts() {
  const contacts = useRecords('contacts')
  const [status, setStatus] = useState<Status | 'all'>('all')
  const [form, setForm] = useState<{ contact?: Contact } | null>(null)
  const [deleting, setDeleting] = useState<Contact | null>(null)
  const shown = useMemo(
    () => contacts.data?.filter((c) => status === 'all' || c.status === status) ?? [],
    [contacts.data, status],
  )
  const filter = (
    <div className="segments" role="group" aria-label="Filter by status">
      {[{ id: 'all' as const, label: 'All' }, ...STATUSES].map(({ id, label }) => (
        <button key={id} aria-pressed={status === id} onClick={() => setStatus(id)}>
          {label}
        </button>
      ))}
    </div>
  )
  return (
    <Page
      title="Contacts"
      subtitle="Leads, qualified contacts and customers"
      actions={
        <button className="btn" onClick={() => setForm({})}>
          Add contact
        </button>
      }
    >
      <Loaded query={contacts}>
        {() => (
          <DataTable
            noun="contact"
            rows={shown}
            columns={COLUMNS}
            searchText={searchText}
            sortBy="Name"
            filters={filter}
            onEdit={(contact) => setForm({ contact })}
            onDelete={setDeleting}
          />
        )}
      </Loaded>
      {form && <ContactForm {...form} onClose={() => setForm(null)} />}
      {deleting && (
        <DeleteDialog kind="contacts" record={deleting} onClose={() => setDeleting(null)} />
      )}
    </Page>
  )
}
