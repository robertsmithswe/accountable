import { useState } from 'react'
import { Link } from 'react-router'
import { useRecords } from '../api/hooks'
import type { Deal } from '../api/types'
import { DataTable, type Column } from '../components/DataTable'
import { DealForm } from '../components/DealForm'
import { DeleteDialog } from '../components/DeleteDialog'
import { Page } from '../components/Page'
import { LateLabel, StageLabel } from '../components/StageLabel'
import { Loaded } from '../components/States'
import { closeDate, formatDate } from '../lib/dates'
import { usd } from '../lib/money'
import { stageIndex, stageInfo } from '../lib/stages'

const COLUMNS: Column<Deal>[] = [
  {
    header: 'Name',
    value: (d) => d.name,
    cell: (d) => (
      <Link className="link strong" to={`/deals/${d.id}`}>
        {d.name}
      </Link>
    ),
  },
  {
    header: 'Organization',
    value: (d) => d.organization_name,
    cell: (d) =>
      d.organization_id && (
        <Link className="link" to={`/organizations/${d.organization_id}`}>
          {d.organization_name}
        </Link>
      ),
  },
  {
    header: 'Stage',
    value: (d) => stageIndex(d.stage),
    cell: (d) => <StageLabel stage={d.stage} />,
  },
  { header: 'Value', value: (d) => d.value, cell: (d) => usd(d.value), numeric: true },
  {
    header: 'Probability',
    value: (d) => d.probability,
    cell: (d) => `${d.probability}%`,
    numeric: true,
  },
  {
    header: 'Close date',
    value: closeDate,
    cell: (d) => (
      <span className="row">
        {formatDate(closeDate(d))}
        <LateLabel deal={d} />
      </span>
    ),
  },
]
const searchText = (d: Deal) => [
  d.name,
  d.organization_name,
  d.contact_name,
  stageInfo(d.stage).label,
]

export function Deals() {
  const deals = useRecords('deals')
  const [form, setForm] = useState<{ deal?: Deal } | null>(null)
  const [deleting, setDeleting] = useState<Deal | null>(null)
  return (
    <Page
      title="Deals"
      subtitle="Every potential sale, open and closed"
      actions={
        <button className="btn" onClick={() => setForm({})}>
          Add deal
        </button>
      }
    >
      <Loaded query={deals}>
        {(rows) => (
          <DataTable
            noun="deal"
            rows={rows}
            columns={COLUMNS}
            searchText={searchText}
            onEdit={(deal) => setForm({ deal })}
            onDelete={setDeleting}
          />
        )}
      </Loaded>
      {form && <DealForm {...form} onClose={() => setForm(null)} />}
      {deleting && <DeleteDialog kind="deals" record={deleting} onClose={() => setDeleting(null)} />}
    </Page>
  )
}
