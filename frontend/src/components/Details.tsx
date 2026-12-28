import type { ReactNode } from 'react'
import { Link } from 'react-router'
import type { Contact, Deal } from '../api/types'
import { closeDate, formatDate } from '../lib/dates'
import { usd } from '../lib/money'
import { LateLabel, StageLabel, StatusLabel } from './StageLabel'

/** A record's fields. Blank ones say so. */
export const Details = ({ items }: { items: [string, ReactNode][] }) => (
  <section className="panel" aria-label="Details">
    <h2>Details</h2>
    <dl>
      {items.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value ?? <span className="soft">Not set</span>}</dd>
        </div>
      ))}
    </dl>
  </section>
)

function LinkedList(props: { title: string; action: ReactNode; empty: string; children: ReactNode[] }) {
  return (
    <section className="panel" aria-label={props.title}>
      <div className="row between">
        <h2>{props.title}</h2>
        {props.action}
      </div>
      {props.children.length ? (
        <ul className="linked">{props.children}</ul>
      ) : (
        <p className="soft">{props.empty}</p>
      )}
    </section>
  )
}

export const LinkedDeals = ({ deals, onAdd }: { deals: Deal[]; onAdd: () => void }) => (
  <LinkedList
    title="Deals"
    empty="No deals yet."
    action={
      <button className="btn quiet" onClick={onAdd}>
        Add deal
      </button>
    }
  >
    {deals.map((deal) => (
      <li key={deal.id}>
        <div>
          <Link className="link strong" to={`/deals/${deal.id}`}>
            {deal.name}
          </Link>
          <div className="small soft row">
            <StageLabel stage={deal.stage} />
            {formatDate(closeDate(deal))}
            <LateLabel deal={deal} />
          </div>
        </div>
        <span className="num">{usd(deal.value)}</span>
      </li>
    ))}
  </LinkedList>
)

export const LinkedContacts = ({ contacts, onAdd }: { contacts: Contact[]; onAdd: () => void }) => (
  <LinkedList
    title="Contacts"
    empty="No contacts yet."
    action={
      <button className="btn quiet" onClick={onAdd}>
        Add contact
      </button>
    }
  >
    {contacts.map((contact) => (
      <li key={contact.id}>
        <div>
          <Link className="link strong" to={`/contacts/${contact.id}`}>
            {contact.name}
          </Link>
          <div className="small soft">{contact.job_title}</div>
        </div>
        <StatusLabel status={contact.status} />
      </li>
    ))}
  </LinkedList>
)
