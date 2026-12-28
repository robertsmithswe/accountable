import { describe, expect, it } from 'vitest'
import type { Deal, Stage } from '../api/types'
import { makeDeal } from '../test-data'
import { cardBelow, moveDeal, openDeals, placeCard, toColumns, totals } from './board'
import { today } from './dates'

const deals: Deal[] = [
  makeDeal({ id: 1, position: 0, value: 1000_00 }),
  makeDeal({ id: 2, position: 1, value: 500_00, probability: 50 }),
  makeDeal({ id: 3, position: 2 }),
  makeDeal({ id: 4, stage: 'won', probability: 100, actual_close: '2026-01-05', value: 9000_00 }),
]
const ids = (all: Deal[], stage: Stage) => {
  const column = toColumns(all)[stage]
  expect(column.map((d) => d.position)).toEqual(column.map((_, index) => index))
  return column.map((d) => d.id)
}

describe('totals', () => {
  it('leaves closed deals out of the open totals', () => {
    expect(totals(openDeals(deals))).toEqual({ count: 3, value: 1600_00, expected: 305_00 })
    expect(totals([])).toEqual({ count: 0, value: 0, expected: 0 })
  })
  it('changes when a card moves', () => {
    const proposal = moveDeal(deals, 1, 'proposal', null)
    expect(totals(openDeals(proposal))).toEqual({ count: 3, value: 1600_00, expected: 655_00 })
    expect(totals(toColumns(proposal).new).value).toBe(600_00)
    const won = moveDeal(deals, 1, 'won', null)
    expect(totals(openDeals(won))).toEqual({ count: 2, value: 600_00, expected: 255_00 })
  })
})

describe('moveDeal', () => {
  it('puts a card first, in the middle, last and in an empty column', () => {
    expect(ids(moveDeal(deals, 3, 'new', 1), 'new')).toEqual([3, 1, 2])
    expect(ids(moveDeal(deals, 1, 'new', 3), 'new')).toEqual([2, 1, 3])
    expect(ids(moveDeal(deals, 1, 'new', null), 'new')).toEqual([2, 3, 1])
    const moved = moveDeal(deals, 2, 'lost', null)
    expect([ids(moved, 'new'), ids(moved, 'lost')]).toEqual([[1, 3], [2]])
    expect(ids(moveDeal(deals, 2, 'won', 4), 'won')).toEqual([2, 4])
  })
  it('follows the stage rules, and leaves them alone within a column', () => {
    const find = (all: Deal[], id: number) => all.find((d) => d.id === id)
    expect(find(moveDeal(deals, 2, 'new', 1), 2)).toMatchObject({ probability: 50 })
    expect(find(moveDeal(deals, 2, 'won', null), 2)).toMatchObject({
      probability: 100,
      actual_close: today(),
    })
    expect(find(moveDeal(deals, 4, 'proposal', null), 4)).toMatchObject({
      probability: 40,
      actual_close: null,
    })
  })
})

describe('placing a card', () => {
  const columns = { new: [1, 2, 3], qualified: [], proposal: [], negotiation: [], won: [4], lost: [] }
  it('goes above, below or at the end', () => {
    expect(placeCard(columns, 3, 'new', 1).new).toEqual([3, 1, 2])
    expect(placeCard(columns, 1, 'new', 3, true).new).toEqual([2, 3, 1])
    expect(placeCard(columns, 1, 'lost', null)).toMatchObject({ new: [2, 3], lost: [1] })
    expect(placeCard(columns, 1, 'won', 4)).toMatchObject({ new: [2, 3], won: [1, 4] })
  })
  it('finds the card below, counting hidden ones', () => {
    expect(cardBelow([1, 2, 3], [1, 2, 3], 1)).toBe(2)
    expect(cardBelow([1, 2, 3], [1, 2, 3], 3)).toBeNull()
    // Card 9 is dropped last of those showing, just above the hidden 12.
    expect(cardBelow([10, 11, 9], [10, 11, 12, 13], 9)).toBe(12)
    // Card 10 is moved down its own column, to just above the hidden 12.
    expect(cardBelow([11, 10], [10, 11, 12], 10)).toBe(12)
    expect(cardBelow([9], [], 9)).toBeNull()
  })
})
