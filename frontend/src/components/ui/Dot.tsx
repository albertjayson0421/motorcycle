import { lampColors, type Tone } from './tone'

/** The small lamp in front of a status. It needs words next to it, because not everyone sees its colour. */
export function Dot({ tone = 'neutral' }: { tone?: Tone }) {
  return (
    <span
      aria-hidden="true"
      className={`size-2.25 shrink-0 rounded-full bg-current forced-colors:bg-[CanvasText] ${lampColors[tone]} ${tone === 'neutral' ? '' : 'shadow-dot'}`}
    />
  )
}
