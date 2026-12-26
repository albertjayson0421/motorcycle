import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { MathUtils, WebGLRenderer, type Group, type PerspectiveCamera, type Texture, type WebGLRendererParameters } from 'three'
import { categories, type Category } from '../../features/motorcycles/labels'
import { aim } from './camera'
import { lampPower, type Free } from './lampPower'
import { darkAbove, edgeGlow, floorLight, lampGlow, NIGHT, studioReflections, turntableTop, wallLight } from './light'
import { DRAW, LAMP, LIES_ON, placeX, ROW, SCENE, SPACING, TABLE, WALL_Z, type View } from './measures'
import { Place } from './Place'

/** Posts are a little brighter than the wall, so that people see them in the dark too. */
const POST = '#17191c'

export type GarageProps = {
  free?: Free
  /** The lamp of this category stays bright, and the others go down. */
  selected?: Category
  /** The selected motorcycle goes on turning. */
  turning?: boolean
  /** The camera drives to the selected motorcycle, its lamp comes down to it, and all others disappear in the dark. */
  close?: boolean
  /**
   * The real motorcycle for the selected place: one of the app's own photos without a background. The lamp goes off for a
   * moment, and then the photo stands there instead of the 3D model.
   */
  photo?: string
  onSelect?: (category: Category) => void
}

type LiveProps = {
  /** The still picture is gone, and people see the 3D garage. Until then nothing here takes time, and nothing turns. */
  isLive: boolean
  /** Everything that the still picture shows is here now. */
  onComplete: () => void
}

/**
 * One motorcycle of each category, each under its own lamp.
 *
 * All light here is painted: reflections on the motorcycles, and soft pictures of light and shadow around them. Real
 * lamps with real shadows made the page stand still for ten seconds while the graphics card prepared them.
 */
export default function Garage(props: GarageProps & LiveProps) {
  return (
    // "demand" draws only when something changes, so a page where nothing moves costs no battery.
    // On a phone, a finger that moves up or down still scrolls the page.
    <Canvas gl={createRenderer} frameloop="demand" dpr={[1, 2]} style={{ touchAction: 'pan-y' }}>
      <color attach="background" args={[NIGHT]} />
      <Hall {...props} />
    </Canvas>
  )
}

/** Without the check of every shader. It is slow, and on Windows it prints warnings about rounding. */
function createRenderer(settings: WebGLRendererParameters) {
  const renderer = new WebGLRenderer(settings)
  renderer.debug.checkShaderErrors = false
  return renderer
}

