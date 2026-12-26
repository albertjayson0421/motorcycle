import { useFrame, useLoader, useThree } from '@react-three/fiber'
import { useEffect, useMemo, type RefObject } from 'react'
import { Mesh, MeshPhysicalMaterial, MeshStandardMaterial, Texture, TextureLoader } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import type { Category } from '../../features/motorcycles/labels'
import { DRAW, LIES_ON, TABLE } from './measures'
import { modelScales, modelUrls, shadowUrls } from './models'

type Motorcycle3DProps = {
  category: Category
  /** What the paint and the chrome reflect, from `studioReflections`. This is also the light on the motorcycle. */
  reflections: Texture
  /** How much light is on it, from 0 to 1. It is a ref, because it changes on every frame while a lamp goes on or off. */
  light: RefObject<number>
  /** How high the floor is, seen from the wheels. The mirror image stands below it. */
  floorY: number
  /** The graphics card has everything. Drawing the motorcycle earlier would stop the page for a moment. */
  onReady: () => void
}

/** The model of a category with its shadow, and a mirror image below the floor. It needs a `<Suspense>` around it. */
export function Motorcycle3D({ category, reflections, light, floorY, onReady }: Motorcycle3DProps) {
  const { scene: model } = useLoader(GLTFLoader, modelUrls[category])
  const shadow = useLoader(TextureLoader, shadowUrls[category])
  const gl = useThree((state) => state.gl)
  const camera = useThree((state) => state.camera)

  const { motorcycle, mirror, materials } = useMemo(() => {
    const materials = new Map<MeshStandardMaterial, MeshStandardMaterial>()
    const motorcycle = model.clone()
    motorcycle.scale.multiplyScalar(modelScales[category])
    motorcycle.traverse((part) => {
      if (part instanceof Mesh && part.material instanceof MeshStandardMaterial) {
        // With materials of its own, one motorcycle can be dark while the same model shines somewhere else.
        const own = materials.get(part.material) ?? part.material.clone()
        materials.set(part.material, own)
        own.envMap = reflections
        // Real glass would draw the whole garage twice for every picture, and nobody sees the difference in this size.
        if (own instanceof MeshPhysicalMaterial && own.transmission > 0) {
          own.transmission = 0
          own.transparent = true
          own.opacity = Math.min(own.opacity, 0.25)
        }
        part.material = own
      }
    })
    const mirror = motorcycle.clone()
    mirror.scale.y *= -1
    return { motorcycle, mirror, materials: [...materials.values()] }
  }, [model, category, reflections])

  // Drawing a new motorcycle right away would stop the page until the graphics card has everything. So the card gets its
  // materials in the background first, and then one picture at a time.
  useEffect(() => {
    let isGone = false
    const prepare = async () => {
      await gl.compileAsync(motorcycle, camera)
      const pictures = new Set(materials.flatMap((material) => Object.values(material)).filter((value) => value instanceof Texture))
      pictures.delete(reflections)
      for (const picture of pictures) {
        if (isGone) {
          return
        }
        gl.initTexture(picture)
        await new Promise(requestAnimationFrame)
      }
      if (!isGone) {
        onReady()
      }
    }
    void prepare()
    return () => {
      isGone = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `onReady` is only called once
  }, [gl, camera, motorcycle, materials, reflections])

  useFrame(() => {
    materials.forEach((material) => {
      material.envMapIntensity = 0.05 + 1.55 * light.current
      // Its own lights and screens glow a little, but they aren't lamps, so they go down too.
      material.emissiveIntensity = 0.4 * light.current
    })
  })

  return (
    <>
      <primitive object={motorcycle} />
      <primitive object={mirror} position-y={2 * floorY} />
      <mesh rotation-x={-Math.PI / 2} renderOrder={DRAW.shadow}>
        <planeGeometry args={[2 * TABLE.radius, 2 * TABLE.radius]} />
        <meshBasicMaterial map={shadow} transparent depthWrite={false} {...LIES_ON} />
      </mesh>
    </>
  )
}
