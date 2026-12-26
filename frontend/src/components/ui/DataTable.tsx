import type { ReactNode } from 'react'
import { useMediaQuery } from '../../lib/useMediaQuery'

export type Column<Row> = {
  /** The column heading. On phones it is the label next to the value. */
  header: string
  cell: (row: Row) => ReactNode
  align?: 'left' | 'right'
}

type DataTableProps<Row> = {
  /** Tells screen readers what the table holds. */
  caption: string
  /** The first column names the row. On phones it becomes the title of the row's card. */
  columns: readonly Column<Row>[]
  rows: readonly Row[]
  rowKey: (row: Row) => string | number
  /** Buttons or links for one row. */
  actions?: (row: Row) => ReactNode
}

const wideScreen = '(min-width: 64rem)'
/** The space beside a text. On the smallest screens with a table, the list of rentals needs every pixel. */
const cell = 'px-3 xl:px-4.5'

/** A table on wide screens and a list of cards on phones, so nobody has to scroll sideways. */
export function DataTable<Row>(props: DataTableProps<Row>) {
  return useMediaQuery(wideScreen) ? <WideTable {...props} /> : <CardList {...props} />
}

function WideTable<Row>({ caption, columns, rows, rowKey, actions }: DataTableProps<Row>) {
  return (
    <div className="relative overflow-x-auto rounded-panel border border-line bg-surface">
      <table className="w-full text-left text-[0.9375rem]">
        <caption className="sr-only">{caption}</caption>
        <thead className="border-b border-line text-sm text-muted">
          <tr>
            {columns.map((column) => (
              <th
                key={column.header}
                scope="col"
                className={`${cell} py-3 font-medium whitespace-nowrap ${column.align === 'right' ? 'text-right' : ''}`}
              >
                {column.header}
              </th>
            ))}
            {actions && (
              <th scope="col" className={`${cell} py-3`}>
                <span className="sr-only">Actions</span>
              </th>
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-line/60">
          {rows.map((row) => (
            <tr key={rowKey(row)} className="transition hover:bg-raised/45">
              {columns.map((column, index) => (
                <td
                  key={column.header}
                  className={`${cell} py-3 ${index === 0 ? 'font-semibold wrap-break-word' : 'whitespace-nowrap'} ${column.align === 'right' ? 'text-right' : ''}`}
                >
                  {column.cell(row)}
                </td>
              ))}
              {actions && (
                <td className={`${cell} py-2`}>
                  <div className="flex flex-wrap justify-end gap-2">{actions(row)}</div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function CardList<Row>({ caption, columns, rows, rowKey, actions }: DataTableProps<Row>) {
  const [title, ...details] = columns

  return (
    <ul aria-label={caption} className="grid gap-4 md:grid-cols-2">
      {rows.map((row) => (
        <li key={rowKey(row)} className="flex flex-col rounded-card bg-surface p-5">
          <div className="wide text-lg wrap-anywhere">{title?.cell(row)}</div>
          <dl className="mt-3 grid gap-2 text-[0.9375rem]">
            {details.map((column) => (
              <div key={column.header} className="flex items-baseline justify-between gap-4">
                <dt className="shrink-0 text-muted">{column.header}</dt>
                <dd className="min-w-0 text-right wrap-anywhere">{column.cell(row)}</dd>
              </div>
            ))}
          </dl>
          {actions && <div className="mt-auto flex flex-wrap gap-2 pt-4">{actions(row)}</div>}
        </li>
      ))}
    </ul>
  )
}
