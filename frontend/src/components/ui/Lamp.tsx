import { lampColors, type Tone } from './tone'

type LampProps = {
  isOn?: boolean
  tone?: Exclude<Tone, 'neutral'>
  /** Its size and its place. */
  className?: string
}

/** A thin lamp. It goes on like a neon tube, and `--wait` on a parent lets several go on one after the other. */
export function Lamp({ isOn = true, tone = 'info', className = 'h-1' }: LampProps) {
  return (
    <span aria-hidden="true" className={`block rounded-full bg-unlit ${className}`}>
      {/* The light lies on top of the dark tube, so only its opacity moves. */}
      <span
        className={`block size-full rounded-full bg-current shadow-tube forced-colors:bg-[CanvasText] ${lampColors[tone]} ${isOn ? 'animate-strike' : 'opacity-0'}`}
      />
    </span>
  )
}
