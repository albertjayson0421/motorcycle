import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { api, unwrap, type Schemas } from '../../api/client'
import { useToast } from '../../components/ui/useToast'
import { number, text, useApiForm } from '../../lib/useApiForm'
import { useMotorcycle } from '../motorcycles/useMotorcycles'
import type { Rental } from './status'
import { useRentalRefresh } from './useRentals'

export const fuelLevels = [
  { value: 0, label: 'Empty' },
  { value: 25, label: '¼' },
  { value: 50, label: '½' },
  { value: 75, label: '¾' },
  { value: 100, label: 'Full' },
] as const

/** The form for a check-out (the motorcycle leaves) or a check-in (it comes back). */
export function useHandover(rental: Rental, action: 'check_out' | 'check_in') {
  const [odometer, setOdometer] = useState('')
  const [fuel, setFuel] = useState<number | null>(null)
  const navigate = useNavigate()
  const showToast = useToast()
  const refresh = useRentalRefresh()
  const motorcycle = useMotorcycle(rental.motorcycle.id)
  const lastReading = motorcycle.data?.odometer_km
  // People may type a number the way the page shows it, such as "12,180". Anything else, such as "12180.5", goes to the
  // API as it is, and the API says what is wrong with it.
  const reading = number(odometer.replace(/[,\s]/g, ''))

  const mutation = useMutation({
    mutationFn: (body: Schemas['HandoverInput']) => {
      const request = { params: { path: { id: rental.id } }, body }
      return unwrap(
        action === 'check_out' ? api.POST('/rentals/{id}/check-out', request) : api.POST('/rentals/{id}/check-in', request),
      )
    },
    onSuccess: async (changed) => {
      if (action === 'check_out') {
        showToast({ tone: 'success', text: `${rental.reference} is checked out.` })
        await navigate('/desk')
      } else {
        // The rental page shows the final price, which the client still has to pay.
        showToast({ tone: 'success', text: `${rental.reference} is checked in.` })
        await navigate(`/rentals/${rental.id}`)
      }
      await refresh(changed)
    },
    onError: () => void refresh(),
  })
  const form = useApiForm(mutation, ['odometer_km', 'fuel_percent', 'notes'], (values) => ({
    odometer_km: reading,
    fuel_percent: fuel ?? Number.NaN,
    notes: text(values, 'notes'),
  }))

  return {
    form,
    odometer,
    setOdometer,
    fuel,
    setFuel,
    lastReading,
    /** The odometer field holds a whole number. */
    hasReading: Number.isInteger(reading),
    /** Kilometres since the last reading. A typing mistake is easy to spot here. */
    distance: lastReading !== undefined && Number.isInteger(reading) ? reading - lastReading : undefined,
    /** At check-out: another client still has this motorcycle. */
    isStillOut: action === 'check_out' && motorcycle.data?.is_out === true,
    /** At check-out: an admin has put this motorcycle in maintenance. */
    isInMaintenance: action === 'check_out' && motorcycle.data?.status === 'maintenance',
  }
}
