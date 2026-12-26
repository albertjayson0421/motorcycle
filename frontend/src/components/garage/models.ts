import type { Category } from '../../features/motorcycles/labels'
import adventureShadow from './models/adventure-shadow.webp'
import adventure from './models/adventure.glb?url'
import cruiserShadow from './models/cruiser-shadow.webp'
import cruiser from './models/cruiser.glb?url'
import nakedShadow from './models/naked-shadow.webp'
import naked from './models/naked.glb?url'
import scooterShadow from './models/scooter-shadow.webp'
import scooter from './models/scooter.glb?url'
import sportShadow from './models/sport-shadow.webp'
import sport from './models/sport.glb?url'
import touringShadow from './models/touring-shadow.webp'
import touring from './models/touring.glb?url'

/**
 * One 3D model for each category. They all stand on the ground in the middle, 1 unit is 1 metre, and the front points
 * towards +X. Their wheels don't turn. Their makers are named in features/motorcycles/credits.ts.
 */
export const modelUrls: Record<Category, string> = { scooter, naked, sport, cruiser, adventure, touring }

/**
 * How big each model is in the garage. In their full length of up to 2.3 metres, two neighbours that stand sideways would touch.
 * The scooter is short enough.
 */
export const modelScales: Record<Category, number> = { scooter: 1, naked: 0.9, sport: 0.9, cruiser: 0.9, adventure: 0.9, touring: 0.9 }

/** The soft shadow of each model in that size, seen from above. Each picture covers the turntable. */
export const shadowUrls: Record<Category, string> = {
  scooter: scooterShadow,
  naked: nakedShadow,
  sport: sportShadow,
  cruiser: cruiserShadow,
  adventure: adventureShadow,
  touring: touringShadow,
}
