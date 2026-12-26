import { MathUtils, type PerspectiveCamera } from 'three'
import { TABLE, type View } from './measures'

/**
 * Puts the camera in front of the turntable at `x`. The middle of the turntable is always `view.floor` metres above the lower
 * edge of the picture, and one metre there has as many pixels as `--metre` in LitPlace. The camera itself never moves for another
 * shape of the picture. It only shows more or less around the place, so a still picture fits in every size.
 */
export function aim(camera: PerspectiveCamera, view: View, x: number, aspect: number) {
  const tilt = MathUtils.degToRad(view.tilt)
  const distance = 0.5 / Math.tan(MathUtils.degToRad(view.lens / 2))
  camera.position.set(
    x,
    TABLE.height + view.up * Math.cos(tilt) + distance * Math.sin(tilt),
    distance * Math.cos(tilt) - view.up * Math.sin(tilt),
  )
  camera.rotation.set(-tilt, 0, 0)

  const height = Math.max(view.height, view.width / aspect)
  const near = Math.max(1, distance - 30)
  /** What one metre at the turntable is on the near side of what the camera sees. */
  const metre = near / distance
  const side = (metre * height * aspect) / 2
  const bottom = metre * (-view.floor - view.up)
  camera.projectionMatrix.makePerspective(-side, side, bottom + metre * height, bottom, near, distance + 60)
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
}
