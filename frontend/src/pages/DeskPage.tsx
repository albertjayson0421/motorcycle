import type { UseQueryResult } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import type { Schemas } from '../api/client'
import { ButtonLink } from '../components/ui/Button'
import { EmptyState } from '../components/ui/EmptyState'
import { Field, Input } from '../components/ui/Field'
import { PageHeader } from '../components/ui/PageHeader'
import type { Rental } from '../features/rentals/status'
import { useDesk } from '../features/rentals/useRentals'
import { useShop } from '../features/shop/shop'
import { formatDate } from '../lib/format'
import { Loaded } from './shared/Loaded'
import { RentalCard } from './shared/RentalCard'

const noMatch = 'Nothing here matches your search.'

/** Where staff start their day: who is coming to collect a motorcycle, and who is bringing one back. */
export function DeskPage() {
  const { today } = useShop()
  const { search, setSearch, reserved, out, canLeave, later } = useDesk()

  return (
    <>
      <title>Check-out and check-in · Motorcycle Rental</title>
      <PageHeader title="Check-out and check-in" description={`Today is ${formatDate(today)}.`} />
      <div className="max-w-md">
        <Field label="Find a rental">
          <Input
            type="search"
            placeholder="Client, plate number or reference"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </Field>
      </div>
      <div className="grid grid-cols-1 items-start gap-x-7 gap-y-10 md:grid-cols-2">
        <Section title="Coming back" query={out} rentals={out.data?.items ?? []} empty={search ? noMatch : 'No motorcycles are out.'}>
          {(rental) => (
            <ButtonLink to={`/rentals/${rental.id}/check-in`} size="lg" block>
              Check in
            </ButtonLink>
          )}
        </Section>
        <div className="grid grid-cols-1 gap-10">
          <Section
            title="Ready to leave"
            query={reserved}
            rentals={canLeave}
            empty={search ? noMatch : 'Nobody is due to collect a motorcycle today.'}
          >
            {(rental) => (
              <ButtonLink to={`/rentals/${rental.id}/check-out`} size="lg" block>
                Check out
              </ButtonLink>
            )}
          </Section>
          {later.length > 0 && <Section title="Other reservations" query={reserved} rentals={later} />}
        </div>
      </div>
    </>
  )
}

type SectionProps = {
  title: string
  query: UseQueryResult<{ items: Schemas['Rental'][] }>
  rentals: Rental[]
  /** What it says when there is nothing in it. */
  empty?: string
  /** The button for one rental. */
  children?: (rental: Rental) => ReactNode
}

function Section({ title, query, rentals, empty = '', children }: SectionProps) {
  return (
    <section className="grid grid-cols-1 gap-4">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-[1.375rem]">{title}</h2>
        {query.data && <p className="text-muted">{rentals.length}</p>}
      </div>
      <Loaded query={query} look="card">
        {() =>
          rentals.length === 0 ? (
            <EmptyState title={empty} look="card" />
          ) : (
            <ul className="grid gap-4">
              {rentals.map((rental, index) => (
                <RentalCard key={rental.id} rental={rental} index={index} action={children?.(rental)}>
                  <p className="font-semibold wrap-anywhere">{rental.client.name}</p>
                  <p className="text-[0.9375rem]">{rental.client.phone}</p>
                  <p className="text-[0.9375rem] text-muted">
                    {formatDate(rental.start_date)} to {formatDate(rental.end_date)}
                  </p>
                </RentalCard>
              ))}
            </ul>
          )
        }
      </Loaded>
    </section>
  )
}
