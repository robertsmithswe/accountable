import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { DataTable, type Column } from './DataTable'

interface Row {
  id: number
  name: string
  value: number
  date: string | null
}
const ROWS: Row[] = [
  { id: 1, name: 'banana', value: 900, date: '2026-02-01' },
  { id: 2, name: 'Cherry', value: 10000, date: null },
  { id: 3, name: 'Apple', value: 2000, date: '2025-12-31' },
]
const COLUMNS: Column<Row>[] = [
  { header: 'Name', value: (r) => r.name },
  { header: 'Value', value: (r) => r.value, numeric: true },
  { header: 'Date', value: (r) => r.date },
]
const searchText = (r: Row) => [r.name, r.date]

const setup = (rows = ROWS) => {
  const onEdit = vi.fn()
  const onDelete = vi.fn()
  render(
    <DataTable noun="fruit" {...{ rows, onEdit, onDelete, searchText }} columns={COLUMNS} />,
  )
  return { onEdit, onDelete, user: userEvent.setup() }
}
const names = () =>
  screen.getAllByRole('row').slice(1).map((row) => within(row).getAllByRole('cell')[0].textContent)

describe('DataTable', () => {
  it('sorts text, money and dates both ways, with blanks last', async () => {
    const { user } = setup()
    const sortBy = (name: string) => user.click(screen.getByRole('button', { name }))
    await sortBy('Name')
    expect(names()).toEqual(['Apple', 'banana', 'Cherry'])
    expect(screen.getByRole('columnheader', { name: 'Name' })).toHaveAttribute('aria-sort', 'ascending')
    await sortBy('Name')
    expect(names()).toEqual(['Cherry', 'banana', 'Apple'])
    await sortBy('Value')
    expect(names()).toEqual(['banana', 'Apple', 'Cherry'])
    await sortBy('Date')
    expect(names()).toEqual(['Apple', 'banana', 'Cherry'])
    await sortBy('Date')
    expect(names()).toEqual(['banana', 'Apple', 'Cherry'])
  })

  it('searches, and says when nothing is found', async () => {
    const { user } = setup()
    const box = screen.getByRole('searchbox', { name: 'Search fruits' })
    await user.type(box, 'AN')
    expect(names()).toEqual(['banana'])
    await user.clear(box)
    await user.type(box, 'zzz')
    expect(screen.getByText('No fruits found')).toBeVisible()
    expect(screen.queryByRole('table')).toBeNull()
  })

  it('has an empty state', () => {
    setup([])
    expect(screen.getByText('Add your first fruit with the button above.')).toBeVisible()
  })

  it('shows rows in pages, and a search starts from the first', async () => {
    const many = Array.from({ length: 30 }, (_, i) => ({ ...ROWS[1], id: i, name: `Fruit ${i}` }))
    const { user } = setup(many)
    expect(names()).toHaveLength(25)
    await user.click(screen.getByRole('button', { name: 'Next' }))
    expect(names()).toHaveLength(5)
    await user.type(screen.getByRole('searchbox'), 'fruit 10')
    expect(names()).toHaveLength(1)
  })

  it('edits and deletes the right row', async () => {
    const { user, onEdit, onDelete } = setup()
    await user.click(screen.getByRole('button', { name: 'Edit Cherry' }))
    await user.click(screen.getByRole('button', { name: 'Delete Apple' }))
    expect(onEdit).toHaveBeenCalledWith(ROWS[1])
    expect(onDelete).toHaveBeenCalledWith(ROWS[2])
  })
})
