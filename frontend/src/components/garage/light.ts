import {
  CanvasTexture,
  Color,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  SRGBColorSpace,
  type Texture,
  type WebGLRenderer,
} from 'three'
import { LAMP, TABLE, WALL_Z } from './measures'

/** The colour of the page, so that the garage has no visible edge. */
export const NIGHT = '#0e1012'

/** A small dark room with light strips. Paint and chrome reflect it, so no photo of a real room has to be loaded. */
export function studioReflections(gl: WebGLRenderer): Texture {
  const room = new Scene()
  room.background = new Color('#07080a')
  const addStrip = (width: number, height: number, at: [number, number, number], power: number, color: string) => {
    const light = new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power), side: DoubleSide })
    const strip = new Mesh(new PlaneGeometry(width, height), light)
    strip.position.set(...at)
    strip.lookAt(0, 0.4, 0)
    room.add(strip)
  }
  addStrip(7, 0.6, [0, 4.2, 0.6], 22, '#ffe9cc')
  addStrip(6, 0.35, [0, 3, 3.6], 7, '#fff4e4')
  addStrip(0.5, 3, [-5, 1.6, 2], 7, '#ffe2bd')
  addStrip(0.5, 3, [5, 1.6, 1], 8, '#cfe0ff')
  addStrip(6, 1, [0, 0.7, 6], 0.9, '#ffffff')

  const generator = new PMREMGenerator(gl)
  const { texture } = generator.fromScene(room, 0.015)
  generator.dispose()
  return texture
}

/** The light on the wall behind a lamp, from the height of the lamp down to the floor. It is painted for 3.6 metres of wall. */
export function wallLight(): Texture {
  return paintLight((x, y) => {
    const down = ((1 - y) / 2) * LAMP.height
    return lampLight(x * 1.8, down, LAMP.z - WALL_Z, 'wall') ** 1.25 * (1 - x ** 4)
  })
}

/** The light below a lamp: on the floor, for 5 by 10 metres with the lamp in the middle, and on the turntable. */
export function floorLight(): { onFloor: Texture; onTable: Texture } {
  const onFloor = paintLight((x, y) => lampLight(x * 2.5, LAMP.height, y * 5, 'floor') * (1 - x ** 2) * (1 - y ** 2))
  // The turntable is a little higher than the floor, so it needs its own piece of the same light.
  const onTable = onFloor.clone()
  onTable.repeat.set((2 * TABLE.radius) / 5, (2 * TABLE.radius) / 10)
  onTable.offset.set(0.5 - TABLE.radius / 5, 0.5 - (TABLE.radius - LAMP.z) / 10)
  return { onFloor, onTable }
}

/** What the eye sees around a bright lamp, for 2.4 by 1 metres. It has the shape of the lamp. */
export function lampGlow(): Texture {
  return paintLight((x, y) => {
    const beside = Math.max(0, Math.abs(x) * 1.2 - LAMP.length / 2)
    return Math.max(0, 1 - Math.hypot(beside, y * 0.5) / 0.5) ** 3
  })
}

/** The dark above a lamp, where its cables and the posts disappear. It is clear at the lower edge and full at the upper one. */
export function darkAbove(): Texture {
  return drawing(4, 64, (canvas) => {
    const dark = canvas.createLinearGradient(0, 64, 0, 0)
    dark.addColorStop(0, `${NIGHT}00`)
    dark.addColorStop(1, NIGHT)
    canvas.fillStyle = dark
    canvas.fillRect(0, 0, 4, 64)
  }).texture
}

/** The glow of the lit edge of a turntable on the floor around it, for 2.8 by 2.8 metres. */
export function edgeGlow(radius: number): Texture {
  return paintLight((x, y) => {
    const outside = Math.hypot(x, y) * 1.4 - radius
    return outside < -0.05 ? 0 : Math.max(0, 1 - Math.abs(outside) / 0.4) ** 2.5
  })
}

