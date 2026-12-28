import {
  closestCenter,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MeasuringStrategy,
  PointerSensor,
  useSensor,
  useSensors,
  type Announcements,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
  type KeyboardCoordinateGetter,
  type UniqueIdentifier,
} from '@dnd-kit/core'
import { useMemo, useState } from 'react'
import type { Deal, Stage } from '../../api/types'
import { cardBelow, placeCard, toColumns, type Columns } from '../../lib/board'
import { isOpen, stageIndex, stageInfo, STAGES } from '../../lib/stages'
import { CardFace } from './Card'
import { Column } from './Column'

const FIRST_CLOSED = 5
const SHOW_MORE = 20

/** Cards have a deal's id. An empty column is a drop target with its stage's id. */
const isStage = (id: UniqueIdentifier): id is Stage => typeof id === 'string'

export function Board(props: {
  deals: Deal[]
  onAdd: (stage: Stage) => void
  onMove: (deal: Deal, stage: Stage, beforeId: number | null) => void
}) {
  const { deals } = props
  const columns = useMemo(() => toColumns(deals), [deals])
  const byId = useMemo(() => new Map(deals.map((d) => [d.id, d])), [deals])
  const [limits, setLimits] = useState({ won: FIRST_CLOSED, lost: FIRST_CLOSED })
  const [activeId, setActiveId] = useState<number | null>(null)
  // Where the cards showing are while one is being dragged.
  const [dragged, setDragged] = useState<Columns<number> | null>(null)

  const resting = useMemo(() => {
    const ids = (stage: Stage) => {
      const all = columns[stage].map((d) => d.id)
      return isOpen(stage) ? all : all.slice(0, limits[stage as 'won' | 'lost'])
    }
    return Object.fromEntries(STAGES.map(({ id }) => [id, ids(id)])) as Columns<number>
  }, [columns, limits])
  const showing = dragged ?? resting

  const stageOf = (id: UniqueIdentifier): Stage | undefined =>
    isStage(id) ? id : STAGES.find((s) => showing[s.id].includes(Number(id)))?.id

  const sensors = useSensors(
    // A small movement starts a drag, so a click still opens the deal.
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: useKeyboardCoordinates(showing),
      keyboardCodes: { start: ['Space'], cancel: ['Escape'], end: ['Space'] },
    }),
  )

  const stop = () => {
    setActiveId(null)
    setDragged(null)
  }

  // Crossing into another column moves the card there, so the others make room.
  const onDragOver = ({ active, over }: DragOverEvent) => {
    if (!over) return
    const id = Number(active.id)
    const from = stageOf(id)
    const to = stageOf(over.id)
    if (!to || from === to) return
    const rect = active.rect.current.translated
    const below = !!rect && rect.top + rect.height / 2 > over.rect.top + over.rect.height / 2
    setDragged(placeCard(showing, id, to, isStage(over.id) ? null : Number(over.id), below))
  }

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    const id = Number(active.id)
    const deal = byId.get(id)
    const stage = stageOf(id)
    stop()
    if (!over || !deal || !stage) return
    let visible = showing
    if (over.id !== active.id && !isStage(over.id)) {
      const cards = showing[stage]
      const movingDown = cards.indexOf(id) < cards.indexOf(Number(over.id))
      visible = placeCard(showing, id, stage, Number(over.id), movingDown)
    }
    const before = cardBelow(visible[stage], columns[stage].map((d) => d.id), id)
    const column = columns[stage]
    const unchanged =
      deal.stage === stage && before === (column[column.indexOf(deal) + 1]?.id ?? null)
    if (unchanged) return
    if (stage === 'won' || stage === 'lost') {
      // Keep the dropped card in view, even when it's the last one showing.
      const index = visible[stage].indexOf(id)
      setLimits((old) => ({ ...old, [stage]: Math.max(old[stage], index + 1) }))
    }
    props.onMove(deal, stage, before)
  }

  const active = activeId === null ? undefined : byId.get(activeId)
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={nearestCardInColumn}
      measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}
      accessibility={{
        announcements: announce((id) => byId.get(Number(id))?.name ?? '', stageOf),
        screenReaderInstructions: {
          draggable:
            'Press Enter to open the deal. Press Space to pick up the card, the arrow keys to move it, Space to drop it and Escape to cancel.',
        },
      }}
      onDragStart={({ active }) => {
        setActiveId(Number(active.id))
        setDragged(resting)
      }}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
      onDragCancel={stop}
    >
      <div className={active ? 'board dragging' : 'board'}>
        {STAGES.map(({ id }) => (
          <Column
            key={id}
            stage={id}
            deals={columns[id]}
            cards={showing[id].flatMap((card) => byId.get(card) ?? [])}
            onAdd={() => props.onAdd(id)}
            onShowMore={() =>
              setLimits((old) => ({ ...old, [id]: old[id as 'won' | 'lost'] + SHOW_MORE }))
            }
          />
        ))}
      </div>
      {/* While it settles after a drop, it mustn't block the card underneath. */}
      <DragOverlay style={{ pointerEvents: 'none' }}>
        {active && <CardFace deal={active} lifted />}
      </DragOverlay>
    </DndContext>
  )
}

