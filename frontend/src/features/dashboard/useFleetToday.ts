import { useQuery } from '@tanstack/react-query'
import { api, unwrap } from '../../api/client'
import { categories, type Motorcycle } from '../motorcycles/labels'
import type { Rental } from '../rentals/status'
import { useRentals } from '../rentals/useRentals'

export type FleetPlace = {
  motorcycle: Motorcycle
  /** The rental it is out with. Without one, it stands in the shop. */
  rental?: Rental
}

/**
 * The fleet as it is right now, for the garage on the dashboard. `rentalBadge` says if a rental is late or due today, and
 * `motorcycleBadge` if a motorcycle is in maintenance. The API gives 50 motorcycles at most, so this is no full list.
 */
export function useFleetToday() {
  const query = { sort: 'brand', 'per-page': 50 } as const
  const fleet = useQuery({
    queryKey: ['motorcycles', query],
    queryFn: () => unwrap(api.GET('/motorcycles', { params: { query } })),
  })
  // The dashboard asks for the same list, so it is loaded only once.
  const out = useRentals({ status: 'active', sort: 'end_date', 'per-page': 50 })

  const places: FleetPlace[] | undefined =
    fleet.data &&
    out.data &&
    fleet.data.items
      .filter((motorcycle) => motorcycle.status !== 'retired')
      // The same types stand next to each other, as in the garage on the first page.
      .toSorted((one, other) => categories.indexOf(one.category) - categories.indexOf(other.category))
      .map((motorcycle) => ({ motorcycle, rental: out.data.items.find((rental) => rental.motorcycle.id === motorcycle.id) }))

  return { places, total: fleet.data?._meta.totalCount, failed: [fleet, out].find((query) => query.isError && !query.data) }
}
