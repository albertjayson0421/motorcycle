import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { Component, Suspense, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react'
import { AdditiveBlending, Color, DoubleSide, MathUtils, type Group, type MeshBasicMaterial, type Texture } from 'three'
import { categoryLabels, type Category } from '../../features/motorcycles/labels'
import { wallSign } from './light'
import { DRAW, LAMP, LIES_ON, TABLE, WALL_Z } from './measures'
import { Motorcycle3D } from './Motorcycle3D'
import { PhotoStand } from './PhotoStand'
import { useTurntable } from './useTurntable'

const LAMP_ON = new Color('#ffe6c0').multiplyScalar(4)
const LAMP_OFF = new Color('#2b2e31')
const STEEL = '#23272b'
/** Light and names lie on the wall and on its posts. */
const ON_POSTS = { ...LIES_ON, polygonOffsetUnits: 2 * LIES_ON.polygonOffsetUnits }
/**
 * The corners of a circle. The turntable turns and the light on it doesn't. With so many corners, both have the same edge all the
 * time. With fewer, bright and dark dots would run along it.
 */
const ROUND = 360
/** Below this, nobody sees when something else stands in the place. */
const DARK = 0.03
/** How much of a motorcycle people still see when its lamp is off. */
const AT_NIGHT = 0.18

type PlaceProps = {
  category: Category
  x: number
  /** What its lamp should reach, from 0 to 1. */
  brightness: number
  isNear: boolean
  /** The camera is close to one place. */
  isClose: boolean
  /** It is this one. */
  isTarget: boolean
  isTurning: boolean
  photo?: string
  /** Until the garage is live, nobody sees this place. So its lamp is at once as bright as it should be. */
  isLive: boolean
  isVisible: RefObject<boolean>
  /** Lets the motorcycles make their first round one after the other, so that a wave runs through the garage. */
  inTurn: (start: () => void) => void
  /** How high all lamps hang now. */
  lampHeight: RefObject<number>
  light: Record<'reflections' | 'onWall' | 'onFloor' | 'onTable' | 'glow' | 'edge' | 'tableTop', Texture>
  /** The motorcycle stands here, in its light. */
  onHere: () => void
  onSelect?: (category: Category) => void
}

/** One place in the garage: a lamp, its light on the wall and on the floor, and a turntable with a motorcycle. */
export function Place({
  category,
  x,
  brightness,
  isNear,
  isClose,
  isTarget,
  isTurning,
  photo,
  isLive,
  isVisible,
  inTurn,
  lampHeight,
  light,
  onHere,
  onSelect,
}: PlaceProps) {
  const power = useRef(0)
  const atNight = useRef(0)
  /** What people see of the motorcycle: the light of the lamp, or a little when the lamp is off for good. */
  const onMotorcycle = useRef(0)
  const edgePower = useRef(0)
  const everything = useRef<Group>(null)
  const hanging = useRef<Group>(null)
  const wallGroup = useRef<Group>(null)
  const mirroredWallGroup = useRef<Group>(null)
  const lamp = useRef<MeshBasicMaterial>(null)
  const glow = useRef<MeshBasicMaterial>(null)
  const wall = useRef<MeshBasicMaterial>(null)
  const mirroredWall = useRef<MeshBasicMaterial>(null)
  const floor = useRef<MeshBasicMaterial>(null)
  const table = useRef<MeshBasicMaterial>(null)
  const tableTop = useRef<MeshBasicMaterial>(null)
  const edge = useRef<MeshBasicMaterial>(null)
  const edgeGlow = useRef<MeshBasicMaterial>(null)
  const sign = useRef<MeshBasicMaterial>(null)
  const word = useMemo(() => wallSign(categoryLabels[category].toUpperCase()), [category])
  const [isPointedAt, setPointedAt] = useState(false)
  // What stands here now: a photo, or the 3D model. As on a stage, everything changes in the dark: something else comes, or
  // what has arrived gets visible.
  const [shown, setShown] = useState(photo)
  const [arrived, setArrived] = useState<string | null>(null)
  const [ready, setReady] = useState<string | null>(null)
  const [missing, setMissing] = useState<string | null>(null)
  const wanted = photo === missing ? undefined : photo
  // Before the garage is live, nobody sees the change.
  if (!isLive && shown !== wanted) {
    setShown(wanted)
  }
  const name = shown ?? category
  const isThere = ready === name
  const isReady = isThere && shown === wanted
  // A motorcycle that was near once stays, so it doesn't disappear while the camera drives away from it.
  const [wasNear, setWasNear] = useState(isNear)
  if (isNear && !wasNear) {
    setWasNear(true)
  }

  // A lamp that is off means that people can't use this, so nothing turns there.
  const canTurn = !shown && brightness > 0
  // In the row, pointing at a motorcycle is enough. The one that the camera is close to has a button.
  const isOn = canTurn && (isTurning || (isPointedAt && !isTarget))
  const [mayTurn, setMayTurn] = useState(false)
  const isWaiting = isReady && isLive && !mayTurn
  useEffect(() => {
    if (isWaiting) {
      inTurn(() => setMayTurn(true))
    }
  }, [isWaiting, inTurn])
  const turntable = useTurntable({ isReady: isReady && !shown && mayTurn, isOn, stays: isTarget || isTurning, isVisible })

  // The garage only draws when something changes, and this place just did.
  const invalidate = useThree((state) => state.invalidate)
  useEffect(() => invalidate())

  /** How bright the lamp should be now. */
  const goalOfLamp = () => {
    if (isReady || !wasNear) {
      return Math.max(brightness, isOn ? 0.75 : 0)
    }
    if (shown !== wanted || arrived === name) {
      return 0
    }
    // The motorcycle is still on its way. A lamp that is off would say that none is free, so it glows, up and down in a wave
    // that runs through the garage.
    return brightness * (0.3 + (isLive && isVisible.current ? 0.3 * Math.sin(performance.now() / 285 - x / 2) : 0))
  }

  useFrame((state, delta) => {
    const step = Math.min(delta, 0.05)
    if (power.current < DARK) {
      if (shown !== wanted) {
        setShown(wanted)
      } else if (arrived === name && !isThere) {
        setReady(name)
      }
    }
    /** Brings a value nearer to its goal, and draws again until it is there. */
    const follow = (value: number, goal: number, speed: number) => {
      const next = isLive ? MathUtils.damp(value, goal, speed, step) : goal
      if (value !== goal) {
        state.invalidate()
      }
      return Math.abs(goal - next) < 0.005 ? goal : next
    }
    const goal = goalOfLamp()
    power.current = follow(power.current, goal, goal === 0 ? 10 : isReady ? 5 : 1.5)
    atNight.current = follow(atNight.current, brightness === 0 ? AT_NIGHT : 0, 5)
    onMotorcycle.current = Math.max(power.current, atNight.current)
    edgePower.current = follow(edgePower.current, isReady && isOn && mayTurn ? 1 : 0, 4)
    if (isReady && !isLive) {
      onHere()
    }

    // Beside the one that the camera is close to, nothing else is in the picture.
    everything.current!.visible = !isClose || isTarget || power.current > DARK
    const lampY = lampHeight.current
    hanging.current!.position.y = lampY
    wallGroup.current!.position.y = lampY - LAMP.height / 2
    mirroredWallGroup.current!.position.y = LAMP.height / 2 - lampY

    if (sign.current) {
      // Where a lamp has come down, it hangs in front of the name.
      sign.current.opacity = MathUtils.inverseLerp(LAMP.low, LAMP.height, lampY)
      // The name stays readable when the lamp is off.
      sign.current.color.setScalar(0.3 + 0.7 * power.current)
    }
    wall.current?.color.setScalar(0.4 * power.current)
    mirroredWall.current?.color.setScalar(0.4 * power.current)
    lamp.current?.color.lerpColors(LAMP_OFF, LAMP_ON, power.current)
    glow.current?.color.setScalar(0.5 * power.current)
    floor.current?.color.setScalar(0.42 * power.current)
    table.current?.color.setScalar(0.42 * power.current)
    tableTop.current?.color.setScalar(0.25 + 0.75 * power.current)
    edge.current?.color.lerpColors(LAMP_OFF, LAMP_ON, edgePower.current)
    edgeGlow.current?.color.setScalar(0.25 * edgePower.current)
  })

  const point = (event: ThreeEvent<PointerEvent>, isOver: boolean) => {
    // A finger can't point at something without touching it.
    if (event.pointerType === 'mouse') {
      setPointedAt(isOver)
      ;(event.nativeEvent.target as HTMLElement).style.cursor = !isOver ? '' : onSelect && !isTarget ? 'pointer' : canTurn ? 'grab' : ''
    }
  }

  return (
    <group ref={everything} position-x={x}>
      <group ref={hanging} position={[0, LAMP.height, LAMP.z]}>
        <mesh>
          <boxGeometry args={[LAMP.length, 0.026, 0.1]} />
          <meshBasicMaterial ref={lamp} />
        </mesh>
        <mesh position-y={0.036}>
          <boxGeometry args={[LAMP.length + 0.08, 0.046, 0.16]} />
          <meshBasicMaterial color={STEEL} toneMapped={false} />
        </mesh>
        {[-0.55, 0.55].map((side) => (
          <mesh key={side} position={[side, 0.55, 0]}>
            <boxGeometry args={[0.008, 1, 0.008]} />
            <meshBasicMaterial color={STEEL} toneMapped={false} />
          </mesh>
        ))}
        <Light ref={glow} map={light.glow} size={[2.4, 1]} position={[0, 0, 0.1]} />
      </group>
      {/* When the lamp comes down, a part of its light would be below the floor, which hides it. The wall hides its mirror image. */}
      <group ref={wallGroup}>
        <Light ref={wall} map={light.onWall} size={[3.6, LAMP.height]} position={[0, 0, WALL_Z]} />
      </group>
      <group ref={mirroredWallGroup}>
        <Light ref={mirroredWall} map={light.onWall} size={[3.6, -LAMP.height]} position={[0, 0, WALL_Z - 0.01]} isMirrored />
      </group>
      <Light ref={floor} map={light.onFloor} size={[5, 10]} position={[0, 0, LAMP.z]} isFlat />
      <mesh position={[0, 1.92, WALL_Z]}>
        <planeGeometry args={[1.8, 0.6]} />
        <meshBasicMaterial ref={sign} map={word} transparent depthWrite={false} {...ON_POSTS} />
      </mesh>

      <Light ref={table} map={light.onTable} radius={TABLE.radius} position={[0, TABLE.height, 0]} isFlat />
      <Light ref={edgeGlow} map={light.edge} size={[2.8, 2.8]} position={[0, 0, 0]} isFlat />
      <mesh position-y={0.008}>
        <cylinderGeometry args={[TABLE.radius, TABLE.radius, 0.016, ROUND, 1, true]} />
        <meshBasicMaterial ref={edge} side={DoubleSide} />
      </mesh>
      <mesh position-y={0.016 + (TABLE.height - 0.016) / 2}>
        <cylinderGeometry args={[TABLE.radius, TABLE.radius, TABLE.height - 0.016, ROUND, 1, true]} />
        <meshBasicMaterial color={STEEL} toneMapped={false} />
      </mesh>
      <group ref={turntable.ref} position-y={TABLE.height}>
        <mesh rotation-x={-Math.PI / 2}>
          <circleGeometry args={[TABLE.radius, ROUND]} />
          <meshBasicMaterial ref={tableTop} map={light.tableTop} toneMapped={false} />
        </mesh>
        <group visible={isThere}>
          <Suspense>
            {wasNear && !shown ? (
              <Motorcycle3D
                category={category}
                reflections={light.reflections}
                light={onMotorcycle}
                floorY={-TABLE.height}
                onReady={() => setArrived(category)}
              />
            ) : null}
          </Suspense>
        </group>
      </group>
      <group position-y={TABLE.height} visible={isThere}>
        <Suspense>
          {shown ? (
            <PhotoOnly key={shown} onMissing={() => setMissing(shown)}>
              <PhotoStand url={shown} light={onMotorcycle} onReady={() => setArrived(shown)} />
            </PhotoOnly>
          ) : null}
        </Suspense>
      </group>

      {/* A simple box catches the clicks, because testing every triangle would be slow. */}
      <mesh
        position-y={0.75}
        visible={false}
        // After dragging, `delta` is how far, and that was no click.
        onClick={(event) => event.delta < 5 && onSelect?.(category)}
        onPointerOver={(event) => point(event, true)}
        onPointerOut={(event) => point(event, false)}
        {...(canTurn ? turntable.grip : {})}
      >
        <boxGeometry args={[1.8, 1.6, 1.6]} />
      </mesh>
    </group>
  )
}

type LightProps = {
  ref: RefObject<MeshBasicMaterial | null>
  map: Texture
  /** It is a rectangle with this size, or a circle with this radius. */
  size?: [number, number]
  radius?: number
  position: [number, number, number]
  /** It lies on the floor. */
  isFlat?: boolean
  /** It is below the floor, as its mirror image. */
  isMirrored?: boolean
}

/** Painted light, which makes brighter what is behind it. */
function Light({ ref, map, size, radius, position, isFlat = false, isMirrored = false }: LightProps) {
  return (
    <mesh position={position} rotation-x={isFlat ? -Math.PI / 2 : 0} renderOrder={isMirrored ? DRAW.mirrored : DRAW.light}>
      {radius ? <circleGeometry args={[radius, ROUND]} /> : <planeGeometry args={size} />}
      <meshBasicMaterial
        ref={ref}
        map={map}
        side={DoubleSide}
        transparent
        dithering
        blending={AdditiveBlending}
        depthWrite={false}
        {...(isMirrored ? {} : ON_POSTS)}
      />
    </mesh>
  )
}

/** When the file of a photo is missing, the 3D model stands there instead. */
class PhotoOnly extends Component<{ onMissing: () => void; children: ReactNode }> {
  state = { isMissing: false }
  static getDerivedStateFromError = () => ({ isMissing: true })
  componentDidCatch = () => this.props.onMissing()
  render = () => (this.state.isMissing ? null : this.props.children)
}