/**
 * The column is the one the pointer is over or nearest to, however short it is.
 * Within it, the target is the nearest card.
 */
const nearestCardInColumn: CollisionDetection = (args) => {
  const { droppableContainers, droppableRects, collisionRect } = args
  const x = args.pointerCoordinates?.x ?? collisionRect.left + collisionRect.width / 2
  let nearest: { stage: Stage; distance: number } | undefined
  for (const { id } of droppableContainers) {
    const rect = isStage(id) && droppableRects.get(id)
    if (!rect) continue
    const distance = Math.max(rect.left - x, x - rect.right, 0)
    if (!nearest || distance < nearest.distance) nearest = { stage: id as Stage, distance }
  }
  if (!nearest) return []
  const { stage } = nearest
  const cards = droppableContainers.filter((c) => c.data.current?.stage === stage)
  return closestCenter({
    ...args,
    droppableContainers: cards.length ? cards : droppableContainers.filter((c) => c.id === stage),
  })
}

/** Up and down go to the next card. Left and right go to the next column. */
function useKeyboardCoordinates(showing: Columns<number>): KeyboardCoordinateGetter {
  return (event, { context: { over, collisionRect, droppableRects } }) => {
    if (!over || !collisionRect) return
    const stage = isStage(over.id)
      ? over.id
      : STAGES.find((s) => showing[s.id].includes(Number(over.id)))?.id
    if (!stage) return
    const cards = showing[stage]
    const step = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[event.code]
    if (!step) return
    event.preventDefault()

    let target: UniqueIdentifier | undefined
    if (event.code === 'ArrowUp' || event.code === 'ArrowDown') {
      target = cards[cards.indexOf(Number(over.id)) + step]
    } else {
      const next = STAGES[stageIndex(stage) + step]?.id
      if (!next) return
      const middle = collisionRect.top + collisionRect.height / 2
      const away = (id: number) => {
        const rect = droppableRects.get(id)
        return rect ? Math.abs(rect.top + rect.height / 2 - middle) : Infinity
      }
      target = showing[next].length
        ? showing[next].reduce((best, id) => (away(id) < away(best) ? id : best))
        : next
    }
    const rect = target === undefined ? undefined : droppableRects.get(target)
    if (!rect || target === undefined) return
    return {
      x: rect.left,
      // Line the middles up, because cards aren't all the same height.
      y: isStage(target) ? rect.top : rect.top + (rect.height - collisionRect.height) / 2,
    }
  }
}

function announce(
  name: (id: UniqueIdentifier) => string,
  stageOf: (id: UniqueIdentifier) => Stage | undefined,
): Announcements {
  const place = (id: UniqueIdentifier) => {
    const stage = stageOf(id)
    return stage ? stageInfo(stage).label : 'the board'
  }
  return {
    onDragStart: ({ active }) => `Picked up ${name(active.id)}.`,
    onDragOver: ({ active, over }) =>
      over ? `${name(active.id)} is over ${place(over.id)}.` : undefined,
    onDragEnd: ({ active, over }) =>
      over ? `${name(active.id)} was dropped in ${place(over.id)}.` : undefined,
    onDragCancel: ({ active }) => `${name(active.id)} is back where it was.`,
  }
}
