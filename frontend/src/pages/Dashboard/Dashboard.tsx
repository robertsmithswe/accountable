import { useState } from 'react'
import { useDashboard } from '../../api/hooks'
import { DealForm } from '../../components/DealForm'
import { Page } from '../../components/Page'
import { Loaded } from '../../components/States'
import { formatLongDate, today } from '../../lib/dates'
import { plural, usd, usdWhole } from '../../lib/money'
import { DealsChart, RevenueChart } from './Charts'
import { FollowUps } from './FollowUps'
import { Funnel } from './Funnel'
import { RecentActivity } from './RecentActivity'

export function Dashboard() {
  const dashboard = useDashboard()
  const [adding, setAdding] = useState(false)
  return (
    <Page
      title="Dashboard"
      subtitle={formatLongDate(today())}
      actions={
        <button className="btn" onClick={() => setAdding(true)}>
          Add deal
        </button>
      }
    >
      <Loaded query={dashboard}>
        {(data) => (
          <div className="dashboard">
            <FollowUps followUps={data.follow_ups} />
            <dl className="kpis">
              <Figure label="Revenue won" value={usd(data.revenue_won)} note="Last 12 months" />
              <Figure
                label="Open pipeline"
                value={usd(data.open_pipeline)}
                note={plural(data.open_deals, 'deal')}
              />
              <Figure
                label="Expected revenue"
                value={usdWhole(data.expected_revenue)}
                note="From open deals"
              />
              <Figure
                label="Deals won"
                value={data.deals_won.toLocaleString('en-US')}
                note={
                  data.win_rate === null ? 'No closed deals yet' : `${data.win_rate}% of closed deals`
                }
              />
            </dl>
            <RevenueChart months={data.months} />
            <RecentActivity entries={data.recent} />
            <DealsChart months={data.months} />
            <Funnel steps={data.funnel} />
          </div>
        )}
      </Loaded>
      {adding && <DealForm onClose={() => setAdding(false)} />}
    </Page>
  )
}

const Figure = (props: { label: string; value: string; note: string }) => (
  <div className="panel">
    <dt className="small">{props.label}</dt>
    <dd className="num">{props.value}</dd>
    <dd className="small soft">{props.note}</dd>
  </div>
)
