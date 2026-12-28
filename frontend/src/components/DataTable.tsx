import {
  columnVisibilityFeature,
  createPaginatedRowModel,
  createSortedRowModel,
  rowPaginationFeature,
  rowSortingFeature,
  tableFeatures,
  useTable,
  type ColumnDef,
  type SortingState,
} from '@tanstack/react-table'
import { ArrowDown, ArrowUp, ChevronsUpDown, Pencil, Search, Trash2 } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { plural } from '../lib/money'
import { Empty } from './States'

const features = tableFeatures({
  columnVisibilityFeature,
  rowSortingFeature,
  rowPaginationFeature,
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
})

const PAGE_SIZE = 25

export interface Column<T> {
  header: string
  /** What the column sorts by. Blanks (null) always go last. */
  value: (row: T) => string | number | null
  /** What it shows, if that isn't the value itself. */
  cell?: (row: T) => ReactNode
  numeric?: boolean
}

export function DataTable<T extends { id: number; name: string }>(props: {
  /** What the rows are, such as "deal". */
  noun: string
  rows: T[]
  columns: Column<T>[]
  /** The text a search looks through. */
  searchText: (row: T) => (string | null)[]
  /** Controls beside the search box. */
  filters?: ReactNode
  sortBy?: string
  onEdit: (row: T) => void
  onDelete: (row: T) => void
}) {
  const { rows, columns, searchText, noun } = props
  const [search, setSearch] = useState('')
  const [sorting, setSorting] = useState<SortingState>(
    props.sortBy ? [{ id: props.sortBy, desc: false }] : [],
  )
  const [page, setPage] = useState(0)

  const found = useMemo(() => {
    const words = search.toLowerCase().split(/\s+/).filter(Boolean)
    if (!words.length) return rows
    return rows.filter((row) => {
      const text = searchText(row).filter(Boolean).join(' ').toLowerCase()
      return words.every((word) => text.includes(word))
    })
  }, [rows, search, searchText])

  const definitions = useMemo(
    () =>
      columns.map(
        (column): ColumnDef<typeof features, T, unknown> => ({
          id: column.header,
          accessorFn: (row) => column.value(row) ?? undefined,
          header: column.header,
          sortUndefined: 'last',
          sortDescFirst: false,
          sortFn: (a, b, id) => compare(a.getValue(id), b.getValue(id)),
        }),
      ),
    [columns],
  )

  // A filter or a delete can leave fewer pages than before.
  const pageCount = Math.max(1, Math.ceil(found.length / PAGE_SIZE))
  const pageIndex = Math.min(page, pageCount - 1)
  const table = useTable({
    features,
    data: found,
    columns: definitions,
    getRowId: (row) => String(row.id),
    enableMultiSort: false,
    autoResetPageIndex: false,
    state: { sorting, pagination: { pageIndex, pageSize: PAGE_SIZE } },
    onSortingChange: (update) => {
      setSorting(update)
      setPage(0)
    },
  })

  const first = pageIndex * PAGE_SIZE
  return (
    <div className="panel table-panel">
      <div className="toolbar">
        <label className="search">
          <Search size={17} aria-hidden />
          <input
            type="search"
            placeholder={`Search ${noun}s`}
            aria-label={`Search ${noun}s`}
            value={search}
            onChange={(event) => {
              setSearch(event.target.value)
              setPage(0)
            }}
          />
        </label>
        {props.filters}
        <span className="soft small count" aria-live="polite">
          {plural(found.length, noun)}
        </span>
      </div>
      {found.length === 0 ? (
        <Empty title={`No ${noun}s found`}>
          {search ? 'Try a different search.' : `Add your first ${noun} with the button above.`}
        </Empty>
      ) : (
        <div className="table-scroll">
          <table>
            <thead>
              {table.getHeaderGroups().map((group) => (
                <tr key={group.id}>
                  {group.headers.map((header, index) => {
                    const sorted = header.column.getIsSorted()
                    const Arrow = sorted === 'asc' ? ArrowUp : sorted ? ArrowDown : ChevronsUpDown
                    return (
                      <th
                        key={header.id}
                        className={columns[index].numeric ? 'numeric' : undefined}
                        aria-sort={
                          sorted === 'asc' ? 'ascending' : sorted ? 'descending' : undefined
                        }
                      >
                        <button onClick={header.column.getToggleSortingHandler()}>
                          {columns[index].header}
                          <Arrow size={14} aria-hidden className={sorted ? '' : 'faint'} />
                        </button>
                      </th>
                    )
                  })}
                  <th>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              ))}
            </thead>
            <tbody>
              {table.getRowModel().rows.map(({ id, original: row }) => (
                <tr key={id}>
                  {columns.map((column) => (
                    <td key={column.header} className={column.numeric ? 'numeric num' : undefined}>
                      {column.cell ? column.cell(row) : column.value(row)}
                    </td>
                  ))}
                  <td className="actions">
                    <button className="icon" aria-label={`Edit ${row.name}`} onClick={() => props.onEdit(row)}>
                      <Pencil size={16} />
                    </button>
                    <button className="icon" aria-label={`Delete ${row.name}`} onClick={() => props.onDelete(row)}>
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {pageCount > 1 && (
        <div className="pager">
          <span className="soft small">
            {first + 1} to {Math.min(first + PAGE_SIZE, found.length)} of{' '}
            {found.length.toLocaleString('en-US')}
          </span>
          <button className="btn quiet" disabled={pageIndex === 0} onClick={() => setPage(pageIndex - 1)}>
            Previous
          </button>
          <button className="btn quiet" disabled={pageIndex === pageCount - 1} onClick={() => setPage(pageIndex + 1)}>
            Next
          </button>
        </div>
      )}
    </div>
  )
}

const collator = new Intl.Collator('en', { sensitivity: 'base', numeric: true })

const compare = (a: unknown, b: unknown) =>
  typeof a === 'number' && typeof b === 'number' ? a - b : collator.compare(String(a), String(b))
