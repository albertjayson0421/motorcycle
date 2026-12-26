import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { useEffect, useRef, type RefObject } from 'react'
import { MathUtils, type Group } from 'three'

const ROUND = 2 * Math.PI
/** How the motorcycles stand: turned a little, so that people see the side and the front. */
const STAND = MathUtils.degToRad(-50)
/** In radians per second: one round in 16 seconds. */
const SPEED = ROUND / 16
/** For the first round, for the way back, and after a push by hand. */
const TOP_SPEED = 3

type TurntableOptions = {
  /** The motorcycle is there. Whenever a new one comes, it makes a round first, so that people see that it is a 3D model. */
  isReady: boolean
  /** It goes on turning. */
  isOn: boolean
  /** Without `isOn`, it stays where it is instead of turning back to how the motorcycles stand. */
  stays: boolean
  /** If the garage is on the screen. Nothing turns where nobody can see it. */
  isVisible: RefObject<boolean>
}

/** Turns a group slowly, and lets people turn it by hand. Give the group the `ref`, and what they can grab the `grip`. */
export function useTurntable({ isReady, isOn, stays, isVisible }: TurntableOptions) {
  const ref = useRef<Group>(null)
  const now = useRef({ isNew: true, angle: STAND, speed: 0, home: STAND })
  const hand = useRef<{ x: number; time: number } | null>(null)
  const invalidate = useThree((state) => state.invalidate)

  // The garage only draws when something changes, so it has to know that it may move again.
  useEffect(() => invalidate(), [invalidate, isReady, isOn, stays])

  useFrame((state, delta) => {
    const table = now.current
    // After a pause the first step would be huge, so it is limited.
    const step = Math.min(delta, 0.05)
    if (!isReady) {
      now.current = { isNew: true, angle: STAND - ROUND, speed: TOP_SPEED, home: STAND }
    } else if (!hand.current) {
      const rest = table.home - table.angle
      if (isOn || (stays && !table.isNew)) {
        table.isNew = false
        table.home = STAND + ROUND * Math.round((table.angle - STAND) / ROUND)
        table.speed = MathUtils.damp(table.speed, isOn ? SPEED : 0, 1.6, step)
      } else {
        table.speed = MathUtils.damp(table.speed, MathUtils.clamp(rest * 3, -TOP_SPEED, TOP_SPEED), 12, step)
      }
      if (!isOn && Math.abs(table.speed) < 0.004 && (stays || Math.abs(rest) < 0.004)) {
        table.isNew = false
        table.speed = 0
      }
      table.angle += table.speed * step
      if (table.speed !== 0 && isVisible.current) {
        state.invalidate()
      }
    }
    ref.current?.rotation.set(0, now.current.angle, 0)
  })

  const letGo = (event: ThreeEvent<PointerEvent>) => {
    // Who holds it still before letting go doesn't push it.
    if (hand.current && event.timeStamp - hand.current.time > 80) {
      now.current.speed = 0
    }
    hand.current = null
    invalidate()
  }

  return {
    ref,
    grip: {
      onPointerDown: (event: ThreeEvent<PointerEvent>) => {
        hand.current = { x: event.clientX, time: event.timeStamp }
        now.current.speed = 0
        ;(event.target as Element).setPointerCapture(event.pointerId)
      },
      onPointerMove: (event: ThreeEvent<PointerEvent>) => {
        if (hand.current) {
          const turn = (event.clientX - hand.current.x) * 0.012
          const seconds = Math.max(0.008, (event.timeStamp - hand.current.time) / 1000)
          now.current.angle += turn
          now.current.speed = MathUtils.clamp(turn / seconds, -TOP_SPEED, TOP_SPEED)
          hand.current = { x: event.clientX, time: event.timeStamp }
          invalidate()
        }
      },
      onPointerUp: letGo,
      onPointerCancel: letGo,
    },
  }
}
