import { useControl } from './useControl'

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]
const DRUMS = 6
/** One side of a drum is 36 degrees wide and 2.5 rem high. That makes a drum with this radius, in rem. */
const RADIUS = 1.25 / Math.tan(Math.PI / 10)

type OdometerProps = {
  /** Exactly what was typed. */
  value: string
  onChange: (value: string) => void
}

/**
 * A field for the kilometres, on drums that roll as in a real motorcycle. A normal text field lies over the drums, so typing,
 * selecting and screen readers work as everywhere. What isn't a number with up to six digits is shown as it was typed.
 */
export function Odometer({ value, onChange }: OdometerProps) {
  const reading = value.replace(/[,\s]/g, '')
  const fits = /^\d{0,6}$/.test(reading)
  const shown = fits ? reading.padStart(DRUMS, '0') : '0'.repeat(DRUMS)

  return (
    <div className="@container relative rounded-control has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-lamp">
      <div aria-hidden="true" className={`grid grid-cols-6 gap-1 text-4xl font-semibold ${fits ? '' : 'invisible'}`}>
        {Array.from(shown, (digit, index) => (
          <Drum key={index} digit={Number(digit)} isUnused={index < DRUMS - reading.length} />
        ))}
      </div>
      <input
        {...useControl()}
        inputMode="numeric"
        autoComplete="off"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={
          'absolute inset-0 w-full rounded-control text-right font-semibold outline-hidden ' +
          (fits
            ? // The typed digits can't be seen, but the cursor stands where they are.
              'bg-transparent text-4xl tracking-[calc((100cqw+0.25rem)/6-1ch)] text-transparent tabular-nums caret-lamp'
            : 'border border-control bg-field px-4 text-2xl text-ink')
        }
      />
    </div>
  )
}

function Drum({ digit, isUnused }: { digit: number; isUnused: boolean }) {
  return (
    <div className="relative isolate h-16.5 overflow-hidden rounded-control bg-[#0b0c0d]">
      {DIGITS.map((side) => (
        <span
          key={side}
          // It is a little wider than the drum, so that no dark line is left at an edge between two pixels.
          className={
            'absolute -inset-x-px inset-y-3.25 grid place-items-center bg-[#2c3136] leading-none transition-transform duration-500 ' +
            `ease-settle backface-hidden ${isUnused ? 'text-control' : ''}`
          }
          style={{
            // Each side turns around the middle of the drum by itself, because not every browser can turn a group of things in 3D.
            transform: `perspective(20rem) translateZ(${-RADIUS}rem) rotateX(${(digit - side) * 36}deg) translateZ(${RADIUS}rem)`,
            // Some paint the sides at the back too. So the nearer a side is, the later it comes.
            zIndex: -Math.abs(((side - digit + 15) % 10) - 5),
          }}
        >
          {side}
        </span>
      ))}
      {/* The drum gets darker where it bends away. */}
      <div className="absolute inset-0 bg-linear-to-b from-[#0b0c0d]/95 via-transparent via-50% to-[#0b0c0d]/95" />
    </div>
  )
}
