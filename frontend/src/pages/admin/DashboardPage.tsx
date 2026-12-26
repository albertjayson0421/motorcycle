import type { ReactNode } from 'react'
import { Link } from 'react-router'
import type { Schemas } from '../../api/client'
import { LitPlace } from '../../components/garage/LitPlace'
import { Badge } from '../../components/ui/Badge'
import { ButtonLink } from '../../components/ui/Button'
import { DataTable, type Column } from '../../components/ui/DataTable'
import { EmptyState } from '../../components/ui/EmptyState'
import { ErrorState } from '../../components/ui/ErrorState'
import { Loading } from '../../components/ui/Loading'
import { PageHeader } from '../../components/ui/PageHeader'
import { StatTile } from '../../components/ui/StatTile'
import { useDashboard } from '../../features/dashboard/useDashboard'
import { useFleetToday, type FleetPlace } from '../../features/dashboard/useFleetToday'
import { motorcycleBadge, motorcycleName } from '../../features/motorcycles/labels'
import { rentalBadge, type Rental } from '../../features/rentals/status'
import { useShop } from '../../features/shop/shop'
import { formatDate, formatMonth } from '../../lib/format'
import { Loaded } from '../shared/Loaded'
import { LongText } from '../shared/LongText'
import { MotorcyclePicture } from '../shared/MotorcyclePicture'

/** What an admin wants to know first: today's numbers, where every motorcycle is, and which ones should come back. */
export function DashboardPage() {
  const { today, money } = useShop()
  const { summary, out } = useDashboard()

  const columns: Column<Rental>[] = [
    { header: 'Motorcycle', cell: (rental) => <LongText>{motorcycleName(rental.motorcycle)}</LongText> },
    { header: 'Client', cell: (rental) => <LongText>{rental.client.name}</LongText> },
    { header: 'Phone', cell: (rental) => rental.client.phone },
    { header: 'Due back', cell: (rental) => formatDate(rental.end_date) },
    {
      header: 'Status',
      cell: (rental) => {
        const badge = rentalBadge(rental, today)
        return <Badge tone={badge.tone}>{badge.label}</Badge>
      },
    },
    { header: 'Total so far', cell: (rental) => money(rental.total_amount), align: 'right' },
  ]

  return (
    <>
      <title>Dashboard · Motorcycle Rental</title>
      <PageHeader title="Dashboard" description={`Today is ${formatDate(today)}.`} />
      <Loaded query={summary} waiting={<Numbers />} look="card">
        {(numbers) => <Numbers numbers={numbers} />}
      </Loaded>

      <GarageToday />

      <section aria-labelledby="late" className="grid grid-cols-1 gap-5">
        <h2 id="late" className="text-2xl">
          Late, or due back today
        </h2>
        <Loaded query={out} look="card">
          {({ items }) => {
            const expected = items.filter((rental) => rental.end_date <= today)
            return expected.length === 0 ? (
              <EmptyState
                title="Nothing is late or due back today"
                action={
                  <ButtonLink to="/rentals" variant="secondary">
                    See all rentals
                  </ButtonLink>
                }
                look="card"
              />
            ) : (
              <DataTable
                caption="Late, or due back today"
                columns={columns}
                rows={expected}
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
            )
          }}
        </Loaded>
      </section>
    </>
  )
}

/** Today's numbers. Their places are there already while they load. */
function Numbers({ numbers }: { numbers?: Schemas['DashboardSummary'] }) {
  const { today, money } = useShop()

  return (
    <ul className="grid max-md:border-b max-md:border-line md:-mx-4 md:grid-cols-[1fr_1fr_1fr_minmax(max-content,1.15fr)] xl:-mx-6">
      <Tile to="/rentals?status=active">
        <StatTile label="Out now" value={numbers?.out_now} hint="Motorcycles with clients" tone="info" isLink />
      </Tile>
      <Tile to="/desk">
        <StatTile label="Due back today" value={numbers?.due_today} hint="Still out, and expected today" tone="warning" isLink />
      </Tile>
      <Tile to="/rentals?status=overdue">
        <StatTile label="Overdue" value={numbers?.overdue} hint="Should be back already" tone="danger" isLink />
      </Tile>
      <Tile to="/rentals?status=completed">
        <StatTile
          label={`Revenue in ${formatMonth(today)}`}
          value={numbers && money(numbers.revenue_this_month)}
          hint="Rentals that came back"
          isLink
        />
      </Tile>
    </ul>
  )
}

