import type { Schemas } from '../../api/client'
import type { Tone } from '../../components/ui/tone'

export type Rental = Schemas['Rental']

export const rentalStatusLabels: Record<Schemas['RentalStatus'], string> = {
  reserved: 'Reserved',
  active: 'Active',
  completed: 'Completed',
  cancelled: 'Cancelled',
}

/** "1 day" or "3 days". */
export function days(count: number): string {
  return count === 1 ? '1 day' : `${count} days`
}

/** The status in a few words. Everything that is with a client has the colour of a lamp, unless it needs attention. */
export function rentalBadge(rental: Rental, today: string): { label: string; tone: Tone } {
  if (rental.is_overdue) {
    return { label: `${days(rental.late_days)} overdue`, tone: 'danger' }
  }
  if (rental.status === 'active') {
    return rental.end_date === today ? { label: 'Due back today', tone: 'warning' } : { label: 'Active', tone: 'info' }
  }
  if (rental.status === 'reserved' && rental.end_date <= today) {
    // Its dates have passed, so it can only be cancelled.
    return { label: 'Not collected', tone: 'warning' }
  }
  return { label: rentalStatusLabels[rental.status], tone: rental.status === 'reserved' ? 'success' : 'neutral' }
}
