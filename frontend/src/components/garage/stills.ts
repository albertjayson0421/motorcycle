import type { Category } from '../../features/motorcycles/labels'
import adventure from './models/adventure.webp'
import cruiser from './models/cruiser.webp'
import naked from './models/naked.webp'
import scooter from './models/scooter.webp'
import sport from './models/sport.webp'
import touring from './models/touring.webp'

/** The 3D models with their shadows and without a background, as the camera sees them from near. `LitPlace` can show them. */
export const modelPictures: Record<Category, string> = { scooter, naked, sport, cruiser, adventure, touring }
