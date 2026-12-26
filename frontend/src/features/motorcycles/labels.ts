import type { Schemas } from '../../api/client'
import type { Tone } from '../../components/ui/tone'

export type Motorcycle = Schemas['Motorcycle']
export type Category = Schemas['MotorcycleCategory']

/** The order everywhere in the app, about from small to big. */
export const categories: Category[] = ['scooter', 'naked', 'sport', 'cruiser', 'adventure', 'touring']

export const categoryLabels: Record<Category, string> = {
  scooter: 'Scooter',
  naked: 'Naked',
  sport: 'Sport',
  cruiser: 'Cruiser',
  adventure: 'Adventure',
  touring: 'Touring',
}

export const statusLabels: Record<Schemas['MotorcycleStatus'], string> = {
  in_service: 'In service',
  maintenance: 'In maintenance',
  retired: 'Retired',
}

export const statusTones: Record<Schemas['MotorcycleStatus'], Tone> = {
  in_service: 'success',
  maintenance: 'warning',
  retired: 'neutral',
}

export function motorcycleName({ brand, model }: { brand: string; model: string }): string {
  return `${brand} ${model}`
}

/** The app's own photos have no background, so they can stand in the garage. An admin's link can be any picture. */
export function isCutOut(url: string | null): url is string {
  return url?.startsWith('/images/motorcycles/') ?? false
}

/** What staff need to know about a motorcycle at a glance. Null when it is simply ready to rent. */
export function motorcycleBadge({ status, is_out }: Motorcycle): { label: string; tone: Tone } | null {
  if (is_out) {
    return { label: 'Out now', tone: 'info' }
  }
  return status === 'in_service' ? null : { label: statusLabels[status], tone: statusTones[status] }
}
