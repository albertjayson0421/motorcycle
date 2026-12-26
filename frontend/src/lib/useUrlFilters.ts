import { useSearchParams } from 'react-router'

/** Keeps filters in the address, so that a page can be reloaded, shared and returned to. */
export function useUrlFilters<Name extends string>(names: readonly Name[]) {
  const [params, setParams] = useSearchParams()
  const filters = Object.fromEntries(names.map((name) => [name, params.get(name) ?? ''])) as Record<Name, string>

  function setFilters(changes: Partial<Record<Name | 'page', string>>) {
    setParams(
      (current) => {
        const next = new URLSearchParams(current)
        // A changed filter gives another list, so start at its first page.
        next.delete('page')
        for (const [name, value] of Object.entries(changes)) {
          if (value) {
            next.set(name, value)
          } else {
            next.delete(name)
          }
        }
        return next
      },
      { replace: true, preventScrollReset: true },
    )
  }

  return {
    filters,
    setFilters,
    clearFilters: () => setParams({}, { replace: true, preventScrollReset: true }),
    hasFilters: names.some((name) => filters[name] !== ''),
    page: Math.max(1, Number(params.get('page')) || 1),
    setPage: (page: number) => setFilters({ page: String(page) } as Partial<Record<Name | 'page', string>>),
  }
}
