import { keepPreviousData, useQueries } from '@tanstack/react-query'
import { api, unwrap } from '../../api/client'
import { categories, type Category } from './labels'

export type CategoryNumbers = {
  /** How many motorcycles are free on the dates. Without dates, how many there are for rent. */
  count: number
  /** The lowest daily rate among them. */
  from?: string
}

/** The numbers of each category, for the dates from `rentalDates`. A category is missing while its numbers load. */
export function useCategories(dates: { from: string; to: string } | null): Partial<Record<Category, CategoryNumbers>> {
  return useQueries({
    queries: categories.map((category) => {
      // One motorcycle is enough, because the answer also says how many there are.
      const query = { ...dates, category, status: 'in_service', sort: 'daily_rate', 'per-page': 1 } as const
      return {
        queryKey: ['motorcycles', 'category', query],
        queryFn: () => unwrap(api.GET('/motorcycles', { params: { query } })),
        placeholderData: keepPreviousData,
      }
    }),
    combine: (answers) =>
      Object.fromEntries(
        answers.flatMap(({ data }, index) =>
          data ? [[categories[index], { count: data._meta.totalCount, from: data.items[0]?.daily_rate }]] : [],
        ),
      ),
  })
}
