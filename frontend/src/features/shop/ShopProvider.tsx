import { useQuery } from '@tanstack/react-query'
import { useEffect, useRef, type ReactNode } from 'react'
import { api, unwrap } from '../../api/client'
import { ErrorState } from '../../components/ui/ErrorState'
import { Loading } from '../../components/ui/Loading'
import { formatDateTime, formatMoney } from '../../lib/format'
import { useRentalRefresh } from '../rentals/useRentals'
import { ShopContext } from './shop'

/** Loads the shop's settings before any page needs them. */
export function ShopProvider({ children }: { children: ReactNode }) {
  const settings = useQuery({
    queryKey: ['shop'],
    queryFn: () => unwrap(api.GET('/meta')),
    // "Today" changes at midnight, so ask again every five minutes.
    staleTime: 5 * 60 * 1000,
    refetchInterval: 5 * 60 * 1000,
  })
  useReloadOnNewDay(settings.data?.today)

  if (settings.isPending) {
    return <Loading />
  }
  if (!settings.data) {
    return <ErrorState look="page" message={settings.error?.message ?? ''} onRetry={() => void settings.refetch()} />
  }

  const { currency, timezone } = settings.data
  return (
    <ShopContext
      value={{
        ...settings.data,
        money: (amount) => formatMoney(amount, currency),
        dateTime: (time) => formatDateTime(time, timezone),
      }}
    >
      {children}
    </ShopContext>
  )
}

/** What can leave and what is late depends on the day. So on a new day, everything about rentals is loaded again. */
function useReloadOnNewDay(today: string | undefined) {
  const refresh = useRentalRefresh()
  const lastDay = useRef(today)

  useEffect(() => {
    if (lastDay.current !== undefined && lastDay.current !== today) {
      void refresh()
    }
    lastDay.current = today
  }, [today, refresh])
}
