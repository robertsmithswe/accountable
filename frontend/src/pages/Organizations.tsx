import { useState } from 'react'
import { Link } from 'react-router'
import { useRecords } from '../api/hooks'
import type { Organization } from '../api/types'
import { DataTable, type Column } from '../components/DataTable'
import { DeleteDialog } from '../components/DeleteDialog'
import { OrganizationForm } from '../components/OrganizationForm'
import { Page } from '../components/Page'
import { Loaded } from '../components/States'
import { Website } from '../components/Website'
import { usd } from '../lib/money'

const COLUMNS: Column<Organization>[] = [
  {
    header: 'Name',
    value: (o) => o.name,
    cell: (o) => (
      <Link className="link strong" to={`/organizations/${o.id}`}>
        {o.name}
      </Link>
    ),
  },
  { header: 'Industry', value: (o) => o.industry },
  { header: 'Website', value: (o) => o.website, cell: (o) => <Website url={o.website} /> },
  { header: 'Contacts', value: (o) => o.contact_count, numeric: true },
  { header: 'Deals', value: (o) => o.deal_count, numeric: true },
  {
    header: 'Open pipeline',
    value: (o) => o.open_value,
    cell: (o) => usd(o.open_value),
    numeric: true,
  },
]
const searchText = (o: Organization) => [o.name, o.industry, o.website]

export function Organizations() {
  const organizations = useRecords('organizations')
  const [form, setForm] = useState<{ organization?: Organization } | null>(null)
  const [deleting, setDeleting] = useState<Organization | null>(null)
  return (
    <Page
      title="Organizations"
      subtitle="The companies you do business with"
      actions={
        <button className="btn" onClick={() => setForm({})}>
          Add organization
        </button>
      }
    >
      <Loaded query={organizations}>
        {(rows) => (
          <DataTable
            noun="organization"
            rows={rows}
            columns={COLUMNS}
            searchText={searchText}
            sortBy="Name"
            onEdit={(organization) => setForm({ organization })}
            onDelete={setDeleting}
          />
        )}
      </Loaded>
      {form && <OrganizationForm {...form} onClose={() => setForm(null)} />}
      {deleting && (
        <DeleteDialog kind="organizations" record={deleting} onClose={() => setDeleting(null)} />
      )}
    </Page>
  )
}
