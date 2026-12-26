import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { api, ApiError, unwrap, type Schemas } from '../../api/client'
import { useToast } from '../../components/ui/useToast'
import { useApiForm } from '../../lib/useApiForm'
import { useUrlFilters } from '../../lib/useUrlFilters'
import type { Client } from '../clients/useClients'
import { rentalDates } from '../motorcycles/useMotorcycles'
import { useRentalRefresh } from './useRentals'

/** Choosing dates for one motorcycle, seeing the price, and booking it. The dates live in the address. */
export function useBooking(motorcycleId: number) {
  const { filters, setFilters } = useUrlFilters(['from', 'to'])
  const [client, setClient] = useState<Client | null>(null)
  const navigate = useNavigate()
  const showToast = useToast()
  const refresh = useRentalRefresh()
  const dates = rentalDates(filters.from, filters.to)

  const quote = useQuery({
    queryKey: ['motorcycles', 'quote', motorcycleId, dates],
    queryFn: () =>
      unwrap(api.GET('/motorcycles/{id}', { params: { path: { id: motorcycleId }, query: dates ?? undefined } })),
    enabled: dates !== null,
    select: (motorcycle) => motorcycle.quote,
    placeholderData: keepPreviousData,
  })
  const quoteProblems = quote.error instanceof ApiError ? quote.error.fields : {}
  const isPricing = dates !== null && (quote.isPending || quote.isPlaceholderData)

  const booking = useMutation({
    mutationFn: (body: Schemas['RentalInput']) => unwrap(api.POST('/rentals', { body })),
    onSuccess: async (rental) => {
      showToast({ tone: 'success', text: `Booked. The reference is ${rental.reference}.` })
      await navigate(`/rentals/${rental.id}`)
      await refresh(rental)
    },
    // Someone else may have just booked it, or the price has changed, so show what is true now.
    onError: () => void refresh(),
  })
  const form = useApiForm(booking, ['start_date', 'end_date', 'client_id'], () => ({
    motorcycle_id: motorcycleId,
    start_date: filters.from,
    end_date: filters.to,
    // The price on the screen. If it has changed by now, the API refuses the booking and says so.
    expected_total: quote.data?.total_amount,
    ...(client ? { client_id: client.id } : {}),
  }))

  return {
    from: filters.from,
    to: filters.to,
    setDates: (changes: { from?: string; to?: string }) => {
      booking.reset()
      setFilters(changes)
    },
    client,
    setClient,
    /**
     * The price and whether the motorcycle is free. Undefined until both dates are filled in. After a change of dates,
     * the old price stays until the new one is here.
     */
    quote: dates && !quote.isError ? quote.data : undefined,
    quoteError: dates && quote.isError && Object.keys(quoteProblems).length === 0 ? quote.error.message : undefined,
    fromProblem: form.problem('start_date') ?? (dates ? quoteProblems.from?.[0] : undefined),
    toProblem: form.problem('end_date') ?? (dates ? quoteProblems.to?.[0] : undefined),
    /** The price for the chosen dates is on its way. */
    isPricing,
    // Nobody can book before they see what it costs.
    form: { ...form, isSending: form.isSending || isPricing },
  }
}