/** Each number leads to the rentals behind it. */
function Tile({ to, children }: { to: string; children: ReactNode }) {
  return (
    <li className="border-line max-md:border-t md:row-span-3 md:grid md:grid-rows-subgrid md:not-first:border-l">
      <Link
        to={to}
        className="block rounded-control py-3 transition hover:bg-surface md:row-span-3 md:grid md:grid-rows-subgrid md:px-4 md:py-1 xl:px-6"
      >
        {children}
      </Link>
    </li>
  )
}

/** Every motorcycle in its place. One that is out leaves its place empty, and a lamp in another colour says that it should be back. */
function GarageToday() {
  const { places, total, failed } = useFleetToday()

  return (
    <section aria-labelledby="garage" className="grid grid-cols-1 gap-5">
      <h2 id="garage" className="text-2xl">
        The garage today
      </h2>
      {places ? (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5 2xl:grid-cols-7">
          {places.map((place, index) => (
            <li key={place.motorcycle.id} style={{ '--wait': `${index * 70}ms` }}>
              <PlaceToday place={place} />
            </li>
          ))}
        </ul>
      ) : failed ? (
        <ErrorState look="card" message={failed.error?.message ?? ''} onRetry={() => void failed.refetch()} />
      ) : (
        <Loading />
      )}
      {total && total > 50 ? <p className="text-sm text-muted">These are the first 50 motorcycles.</p> : null}
    </section>
  )
}

function PlaceToday({ place: { motorcycle, rental } }: { place: FleetPlace }) {
  const { today } = useShop()
  const status = rental ? dueBadge(rental, today) : (motorcycleBadge(motorcycle) ?? ({ label: 'In the shop', tone: 'success' } as const))
  // The API gives 50 rentals at most, so a motorcycle can be out while its rental isn't here.
  const isOut = rental !== undefined || motorcycle.is_out
  const size = 'aspect-5/4 w-full'

  return (
    <Link
      to={rental ? `/rentals/${rental.id}` : `/motorcycles/${motorcycle.id}`}
      className="group flex h-full flex-col overflow-hidden rounded-card border border-transparent bg-surface transition hover:border-control"
    >
      {!isOut ? (
        <MotorcyclePicture url={motorcycle.image_url} isOff={motorcycle.status !== 'in_service'} className={size} />
      ) : status.tone === 'warning' || status.tone === 'danger' ? (
        <LitPlace tone={status.tone} className={size} />
      ) : (
        <LitPlace lamp="off" className={size} />
      )}
      <span className="flex grow flex-col gap-1.5 px-3 pt-2.5 pb-3">
        <span className="font-semibold text-balance wrap-anywhere">{motorcycleName(motorcycle)}</span>
        {/* It stands on one line with the second line of a long name next to it. */}
        {rental && (
          <span className="-mt-1.5 wrap-anywhere text-muted">
            <span className="text-sm">{rental.client.name}</span>
          </span>
        )}
        <span className="mt-auto">
          <Badge tone={status.tone}>{status.label}</Badge>
        </span>
      </span>
    </Link>
  )
}

/** Late and due today stand out. For every other motorcycle, the date says more than "Active". */
function dueBadge(rental: Rental, today: string) {
  return rental.end_date <= today
    ? rentalBadge(rental, today)
    : ({ label: `Due ${formatDate(rental.end_date)}`, tone: 'info' } as const)
}
