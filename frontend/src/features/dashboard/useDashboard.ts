import { useQuery } from '@tanstack/react-query'
import { api, unwrap } from '../../api/client'
import { useRentals } from '../rentals/useRentals'

/** Today's numbers, and the rentals behind the ones that need attention. */
export function useDashboard() {
  const summary = useQuery({
    // Under "rentals", because every changed rental can change these numbers.
    queryKey: ['rentals', 'summary'],
    queryFn: () => unwrap(api.GET('/dashboard/summary')),
  })
  // The ones that should come back first are at the top.
  const out = useRentals({ status: 'active', sort: 'end_date', 'per-page': 50 })

  return { summary, out }
}
