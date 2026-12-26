import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, ApiError, unwrap } from '../../api/client'
import type { paths } from '../../api/schema'
import { useToast } from '../../components/ui/useToast'
import { useDebounced } from '../../lib/useDebounced'
import { useUrlFilters } from '../../lib/useUrlFilters'
import { useShop } from '../shop/shop'
import type { Rental } from './status'

type Query = NonNullable<paths['/rentals']['get']['parameters']['query']>

/** The rental list with its filters. Clients get their own rentals, and staff get all of them. */
export function useRentalList() {
  const { filters, page, ...url } = useUrlFilters(['q', 'status'])
  const q = useDebounced(filters.q)
  const isOverdue = filters.status === 'overdue'

  const list = useRentals({
    q: q || undefined,
    // "Overdue" isn't a status of its own. It is an active rental that is late.
    status: isOverdue ? undefined : ((filters.status || undefined) as Query['status']),
    overdue: isOverdue || undefined,
    page,
  })

  return { filters, ...url, page, list }
}

export function useRentals(query: Query) {
  return useQuery({
    queryKey: ['rentals', query],
    queryFn: () => unwrap(api.GET('/rentals', { params: { query } })),
    placeholderData: keepPreviousData,
  })
}

/** What staff work on at the counter: motorcycles that can leave, and motorcycles that are out. */
export function useDesk() {
  const { today } = useShop()
  const { filters, setFilters } = useUrlFilters(['q'])
  const q = useDebounced(filters.q) || undefined
  // Asked for on its own, so that other reservations can never push it off the list.
  const reserved = useRentals({ q, status: 'reserved', on: today, sort: 'start_date', 'per-page': 50 })
  const others = useRentals({ q, status: 'reserved', sort: 'start_date', 'per-page': 50 })
  const out = useRentals({ q, status: 'active', sort: 'end_date', 'per-page': 50 })

  return {
    search: filters.q,
    setSearch: (value: string) => setFilters({ q: value }),
    /** The reservations for today, which can be checked out. */
    reserved,
    canLeave: reserved.data?.items ?? [],
    out,
    /** Reservations for later, and those that nobody collected. */
    later: (others.data?.items ?? []).filter((rental) => !rental.allowed_actions.includes('check_out')),
  }
}

export function useRental(id: number) {
  return useQuery({
    queryKey: ['rentals', 'detail', id],
    queryFn: () => unwrap(api.GET('/rentals/{id}', { params: { path: { id } } })),
  })
}

export function useCancelRental(id: number, onDone: () => void) {
  const refresh = useRentalRefresh()
  const showToast = useToast()
  return useMutation({
    mutationFn: () => unwrap(api.POST('/rentals/{id}/cancel', { params: { path: { id } } })),
    onSuccess: async (rental) => {
      onDone()
      await refresh(rental)
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 409) {
        // Someone else was faster, usually with a check-out. There is nothing left to cancel then, so the dialog closes
        // together with its message.
        showToast({ tone: 'danger', text: error.message })
      }
      void refresh()
    },
  })
}

/**
 * One changed rental affects the rental lists and what is free, so this loads all of them again. That takes a moment, so
 * messages shouldn't wait for it. A changed rental that the API sent back shows up at once.
 */
export function useRentalRefresh() {
  const queryClient = useQueryClient()
  return async (changed?: Rental) => {
    if (changed) {
      queryClient.setQueryData(['rentals', 'detail', changed.id], changed)
    }
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['rentals'] }),
      queryClient.invalidateQueries({ queryKey: ['motorcycles'] }),
    ])
  }
}
