import { Badge } from '../../components/ui/Badge'
import { Button, ButtonLink } from '../../components/ui/Button'
import { ChoiceGroup } from '../../components/ui/ChoiceGroup'
import { DataTable, type Column } from '../../components/ui/DataTable'
import { EmptyState } from '../../components/ui/EmptyState'
import { Field, Input } from '../../components/ui/Field'
import { PageHeader } from '../../components/ui/PageHeader'
import { Pagination } from '../../components/ui/Pagination'
import { categoryLabels, motorcycleName, statusLabels, statusTones, type Motorcycle } from '../../features/motorcycles/labels'
import { useMotorcycleList } from '../../features/motorcycles/useMotorcycles'
import { useShop } from '../../features/shop/shop'
import { Loaded } from '../shared/Loaded'
import { LongText } from '../shared/LongText'

const statuses = [{ value: '', label: 'All' }, ...Object.entries(statusLabels).map(([value, label]) => ({ value, label }))]

/** Every motorcycle the shop owns, with what admins look after: status, price and odometer. */
export function FleetPage() {
  const { money } = useShop()
  const { list, filters, setFilters, clearFilters, hasFilters, setPage } = useMotorcycleList({ perPage: 20 })

  const columns: Column<Motorcycle>[] = [
    { header: 'Motorcycle', cell: (motorcycle) => <LongText>{motorcycleName(motorcycle)}</LongText> },
    { header: 'Plate number', cell: (motorcycle) => motorcycle.plate_number },
    { header: 'Category', cell: (motorcycle) => categoryLabels[motorcycle.category] },
    {
      header: 'Status',
      cell: (motorcycle) => (
        <span className="inline-flex flex-wrap gap-x-4 gap-y-1">
          <Badge tone={statusTones[motorcycle.status]}>{statusLabels[motorcycle.status]}</Badge>
          {motorcycle.is_out && <Badge tone="info">Out now</Badge>}
        </span>
      ),
    },
    { header: 'Odometer', cell: (motorcycle) => `${motorcycle.odometer_km.toLocaleString('en')} km`, align: 'right' },
    { header: 'Per day', cell: (motorcycle) => money(motorcycle.daily_rate), align: 'right' },
  ]

  return (
    <>
      <title>Motorcycles · Motorcycle Rental</title>
      <PageHeader title="Motorcycles" actions={<ButtonLink to="/admin/motorcycles/new">Add a motorcycle</ButtonLink>} />

      <search aria-label="Filter motorcycles" className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div className="w-full max-w-md">
          <Field label="Search">
            <Input
              type="search"
              placeholder="Brand, model or plate number"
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
              title={hasFilters ? 'No motorcycles match' : 'There are no motorcycles yet'}
              action={
                hasFilters ? (
                  <Button variant="secondary" onClick={clearFilters}>
                    Show all motorcycles
                  </Button>
                ) : (
                  <ButtonLink to="/admin/motorcycles/new">Add the first one</ButtonLink>
                )
              }
            />
          ) : (
            <div aria-busy={list.isPlaceholderData} className="grid grid-cols-1 gap-6 transition aria-busy:opacity-60">
              <DataTable
                caption="Motorcycles"
                columns={columns}
                rows={items}
                rowKey={(motorcycle) => motorcycle.id}
                actions={(motorcycle) => (
                  <ButtonLink
                    variant="secondary"
                    to={`/admin/motorcycles/${motorcycle.id}`}
                    aria-label={`Edit ${motorcycleName(motorcycle)} ${motorcycle.plate_number}`}
                  >
                    Edit
                  </ButtonLink>
                )}
              />
              <Pagination page={meta.currentPage} pageCount={meta.pageCount} onChange={setPage} />
            </div>
          )
        }
      </Loaded>
    </>
  )
}