function Hall({ free, selected, turning, close = false, photo, onSelect, isLive, onComplete }: GarageProps & LiveProps) {
  const gl = useThree((state) => state.gl)
  const invalidate = useThree((state) => state.invalidate)
  // These live as long as the canvas, which frees them.
  const light = useMemo(
    () => ({
      reflections: studioReflections(gl),
      onWall: wallLight(),
      ...floorLight(),
      glow: lampGlow(),
      edge: edgeGlow(TABLE.radius),
      tableTop: turntableTop(),
      dark: darkAbove(),
    }),
    [gl],
  )
  // A page about one motorcycle may still wait for the API to say which type it is.
  const isKnown = !close || selected !== undefined
  const target = close ? selected : undefined
  const targetX = target ? placeX(categories.indexOf(target)) : 0
  const lampHeight = useRef(LAMP.height)
  const inTurn = useMemo(() => oneAfterTheOther(200), [])

  const [here, setHere] = useState<Category[]>([])
  const isComplete = target ? here.includes(target) : here.length === categories.length
  useEffect(() => {
    if (isComplete) {
      onComplete()
    }
  }, [isComplete, onComplete])

  const isVisible = useRef(true)
  useEffect(() => {
    const watcher = new IntersectionObserver(([garage]) => {
      isVisible.current = garage?.isIntersecting ?? true
      invalidate()
    })
    watcher.observe(gl.domElement)
    return () => watcher.disconnect()
  }, [gl, invalidate])

  return (
    <>
      <CameraMan view={target ? SCENE : ROW} x={targetX} isLive={isLive} />
      <mesh position={[0, 10, WALL_Z]}>
        <planeGeometry args={[60, 20]} />
        <meshBasicMaterial color={NIGHT} toneMapped={false} />
      </mesh>
      {/* The floor lets a little through, and below it stands a mirror image. That is cheaper than a real reflection. */}
      <mesh rotation-x={-Math.PI / 2} position-z={WALL_Z + 20} renderOrder={DRAW.floor}>
        <planeGeometry args={[60, 40]} />
        <meshBasicMaterial color={NIGHT} transparent opacity={0.86} toneMapped={false} />
      </mesh>
      {/* Posts and a base divide the wall into places. From near, only one place is there. */}
      {(target ? [-0.5, 0.5] : [-3, -2, -1, 0, 1, 2, 3]).map((post) => (
        <mesh key={post} position={[targetX + post * SPACING, 5, WALL_Z]}>
          <planeGeometry args={[0.1, 10]} />
          <meshBasicMaterial color={POST} toneMapped={false} {...LIES_ON} />
        </mesh>
      ))}
      <mesh position={[targetX, 0.03, WALL_Z]}>
        <planeGeometry args={[(target ? 1 : categories.length) * SPACING + 0.1, 0.06]} />
        <meshBasicMaterial color={POST} toneMapped={false} {...LIES_ON} />
      </mesh>
      <LampHeight heightRef={lampHeight} goal={target ? LAMP.low : LAMP.height} isLive={isLive} dark={light.dark} />
      {categories.map((category, index) => (
        <Place
          key={category}
          category={category}
          x={placeX(index)}
          brightness={target && category !== target ? 0 : lampPower(category, free, selected)}
          // Only motorcycles that people can see are loaded.
          isNear={isKnown && (!target || category === target)}
          isClose={target !== undefined}
          isTarget={category === target}
          isTurning={turning === true && category === selected}
          photo={category === target ? photo : undefined}
          isLive={isLive}
          isVisible={isVisible}
          inTurn={inTurn}
          lampHeight={lampHeight}
          light={light}
          onHere={() => setHere((others) => (others.includes(category) ? others : [...others, category]))}
          onSelect={onSelect}
        />
      ))}
    </>
  )
}

/** Lets everything start at once, but never two things within `pause` milliseconds. */
function oneAfterTheOther(pause: number) {
  let next = 0
  return (start: () => void) => {
    const now = performance.now()
    const at = Math.max(now, next)
    next = at + pause
    setTimeout(start, at - now)
  }
}

type LampHeightProps = { heightRef: RefObject<number>; goal: number; isLive: boolean; dark: Texture }

/** Lets all lamps down or up together. Above them is the dark, where their cables and the posts end softly. */
function LampHeight({ heightRef, goal, isLive, dark }: LampHeightProps) {
  const above = useRef<Group>(null)

  useFrame((state, delta) => {
    heightRef.current = isLive ? MathUtils.damp(heightRef.current, goal, 4, Math.min(delta, 0.05)) : goal
    if (Math.abs(heightRef.current - goal) > 0.001) {
      state.invalidate()
    }
    above.current!.position.y = heightRef.current
  })

  return (
    <group ref={above} position-z={LAMP.z + 0.15}>
      <mesh position-y={0.4} renderOrder={DRAW.darkness}>
        <planeGeometry args={[60, 0.5]} />
        <meshBasicMaterial map={dark} transparent depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh position-y={0.65 + 5} renderOrder={DRAW.darkness}>
        <planeGeometry args={[60, 10]} />
        <meshBasicMaterial color={NIGHT} transparent depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  )
}

/** Drives the camera close to one motorcycle, or back to where the whole row is in the picture. */
function CameraMan({ view, x, isLive }: { view: View; x: number; isLive: boolean }) {
  const last = useRef({ ...view, x })

  useFrame((state, delta) => {
    const goal = { ...view, x }
    if (!isLive) {
      last.current = goal
    }
    const now = last.current
    const step = Math.min(delta, 0.05)
    let rest = 0
    for (const key of ['x', 'width', 'height', 'floor', 'up', 'tilt', 'lens'] as const) {
      now[key] = MathUtils.damp(now[key], goal[key], 4, step)
      rest += Math.abs(now[key] - goal[key])
    }
    aim(state.camera as PerspectiveCamera, now, now.x, state.size.width / state.size.height)
    if (rest > 0.004) {
      state.invalidate()
    }
  })
  return null
}
