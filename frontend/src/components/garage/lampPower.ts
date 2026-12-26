import type { Category } from '../../features/motorcycles/labels'

/** How many motorcycles of each category are free. The lamp goes off at 0, and stays on while a number is missing. */
export type Free = Partial<Record<Category, number>>

/** How bright the lamp of a category is, from 0 to 1. The one that people look at is bright, and the others go down. */
export function lampPower(category: Category, free: Free = {}, lookedAt?: Category): number {
  if (free[category] === 0) {
    return 0
  }
  return lookedAt && lookedAt !== category ? 0.2 : 1
}
