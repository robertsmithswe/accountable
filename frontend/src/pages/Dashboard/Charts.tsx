import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  LabelList,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { Dashboard } from '../../api/types'
import { formatMonth } from '../../lib/dates'
import { plural, roundUp, usd, usdShort } from '../../lib/money'

type Months = Dashboard['months']

const CERULEAN = '#118AB2'
const SEA_GREEN = '#06D6A0'
const GRID = '#E3EAEC'
const INK = '#073B4C'
const TICK = { fontFamily: 'JetBrains Mono Variable', fontSize: 11.5, fill: '#4A6872' }
const LABEL = { fontFamily: 'JetBrains Mono Variable', fontSize: 13, fontWeight: 600, fill: INK }

/** Revenue won each month. The best month and this one are labelled. */
export function RevenueChart({ months }: { months: Months }) {
  const best = Math.max(...months.map((m) => m.revenue))
  const top = roundUp(best)
  const peak = best > 0 ? months.findLastIndex((m) => m.revenue === best) : -1
  return (
    <section className="panel revenue" aria-label="Revenue won by month">
      <h2>Revenue won by month</h2>
      <div className="chart">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={months} margin={{ top: 26, right: 0, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke={GRID} />
            <XAxis
              dataKey="month"
              tickFormatter={(m: string) => formatMonth(m)}
              tick={TICK}
              tickLine={false}
              axisLine={false}
              height={28}
              tickMargin={8}
              interval={0}
              padding={{ left: 12, right: 34 }}
            />
            <YAxis
              tickFormatter={usdShort}
              tick={{ ...TICK, textAnchor: 'start' }}
              tickLine={false}
              axisLine={false}
              tickMargin={42}
              ticks={[0, top / 2, top]}
              width={48}
              domain={[0, top]}
            />
            <Tooltip
              cursor={{ stroke: '#A9BBC1' }}
              content={({ active, payload }) =>
                active && payload?.length ? <Tip month={payload[0].payload} money /> : null
              }
            />
            <Area
              dataKey="revenue"
              stroke="none"
              fill={CERULEAN}
              fillOpacity={0.1}
              activeDot={false}
              isAnimationActive={false}
            />
            <Line
              dataKey="revenue"
              stroke={CERULEAN}
              strokeWidth={2.5}
              isAnimationActive={false}
              activeDot={{ r: 5, stroke: '#fff', strokeWidth: 2 }}
              dot={({ cx, cy, index }: { cx?: number; cy?: number; index?: number }) =>
                index === peak || index === months.length - 1 ? (
                  <g key={index}>
                    <circle cx={cx} cy={cy} r={5} fill={CERULEAN} stroke="#fff" strokeWidth={2} />
                    <text {...LABEL} x={cx} y={(cy ?? 0) - 13} textAnchor="middle">
                      {usdShort(months[index].revenue)}
                    </text>
                  </g>
                ) : (
                  <g key={index} />
                )
              }
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </section>
  )
}

export const DealsChart = ({ months }: { months: Months }) => (
  <section className="panel deals-won" aria-label="Deals won by month">
    <h2>Deals won by month</h2>
    <div className="chart">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={months} margin={{ top: 22, right: 0, bottom: 0, left: 0 }} barCategoryGap="20%">
          <XAxis
            dataKey="month"
            tickFormatter={(m: string) => formatMonth(m)[0]}
            tick={TICK}
            tickLine={false}
            axisLine={{ stroke: '#CDD8DB' }}
            height={28}
            tickMargin={6}
            interval={0}
          />
          <YAxis hide allowDecimals={false} domain={[0, 'dataMax']} />
          <Tooltip
            cursor={{ fill: '#073B4C0D' }}
            content={({ active, payload }) =>
              active && payload?.length ? <Tip month={payload[0].payload} /> : null
            }
          />
          <Bar
            dataKey="deals"
            fill={SEA_GREEN}
            radius={[4, 4, 0, 0]}
            maxBarSize={24}
            isAnimationActive={false}
          >
            <LabelList dataKey="deals" position="top" offset={7} style={LABEL} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  </section>
)

const Tip = ({ month, money }: { month: Months[number]; money?: boolean }) => (
  <div className="tip">
    {formatMonth(month.month, 'long')}:{' '}
    {money ? `${usd(month.revenue)} won` : `${plural(month.deals, 'deal')} won`}
  </div>
)
