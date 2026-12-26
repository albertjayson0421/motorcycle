import type { Schemas } from '../../api/client'

const DAY = 24 * 60 * 60 * 1000

/** The next days, starting with today, and if the motorcycle is taken on each. It is free again on the day it comes back. */
export function nextDays(ranges: Schemas['MotorcycleDetail']['booked_ranges'], today: string, count = 31) {
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(Date.parse(today) + index * DAY).toISOString().slice(0, 10)
    return { date, isTaken: ranges.some(({ from, to }) => from <= date && date < to) }
  })
}
