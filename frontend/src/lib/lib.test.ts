import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { closeDate, daysBetween, daysLate, formatDate, formatDateTime, formatMonth, nowInput, today } from './dates'
import { describeDelete } from './deletes'
import { moneyInput, parseMoney, plural, roundUp, usd, usdShort, usdWhole } from './money'

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 2, 10, 23, 59))
})
afterEach(() => void vi.useRealTimers())

describe('money', () => {
  it('shows cents only when there are some', () => {
    expect(usd(1250000)).toBe('$12,500')
    expect(usd(1250050)).toBe('$12,500.50')
    expect(usd(0)).toBe('$0')
    expect(usdWhole(1250050)).toBe('$12,501')
  })
  it('shortens amounts for charts', () => {
    expect([0, 90000, 13100000, 99999900, 116000000].map(usdShort)).toEqual([
      '$0', '$900', '$131K', '$1.00M', '$1.16M',
    ])
  })
  it('reads what people type', () => {
    expect(parseMoney('$12,500.5')).toBe(1250050)
    expect(parseMoney(' 0 ')).toBe(0)
    expect(parseMoney('19.99')).toBe(1999)
    for (const bad of ['', 'lots', '-5', '1.234', '1e5']) expect(parseMoney(bad)).toBeNull()
    expect(parseMoney(moneyInput(1999))).toBe(1999)
  })
  it('rounds up to a tidy amount for the top of a chart', () => {
    expect([13100000, 15000000, 4200000, 0].map(roundUp)).toEqual([15000000, 15000000, 5000000, 10000])
  })
  it('counts things', () => {
    expect([plural(1, 'deal'), plural(1200, 'deal')]).toEqual(['1 deal', '1,200 deals'])
  })
})

describe('dates', () => {
  it('uses the date on this computer, even just before midnight', () => {
    expect(today()).toBe('2026-03-10')
    expect(nowInput()).toBe('2026-03-10T23:59')
  })
  it('shows the year only when it differs', () => {
    expect(formatDate('2026-12-28')).toBe('Dec 28')
    expect(formatDate('2027-01-04')).toBe('Jan 4, 2027')
    expect(formatDateTime('2026-03-10T09:40:00')).toBe('Today, 9:40 AM')
    expect(formatDateTime('2026-03-09T15:20:00')).toBe('Mar 9, 3:20 PM')
    expect(formatMonth('2026-03-01', 'long')).toBe('March 2026')
  })
  it('counts days across a clock change', () => {
    expect(daysBetween('2026-03-07', '2026-03-10')).toBe(3)
    expect(daysBetween('2026-12-31', '2027-01-01')).toBe(1)
  })
  it('knows when a deal is late', () => {
    const late = (expected_close: string, stage = 'new') =>
      daysLate({ stage: stage as 'new', expected_close })
    expect([late('2026-03-09'), late('2026-03-10'), late('2026-03-11')]).toEqual([1, 0, 0])
    expect([late('2026-03-01', 'won'), late('2026-03-01', 'lost')]).toEqual([0, 0])
  })
  it('uses the actual date for closed deals', () => {
    const dates = { expected_close: '2026-04-01', actual_close: '2026-03-02' }
    expect(closeDate({ stage: 'won', ...dates })).toBe('2026-03-02')
    expect(closeDate({ stage: 'new', ...dates, actual_close: null })).toBe('2026-04-01')
  })
})

describe('describeDelete', () => {
  const none = { contacts: 0, deals: 0, activities: 0, stage_changes: 0, open_follow_ups: 0 }
  it('says what is kept and what is deleted', () => {
    expect(describeDelete('organizations', { ...none, contacts: 2, deals: 1 })).toEqual([
      '2 contacts and 1 deal will be kept, with no organization.',
    ])
    const contact = { ...none, deals: 1, activities: 3, open_follow_ups: 1 }
    expect(describeDelete('contacts', contact)).toEqual([
      '1 deal will be kept, with no main contact.',
      '3 activities will be deleted, including 1 open follow-up.',
    ])
    expect(describeDelete('deals', { ...none, activities: 1, stage_changes: 2 })[0]).toBe(
      '1 activity and 2 stage changes will be deleted.',
    )
    expect(describeDelete('organizations', none)).toEqual(['Nothing else is linked to it.'])
  })
})
