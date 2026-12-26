/** The garage in metres. The floor is at 0, the motorcycles stand at z = 0, and the camera is in front of them. */

/** From one motorcycle to the next. */
export const SPACING = 2.05
/** Where each of the six places is, from the first one on the left. The middle of the row is at 0. */
export const placeX = (index: number) => (index - 2.5) * SPACING
/** Where the wall is. A motorcycle that turns must not touch it. */
export const WALL_Z = -1.4
/**
 * The lamp of each place. It hangs between the motorcycle and the wall, so it lights both. Below it is room for the name on the
 * wall. When the camera is close, there is no name, and the lamp comes down to `low`.
 */
export const LAMP = { length: 1.4, height: 2.45, low: 1.6, z: -0.6 }
/** The turntable below each motorcycle. */
export const TABLE = { radius: 0.92, height: 0.045 }

/**
 * What the camera sees. `width` and `height` are metres, and `floor` is how much of them is below the middle of the turntable.
 *
 * Where the camera stands is in the other three: it looks at a point `up` metres above the turntable, and down by `tilt` degrees.
 * `lens` is the angle under which it sees one metre there, so a small one is a camera that stands far away.
 */
export type View = { width: number; height: number; floor: number; up: number; tilt: number; lens: number }

/**
 * The whole row: six places, and a little at both ends. The camera is so far away that it sees every place straight from the
 * front. From nearer, the outer names and lamps would stand beside their motorcycles.
 */
export const ROW: View = { width: 6 * SPACING + 0.4, height: 4, floor: 1.05, up: 0.95, tilt: 6, lens: 0.125 }
/** One place, as on a card. The camera looks down as much as in most of the photos, so their wheels stand on the turntable. */
export const NEAR: View = { width: 2.7, height: 2.3, floor: 0.5, up: 0.65, tilt: 18, lens: 7 }
/** The same place without a card around it. There is more floor in front of it, and more dark above the lamp. */
export const SCENE: View = { ...NEAR, height: 2.9, floor: 0.8 }

/** What a still picture shows: its size in metres, and how much of it is below the middle of the turntable. */
export type Box = { width: number; height: number; below: number }

/** The whole row, up to where it is dark. */
export const ROW_PICTURE: Box = { width: ROW.width, height: 4.2, below: ROW.floor }
/** An empty place from near. */
export const EMPTY_PLACE: Box = { width: 6.4, height: 3.2, below: 0.8 }
/** A motorcycle without a background, as a photo or as a picture of a 3D model. */
export const MOTORCYCLE: Box = { width: 2.6, height: 1.95, below: 0.4 }

/** The whole row needs a window that is at least this wide. This is `sm:`, where the pages change their layout too. */
export const ROW_FITS = '(min-width: 40rem)'

/**
 * Transparent things are drawn in this order, from the floor up. Light makes brighter what is already there, so it comes after
 * the floor and before the motorcycles. Their own glass has no number, and comes at 0.
 */
export const DRAW = { mirrored: -4, floor: -3, light: -2, shadow: -1, photo: 1, darkness: 2 }

/**
 * For something flat that lies on something else. Both have the same place, and this one wins. If it were a little in front,
 * the camera would see light twice where two things meet: a bright line along the floor and around each turntable.
 */
export const LIES_ON = { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -8 }
