import { wantsLessMotion } from '../../lib/motion'

/** What a browser calls its graphics card when it has none and the processor has to draw. */
const DRAWN_BY_PROCESSOR = /swiftshader|llvmpipe|softpipe|software|basic render/i

let answer: boolean | undefined

/**
 * Says if this computer should show 3D. Pages show a still picture instead without a graphics card, to people who asked
 * for less motion, and to people who want to save data.
 */
export function canShow3D(): boolean {
  answer ??= check()
  return answer
}

function check(): boolean {
  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } }
  if (connection?.saveData || wantsLessMotion()) {
    return false
  }
  const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true })
  if (!gl) {
    return false
  }
  // Some browsers say yes without a card, so its name is checked as well.
  const names = gl.getExtension('WEBGL_debug_renderer_info')
  const card = String(gl.getParameter(names ? names.UNMASKED_RENDERER_WEBGL : gl.RENDERER))
  // Browsers only allow a few of these at a time, so give this one back.
  gl.getExtension('WEBGL_lose_context')?.loseContext()
  return !DRAWN_BY_PROCESSOR.test(card)
}
