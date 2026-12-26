import { useId } from 'react'

type FuelGaugeProps = {
  legend: string
  /** Five levels, from empty to full. */
  levels: readonly { value: number; label: string }[]
  value: number | null
  onChange: (value: number) => void
  error?: string
}

/** The scale is part of a circle, in a picture of this size. */
const SIZE = { width: 330, height: 168 }
const CENTER = { x: 165, y: 150 }
const RADIUS = 118
const STEP = 37.8
const ARC = 'M50.7 120.7A118 118 0 0 1 279.3 120.7'
/** Where the words stand, seen from their lamp. */
const WORDS = ['translate-y-8.5', 'translate-x-5.5 translate-y-7', 'translate-y-9', '-translate-x-5.5 translate-y-7', 'translate-y-8.5']

/**
 * A fuel gauge with a needle that swings. It is made of five normal radio buttons, so the arrow keys work too. Until something is
 * chosen it has no needle, because a needle that rests would say "Empty".
 */
export function FuelGauge({ legend, levels, value, onChange, error }: FuelGaugeProps) {
  const id = useId()
  const errorId = `${id}-error`
  const chosen = levels.findIndex((level) => level.value === value)

  return (
    <fieldset role="radiogroup" aria-invalid={Boolean(error)} aria-describedby={error ? errorId : undefined} className="min-w-0">
      <legend className="w-full text-sm">
        <span className="flex justify-between gap-4">
          <span className="font-semibold">{legend}</span>
          <span aria-hidden="true" className="text-muted">
            {value === null ? 'Not chosen yet' : `${value}%`}
          </span>
        </span>
      </legend>
      <div className="relative mx-auto aspect-330/168 max-w-90">
        <svg viewBox={`0 0 ${SIZE.width} ${SIZE.height}`} aria-hidden="true" fill="none" strokeWidth="10" strokeLinecap="round" className="absolute inset-0 size-full">
          <path d={ARC} className="stroke-unlit" />
          {chosen > 0 && (
            <path
              d={ARC}
              pathLength="100"
              strokeDasharray="100"
              strokeDashoffset={100 - chosen * 25}
              className="stroke-lamp drop-shadow-[0_0_7px_rgb(255_217_160/0.65)] transition-[stroke-dashoffset] duration-500 ease-settle"
            />
          )}
          {chosen >= 0 && (
            <path
              d="M165 150V84"
              strokeWidth="5"
              className="origin-[165px_150px] animate-appear stroke-danger transition-transform duration-500 ease-swing"
              style={{ transform: `rotate(${(chosen - 2) * STEP}deg)` }}
            />
          )}
          <circle cx={CENTER.x} cy={CENTER.y} r="13" strokeWidth="3" className="fill-ground stroke-control/70" />
        </svg>
        {levels.map((level, index) => {
          const angle = ((-165.6 + index * STEP) * Math.PI) / 180
          return (
            <label
              key={level.value}
              style={{
                left: `${((CENTER.x + RADIUS * Math.cos(angle)) / SIZE.width) * 100}%`,
                top: `${((CENTER.y + RADIUS * Math.sin(angle)) / SIZE.height) * 100}%`,
              }}
              className="group absolute grid size-15 -translate-1/2 cursor-pointer place-items-center rounded-full"
            >
              <input
                type="radio"
                name={id}
                className="sr-only"
                checked={level.value === value}
                onChange={() => onChange(level.value)}
              />
              <span
                aria-hidden="true"
                className={
                  'size-4.5 rounded-full transition duration-500 ease-swing group-hover:bg-ink ' +
                  'group-has-checked:scale-165 group-has-checked:shadow-[0_0_16px_2px_rgb(255_217_160/0.8)] ' +
                  'group-has-focus-visible:outline-2 group-has-focus-visible:outline-offset-2 group-has-focus-visible:outline-lamp ' +
                  (index <= chosen ? 'bg-lamp' : 'bg-control/70')
                }
              />
              <span className={`absolute text-[1.0625rem] font-semibold text-muted group-has-checked:text-ink ${WORDS[index]}`}>{level.label}</span>
            </label>
          )
        })}
      </div>
      {error && (
        <p id={errorId} className="mt-4 text-sm font-medium text-danger">
          {error}
        </p>
      )}
    </fieldset>
  )
}