/**
 * How much light of a lamp arrives at a spot, as it really would. Every piece of the lamp adds its part, and the part gets
 * smaller with the distance and with the angle. So nobody can see that the light is painted: it starts softly below the lamp,
 * and it is always in line with it.
 */
function lampLight(across: number, down: number, forward: number, on: 'wall' | 'floor'): number {
  let light = 0
  for (let piece = -4; piece <= 4; piece++) {
    const distance = Math.hypot(across - (piece / 8) * LAMP.length, down, forward)
    const straightDown = down / distance
    const straightOn = (on === 'wall' ? forward : down) / distance
    // The shade above the lamp sends most of its light down.
    light += (straightDown ** 2 * straightOn) / distance ** 2
  }
  return light
}

/**
 * A word on the wall, for 1.8 by 0.6 metres, so that the longest one is as wide as its lamp. A soft shade behind it keeps it easy
 * to read while the lamp lights the wall.
 */
export function wallSign(word: string): Texture {
  // A long word gets narrower letters, so that all words are equally high.
  const font = `${word.length > 8 ? 'semi-expanded' : 'expanded'} 800 140px ${getComputedStyle(document.body).fontFamily}`
  const paint = (canvas: CanvasRenderingContext2D) => {
    canvas.clearRect(0, 0, 1200, 400)
    canvas.font = font
    canvas.textAlign = 'center'
    canvas.textBaseline = 'middle'
    canvas.fillStyle = '#fff8ec'
    // The word stands far to the left of the sign, so that only its shadow falls on it.
    canvas.shadowColor = NIGHT
    canvas.shadowOffsetX = 2000
    for (const blur of [120, 100, 80, 60, 40, 20]) {
      canvas.shadowBlur = blur
      canvas.fillText(word, 600 - 2000, 206)
    }
    canvas.shadowColor = 'transparent'
    canvas.fillText(word, 600, 206)
  }
  const { texture, canvas } = drawing(1200, 400, paint)
  // The font may still be on its way, and a drawing doesn't wait for it as a page does.
  void document.fonts.load(font, word).then(() => {
    paint(canvas)
    texture.needsUpdate = true
  })
  return texture
}

/** The top of a turntable: dark steel with a scale at its edge, so that people can see it turn. */
export function turntableTop(): Texture {
  return drawing(1024, 1024, (canvas) => {
    canvas.fillStyle = '#1d2023'
    canvas.fillRect(0, 0, 1024, 1024)
    canvas.translate(512, 512)
    for (let mark = 0; mark < 72; mark++) {
      const isLong = mark % 6 === 0
      canvas.rotate(Math.PI / 36)
      canvas.fillStyle = isLong ? '#b9b2a6' : '#565c62'
      canvas.fillRect(-3, -498, 6, isLong ? 54 : 30)
    }
  }).texture
}

/**
 * Paints lamp light. `strength` gets a place from -1 to 1 in both directions, up and right, and answers with any number. The
 * brightest place becomes 1.
 */
function paintLight(strength: (x: number, y: number) => number): Texture {
  const size = 128
  const place = (step: number) => (step + 0.5) / (size / 2) - 1
  const light = Array.from({ length: size * size }, (_, index) => strength(place(index % size), -place(Math.floor(index / size))))
  const brightest = Math.max(...light)
  return drawing(size, size, (canvas) => {
    const picture = canvas.createImageData(size, size)
    light.forEach((value, index) => picture.data.set([255, 230, 195, (255 * value) / brightest], index * 4))
    canvas.putImageData(picture, 0, 0)
  }).texture
}

function drawing(width: number, height: number, paint: (canvas: CanvasRenderingContext2D) => void) {
  const element = Object.assign(document.createElement('canvas'), { width, height })
  const canvas = element.getContext('2d')!
  paint(canvas)
  const texture = new CanvasTexture(element)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  return { texture, canvas }
}
