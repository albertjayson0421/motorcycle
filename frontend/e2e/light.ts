import type { Locator } from '@playwright/test'

export type Lamp = 'on' | 'low' | 'off'

type Place = {
  /** The light of its lamp, from 0 to 1. A low lamp is as bright as any other one, but it lights less of the garage. */
  lamp: number
  /** The light on the wall below the lamp, from 0 to 1. */
  wall: number
  /** The contrast between its name and the wall right beside the letters, as WCAG calculates it. */
  name: number
  /** Where the lamp is in the picture, in pixels. */
  left: number
  right: number
  y: number
}

/** Whether each lamp is on, low or off. Look at all places in the same picture size, because a low one is compared with the brightest. */
export function lampsOf(places: Place[]): Lamp[] {
  const brightest = Math.max(...places.map(({ wall }) => wall))
  return places.map(({ lamp, wall }) => (lamp < 0.1 ? 'off' : wall < brightest / 2 ? 'low' : 'on'))
}

/**
 * Looks at a picture of the garage as people see it, in 3D or not. For each place, it says how bright its lamp is and how easy
 * its name is to read. The picture shows the whole row, or one place from near.
 */
export async function lookAt(garage: Locator, places: number): Promise<Place[]> {
  const screenshot = (await garage.screenshot()).toString('base64')

  // The browser can read pictures, so the tests need no package for it.
  return garage.page().evaluate(
    async ({ screenshot, places }) => {
      const file = new Blob([Uint8Array.from(atob(screenshot), (letter) => letter.charCodeAt(0))])
      const picture = await createImageBitmap(file)
      const { width, height } = picture
      const paper = Object.assign(document.createElement('canvas'), { width, height }).getContext('2d')!
      paper.drawImage(picture, 0, 0)
      const { data } = paper.getImageData(0, 0, width, height)

      const linear = (part = 0) => (part <= 10 ? part / 255 / 12.92 : ((part / 255 + 0.055) / 1.055) ** 2.4)
      const light = Float32Array.from(
        { length: width * height },
        (_, at) => 0.2126 * linear(data[4 * at]) + 0.7152 * linear(data[4 * at + 1]) + 0.0722 * linear(data[4 * at + 2]),
      )
      const lightAt = (x: number, y: number) => light[Math.round(y) * width + Math.round(x)] ?? 0

      /** From the middle of one place to the next. A single place is in the middle of the picture. */
      const size = places === 1 ? Math.min(width / 2, height) : width * 0.161
      const middleOf = (place: number) => width / 2 + size * (place - (places - 1) / 2)

      // Only a lamp is bright from side to side, so its darkest spot is brighter than that of any other line.
      const lineAt = (place: number, y: number) => {
        let darkest = 1
        for (let x = middleOf(place) - size * 0.18; x < middleOf(place) + size * 0.18; x += 2) {
          darkest = Math.min(darkest, lightAt(x, y))
        }
        return darkest
      }
      const all = Array.from({ length: places }, (_, place) => place)
      const heights = Array.from({ length: Math.floor(height * 0.8) }, (_, y) => y)
      const brightest = (y: number) => Math.max(...all.map((place) => lineAt(place, y)))
      const lampY = heights.reduce((best, y) => (brightest(y) > brightest(best) ? y : best))

      return all.map((place) => {
        const lamp = Math.max(...[-2, -1, 0, 1, 2].map((step) => lineAt(place, lampY + step)))
        /** How far the lamp goes from its middle, to the left (-1) or to the right (1). */
        const endOf = (direction: number) => {
          let x = middleOf(place)
          while (x > 0 && x < width && lightAt(x, lampY) > lamp / 2) {
            x += direction
          }
          return x
        }

        const aroundName: [x: number, y: number][] = []
        for (let y = lampY + size * 0.15; y < lampY + size * 0.31; y++) {
          for (let x = middleOf(place) - size * 0.43; x < middleOf(place) + size * 0.43; x++) {
            aroundName.push([x, y])
          }
        }
        /** The light of the spot that is brighter than this part of them, so 0.5 means the one in the middle. */
        const lightOf = (spots: typeof aroundName, part: number) =>
          spots.map(([x, y]) => lightAt(x, y)).sort((a, b) => a - b)[Math.floor(spots.length * part)]
        const letters = lightOf(aroundName, 0.97) ?? 0
        const isNearLetter = ([x, y]: [x: number, y: number], reach: number) => {
          for (let right = -reach; right <= reach; right++) {
            for (let down = -reach; down <= reach; down++) {
              if (lightAt(x + right, y + down) > letters * 0.8) {
                return true
              }
            }
          }
          return false
        }
        // Right at a letter, its soft edge would count as wall.
        const wall = lightOf(aroundName.filter((spot) => isNearLetter(spot, 4) && !isNearLetter(spot, 1)), 0.5) ?? letters
        return { lamp, wall, name: (letters + 0.05) / (wall + 0.05), left: endOf(-1), right: endOf(1), y: lampY }
      })
    },
    { screenshot, places },
  )
}
