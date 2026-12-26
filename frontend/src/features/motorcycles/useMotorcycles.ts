import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, ApiError, unwrap } from '../../api/client'
import type { paths } from '../../api/schema'
import { forEditing } from '../../lib/editing'
import { useDebounced } from '../../lib/useDebounced'
import { useUrlFilters } from '../../lib/useUrlFilters'
import type { Motorcycle } from './labels'

type Query = NonNullable<paths['/motorcycles']['get']['parameters']['query']>

/** The motorcycle list with its filters, which live in the address. */
export function useMotorcycleList({ perPage = 24 } = {}) {
  const { filters, page, ...url } = useUrlFilters(['from', 'to', 'q', 'category', 'max_rate', 'status', 'sort'])
  const typed = useDebounced(`${filters.q}\n${filters.max_rate}`)
  const [q, maxRate] = typed.split('\n')
  const dates = rentalDates(filters.from, filters.to)

  const query = {
    ...dates,
    q: q || undefined,
    max_rate: maxRate || undefined,
    category: (filters.category || undefined) as Query['category'],
    status: (filters.status || undefined) as Query['status'],
    sort: (filters.sort || undefined) as Query['sort'],
    page,
    'per-page': perPage,
  }
  const list = useQuery({
    queryKey: ['motorcycles', query],
    queryFn: () => unwrap(api.GET('/motorcycles', { params: { query } })),
    // Keep showing the old list while the new one is on its way.
    placeholderData: keepPreviousData,
  })

  return {
    filters,
    ...url,
    page,
    list,
    /** The list is for the chosen dates. While the new list is on its way, the old one isn't. For wrong dates there is none. */
    hasDates: dates !== null && !list.isPlaceholderData && !list.isError,
    /** The link to one motorcycle keeps the chosen dates. */
    detailUrl: (id: number) => `/motorcycles/${id}${dates ? `?${new URLSearchParams(dates).toString()}` : ''}`,
    problem: (name: string) => (list.error instanceof ApiError ? list.error.fields[name]?.[0] : undefined),
  }
}

/** One motorcycle with the dates it is taken. */
export function useMotorcycle(id: number | undefined) {
  return useQuery({
    queryKey: ['motorcycles', 'detail', id],
    queryFn: () => unwrap(api.GET('/motorcycles/{id}', { params: { path: { id: id ?? 0 } } })),
    enabled: id !== undefined,
  })
}

/**
 * What a list has already loaded about a motorcycle, so that its page can start at once, while `useMotorcycle` loads the
 * rest. Undefined for people who come from somewhere else.
 */
export function useKnownMotorcycle(id: number): Motorcycle | undefined {
  return useQueryClient()
    .getQueriesData<{ items?: Motorcycle[] }>({ queryKey: ['motorcycles'] })
    .flatMap(([, data]) => data?.items ?? [])
    .find((motorcycle) => motorcycle.id === id)
}

/** One motorcycle for the edit form. */
export function useMotorcycleToEdit(id: number) {
  return useQuery({
    queryKey: ['motorcycles', 'edit', id],
    queryFn: () => unwrap(api.GET('/motorcycles/{id}', { params: { path: { id } } })),
    ...forEditing,
  })
}

/** Both dates, once both are filled in. While someone types a year, the browser reports dates such as 0002-12-24. */
export function rentalDates(from: string, to: string): { from: string; to: string } | null {
  const isComplete = (date: string) => /^2\d{3}-\d{2}-\d{2}$/.test(date)
  return isComplete(from) && isComplete(to) ? { from, to } : null
}
