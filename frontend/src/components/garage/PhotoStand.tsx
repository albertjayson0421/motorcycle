import { useFrame, useLoader } from '@react-three/fiber'
import { useEffect, useRef, type RefObject } from 'react'
import { MathUtils, TextureLoader, type MeshBasicMaterial } from 'three'
import { DRAW, MOTORCYCLE, NEAR } from './measures'

type PhotoStandProps = {
  /** A photo without a background, on the canvas that `MOTORCYCLE` describes. Its shadow on the turntable is in it. */
  url: string
  /** How much light is on it, from 0 to 1. */
  light: RefObject<number>
  onReady: () => void
}

const tilt = MathUtils.degToRad(NEAR.tilt)
/** From the middle of the turntable to the middle of the photo. */
const up = MOTORCYCLE.height / 2 - MOTORCYCLE.below

/** A real photo that stands on the turntable and faces the camera, as if the camera had taken it there. */
export function PhotoStand({ url, light, onReady }: PhotoStandProps) {
  const photo = useLoader(TextureLoader, url)
  const material = useRef<MeshBasicMaterial>(null)

  // eslint-disable-next-line react-hooks/exhaustive-deps -- only once, when the photo is there
  useEffect(onReady, [])

  useFrame(() => {
    material.current?.color.setScalar(light.current)
  })

  return (
    <mesh position={[0, up * Math.cos(tilt), -up * Math.sin(tilt)]} rotation-x={-tilt} renderOrder={DRAW.photo}>
      <planeGeometry args={[MOTORCYCLE.width, MOTORCYCLE.height]} />
      {/* Its lower part would be below the floor, so it doesn't ask what is in front of it. Nothing is. */}
      <meshBasicMaterial ref={material} map={photo} transparent depthTest={false} depthWrite={false} toneMapped={false} />
    </mesh>
  )
}
