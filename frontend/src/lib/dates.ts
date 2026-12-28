import type { Deal } from '../api/types'
import { plural } from './money'
import { isOpen } from './stages'

// Dates are plain YYYY-MM-DD text with no time zone, so they can't slip by a day.

const pad = (n: number) => String(n).padStart(2, '0')

/** Today on this computer. */
export function today(): string {
  const now = new Date()
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

/** Now, as a date and time field wants it: YYYY-MM-DDTHH:MM. */
export function nowInput(): string {
  const now = new Date()
  return `${today()}T${pad(now.getHours())}:${pad(now.getMinutes())}`
}

const parse = (iso: string) => new Date(iso.length === 10 ? `${iso}T00:00` : iso)

// Making a formatter is slow, and a full board shows hundreds of dates.
const formatter = (options: Intl.DateTimeFormatOptions) => {
  const format = new Intl.DateTimeFormat('en-US', options)
  return (iso: string) => format.format(parse(iso))
}
const dayAndMonth = formatter({ month: 'short', day: 'numeric' })
const dayMonthYear = formatter({ month: 'short', day: 'numeric', year: 'numeric' })
const time = formatter({ hour: 'numeric', minute: '2-digit' })
const month = formatter({ month: 'short' })
const monthAndYear = formatter({ month: 'long', year: 'numeric' })

/** Dec 23, with the year when it isn't this one. */
export const formatDate = (iso: string, now = today()) =>
  iso.slice(0, 4) === now.slice(0, 4) ? dayAndMonth(iso) : dayMonthYear(iso)

export const formatLongDate = formatter({
  weekday: 'long',
  month: 'long',
  day: 'numeric',
  year: 'numeric',
})

/** Today, 9:40 AM or Dec 23, 9:40 AM. */
export function formatDateTime(iso: string, now = today()): string {
  const day = iso.slice(0, 10) === now ? 'Today' : formatDate(iso, now)
  return `${day}, ${time(iso)}`
}

export const formatMonth = (iso: string, style: 'short' | 'long' = 'short') =>
  style === 'short' ? month(iso) : monthAndYear(iso)

/** Whole days from one date to another, whatever the clocks do in between. */
export const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(to.slice(0, 10)) - Date.parse(from.slice(0, 10))) / 86_400_000)

/** How many days late an open deal is. 0 when it isn't. */
export const daysLate = (deal: Pick<Deal, 'stage' | 'expected_close'>, now = today()) =>
  isOpen(deal.stage) ? Math.max(0, daysBetween(deal.expected_close, now)) : 0

export const lateLabel = (days: number) => `${plural(days, 'day')} late`

/** The actual date for a closed deal, the expected one for an open deal. */
export const closeDate = (deal: Pick<Deal, 'stage' | 'expected_close' | 'actual_close'>) =>
  (isOpen(deal.stage) ? null : deal.actual_close) ?? deal.expected_close
