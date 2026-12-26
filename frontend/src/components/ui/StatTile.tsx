import { Dot } from './Dot'
import type { Tone } from './tone'

type StatTileProps = {
  label: string
  /** Without it, the number is still on its way. */
  value?: string | number
  /** What the number means, or what to do about it. */
  hint?: string
  /** The colour of its lamp, which is off at 0 and while the number is on its way. Without a colour, there is no lamp. */
  tone?: Exclude<Tone, 'neutral'>
  /** It stands in a link. A small arrow says so, because on a phone nobody can point at it first. */
  isLink?: boolean
}

/**
 * One number on a dashboard. On a phone, it stands at the end of the line. Next to other tiles, it takes three rows of their
 * grid, so the numbers stay on one line, even when one label needs two.
 */
export function StatTile({ label, value, hint, tone, isLink = false }: StatTileProps) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 md:row-span-3 md:grid-cols-1 md:grid-rows-subgrid md:items-start">
      <p className="flex gap-2 text-[0.9375rem] font-semibold">
        {tone && (
          <span className="flex h-lh items-center">
            <Dot tone={value ? tone : 'neutral'} />
          </span>
        )}
        <span>
          {label}
          {isLink && (
            <span aria-hidden="true" className="font-normal text-muted">
              {'\u00a0\u00a0'}›
            </span>
          )}
        </span>
      </p>
      <p className="wide row-span-2 text-3xl md:row-span-1 md:mt-2 md:wrap-anywhere lg:text-4xl xl:text-[2.75rem]">{value ?? '…'}</p>
      {hint && <p className="mt-0.5 text-sm text-muted md:mt-1.5">{hint}</p>}
    </div>
  )
}
