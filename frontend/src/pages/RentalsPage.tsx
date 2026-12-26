import { Link } from 'react-router'
import { Badge } from '../components/ui/Badge'
import { Button, ButtonLink } from '../components/ui/Button'
import { ChoiceGroup } from '../components/ui/ChoiceGroup'
import { DataTable, type Column } from '../components/ui/DataTable'
import { EmptyState } from '../components/ui/EmptyState'
import { Field, Input } from '../components/ui/Field'
import { PageHeader } from '../components/ui/PageHeader'
import { Pagination } from '../components/ui/Pagination'
import { isStaff, useUser } from '../features/auth/useSession'
import { motorcycleName } from '../features/motorcycles/labels'
import { rentalBadge, rentalStatusLabels, type Rental } from '../features/rentals/status'
import { useRentalList } from '../features/rentals/useRentals'
import { useShop } from '../features/shop/shop'
import { formatDate } from '../lib/format'
import { Loaded } from './shared/Loaded'
import { LongText } from './shared/LongText'
import { RentalCard } from './shared/RentalCard'

const statuses = [
  { value: '', label: 'All' },
  ...Object.entries(rentalStatusLabels).map(([value, label]) => ({ value, label })),
  { value: 'overdue', label: 'Overdue' },
]

/** Clients see their own rentals here, as motorcycles in their places. Staff see everyone's, as a dense table. */
export function RentalsPage() {
  const { today, money } = useShop()
  const staff = isStaff(useUser())
  const { list, filters, setFilters, clearFilters, hasFilters, setPage } = useRentalList()

  const columns: Column<Rental>[] = [
    { header: 'Motorcycle', cell: (rental) => <LongText>{motorcycleName(rental.motorcycle)}</LongText> },
    { header: 'Reference', cell: (rental) => rental.reference },
    { header: 'Client', cell: (rental) => <LongText>{rental.client.name}</LongText> },
    { header: 'From', cell: (rental) => formatDate(rental.start_date) },
    { header: 'To', cell: (rental) => formatDate(rental.end_date) },
    {
      header: 'Status',
      cell: (rental) => {
        const badge = rentalBadge(rental, today)
        return <Badge tone={badge.tone}>{badge.label}</Badge>
      },
    },
    { header: 'Total', cell: (rental) => money(rental.total_amount), align: 'right' },
  ]

  return (
    <>
      <title>{`${staff ? 'Rentals' : 'My rentals'} · Motorcycle Rental`}</title>
      <PageHeader title={staff ? 'Rentals' : 'My rentals'} actions={<ButtonLink to="/">Book a motorcycle</ButtonLink>} />

      <search aria-label="Filter rentals" className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div className="w-full max-w-md">
          <Field label="Search">
            <Input
              type="search"
              placeholder={staff ? 'Reference, motorcycle, plate or client' : 'Reference or motorcycle'}
              value={filters.q}
              onChange={(event) => setFilters({ q: event.target.value })}
            />
          </Field>
        </div>
        <ChoiceGroup legend="Status" hideLegend options={statuses} value={filters.status} onChange={(status) => setFilters({ status })} />
      </search>

      <Loaded query={list}>
        {({ items, _meta: meta }) =>
          items.length === 0 ? (
            <EmptyState
              title={hasFilters ? 'No rentals match' : staff ? 'There are no rentals yet' : 'You have no rentals yet'}
              action={
                hasFilters ? (
                  <Button variant="secondary" onClick={clearFilters}>
                    Show all rentals
                  </Button>
                ) : (
                  <ButtonLink to="/">Book the first one</ButtonLink>
                )
              }
            />
          ) : (
            <div aria-busy={list.isPlaceholderData} className="grid grid-cols-1 gap-6 transition aria-busy:opacity-60">
              {staff ? (
                <DataTable
                  caption="Rentals"
                  columns={columns}
                  rows={items}
                  rowKey={(rental) => rental.id}
                  actions={(rental) => (
                    <Link
                      to={`/rentals/${rental.id}`}
                      aria-label={`Open rental ${rental.reference}`}
                      className="inline-flex min-h-11 items-center font-semibold link"
                    >
                      Open
                    </Link>
                  )}
                />
              ) : (
                <ul aria-label="My rentals" className="grid gap-5 md:grid-cols-2 xl:grid-cols-3 xl:gap-7">
                  {items.map((rental, index) => (
                    <RentalCard key={rental.id} rental={rental} index={index}>
                      <p>
                        {formatDate(rental.start_date)} to {formatDate(rental.end_date)}
                      </p>
                      <p className="flex items-baseline justify-between gap-4">
                        <span className="text-muted">Total</span> <span className="font-semibold">{money(rental.total_amount)}</span>
                      </p>
                    </RentalCard>
                  ))}
                </ul>
              )}
              <Pagination page={meta.currentPage} pageCount={meta.pageCount} onChange={setPage} />
            </div>
          )
        }
      </Loaded>
    </>
  )
}
