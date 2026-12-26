import type { UseQueryResult } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { ApiError } from '../../api/client'
import type { Look } from '../../components/ui/EmptyState'
import { ErrorState } from '../../components/ui/ErrorState'
import { Loading } from '../../components/ui/Loading'
import { NotFoundPage } from '../NotFoundPage'

type LoadedProps<Data> = {
  query: UseQueryResult<Data>
  /** Shown instead of the usual lamp while the content is on its way. */
  waiting?: ReactNode
  /** How it says that something went wrong, see EmptyState.tsx. */
  look?: Look
  children: (data: Data) => ReactNode
}

/** Shows content once it is there. Waiting, failing and "not found" look the same on every page. */
export function Loaded<Data>({ query, waiting = <Loading />, look, children }: LoadedProps<Data>) {
  if (query.data !== undefined) {
    return children(query.data)
  }
  if (query.isPending) {
    return waiting
  }
  if (query.error instanceof ApiError && query.error.status === 404) {
    return <NotFoundPage />
  }
  return <ErrorState look={look} message={query.error?.message ?? ''} onRetry={() => void query.refetch()} />
}
