import type { Deal, Stage } from '../api/types'
import { today } from './dates'
import { isOpen, stageInfo, STAGES } from './stages'

export type Columns<T> = Record<Stage, T[]>

const mapStages = <T>(make: (stage: Stage) => T[]) =>
  Object.fromEntries(STAGES.map(({ id }) => [id, make(id)])) as Columns<T>

/** Every column's deals, in the order they're shown. */
export function toColumns(deals: Deal[]): Columns<Deal> {
  const columns = mapStages<Deal>(() => [])
  for (const deal of deals) columns[deal.stage].push(deal)
  for (const column of Object.values(columns)) column.sort((a, b) => a.position - b.position)
  return columns
}

/** Value and expected revenue. Pass open deals only for the expected revenue to mean anything. */
export function totals(deals: Deal[]) {
  let value = 0
  let weighted = 0
  for (const deal of deals) {
    value += deal.value
    weighted += deal.value * deal.probability
  }
  return { count: deals.length, value, expected: Math.round(weighted / 100) }
}

export const openDeals = (deals: Deal[]) => deals.filter((deal) => isOpen(deal.stage))

/**
 * What the backend will do when a card is moved, so the screen can show it at once.
 * `beforeId` is the card that ends up just below it, or null for the end of the column.
 */
export function moveDeal(deals: Deal[], id: number, stage: Stage, beforeId: number | null): Deal[] {
  const deal = deals.find((d) => d.id === id)
  if (!deal) return deals
  const moved: Deal =
    deal.stage === stage
      ? deal
      : {
          ...deal,
          stage,
          probability: stageInfo(stage).probability,
          actual_close: isOpen(stage) ? null : today(),
        }
  const others = deals.filter((d) => d.id !== id)
  const column = toColumns(others)[stage]
  const index = column.findIndex((d) => d.id === beforeId)
  column.splice(index === -1 ? column.length : index, 0, moved)

  const renumbered = new Map<number, Deal>()
  const renumber = (cards: Deal[]) =>
    cards.forEach((card, position) => 
      renumbered.set(card.id, card.position === position ? card : { ...card, position }),
    )
  renumber(column)
  if (deal.stage !== stage) renumber(toColumns(others)[deal.stage])
  return deals.map((d) => renumbered.get(d.id) ?? d)
}

/** Put the dragged card where `overId` is. Null means the end of the column. */
export function placeCard(
  columns: Columns<number>,
  id: number,
  stage: Stage,
  overId: number | null,
  below = false,
): Columns<number> {
  const without = mapStages((s) => columns[s].filter((card) => card !== id))
  const over = overId === null ? -1 : without[stage].indexOf(overId)
  without[stage].splice(over === -1 ? without[stage].length : over + (below ? 1 : 0), 0, id)
  return without
}

/**
 * The card that will be just below a dropped one: the next one showing, or else the
 * first hidden one, because the end of the visible cards isn't always the column's end.
 */
export function cardBelow(visible: number[], all: number[], id: number): number | null {
  const next = visible[visible.indexOf(id) + 1]
  return next ?? all.find((card) => card !== id && !visible.includes(card)) ?? null
}
