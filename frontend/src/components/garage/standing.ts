import type { CSSProperties } from 'react'
import type { Box, View } from './measures'

/**
 * How big one metre is, at the turntable. `aim` in camera.ts has the same rule for the 3D garage, so a still picture shows
 * everything in the same place. The element needs a parent with `@container-size`.
 */
export const metreOf = (view: View): CSSProperties => ({ '--metre': `min(100cqh / ${view.height}, 100cqw / ${view.width})` })

/** The size and the place of a picture. Its box is in metres. */
export const standing = (box: Box, view: View): CSSProperties => ({
  width: `calc(var(--metre) * ${box.width})`,
  height: `calc(var(--metre) * ${box.height})`,
  bottom: `calc(var(--metre) * ${view.floor - box.below})`,
  left: `calc(50% - var(--metre) * ${box.width / 2})`,
})
