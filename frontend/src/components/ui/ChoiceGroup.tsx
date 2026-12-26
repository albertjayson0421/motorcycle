import { useId } from 'react'
import { Lamp } from './Lamp'

type ChoiceGroupProps<Value extends string | number> = {
  legend: string
  /** Hides the legend from view but keeps it for screen readers. */
  hideLegend?: boolean
  options: readonly { value: Value; label: string }[]
  value: Value | null
  onChange: (value: Value) => void
  error?: string
}

/** On a phone, four or more options don't fit on one line. Then they stand in columns, so that none is alone on a line. */
function onPhones(count: number) {
  if (count > 4) {
    return { group: 'max-sm:w-full', list: 'max-sm:grid max-sm:grid-cols-3 max-sm:*:px-1' }
  }
  if (count === 4) {
    return { group: 'max-[28rem]:w-full', list: 'max-[28rem]:grid max-[28rem]:grid-cols-2 max-[28rem]:*:px-1' }
  }
  return { group: '', list: '' }
}

/** Pick one of a few options with a single tap, such as a status filter. A lamp shines under the chosen one. */
export function ChoiceGroup<Value extends string | number>({
  legend,
  hideLegend = false,
  options,
  value,
  onChange,
  error,
}: ChoiceGroupProps<Value>) {
  const id = useId()
  const errorId = `${id}-error`
  const phone = onPhones(options.length)

  return (
    <fieldset
      role="radiogroup"
      aria-invalid={Boolean(error)}
      aria-describedby={error ? errorId : undefined}
      className={`min-w-0 ${phone.group}`}
    >
      <legend className={hideLegend ? 'sr-only' : 'mb-1.5 text-sm font-semibold'}>{legend}</legend>
      <div className={`inline-flex max-w-full flex-wrap gap-1 rounded-card bg-surface p-1 ${phone.list}`}>
        {options.map((option) => (
          <label
            key={option.value}
            className={
              'relative inline-flex min-h-11 cursor-pointer justify-center rounded-control px-4 text-center text-[0.9375rem] font-semibold text-muted ' +
              'transition hover:text-ink has-checked:bg-raised has-checked:text-ink ' +
              'has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-lamp'
            }
          >
            <input type="radio" name={id} className="sr-only" checked={option.value === value} onChange={() => onChange(option.value)} />
            <span className="relative flex items-center wrap-anywhere">
              {option.label}
              {option.value === value && <Lamp className="absolute inset-x-0 bottom-0 h-0.5" />}
            </span>
          </label>
        ))}
      </div>
      {error && (
        <p id={errorId} className="mt-1.5 text-sm font-medium text-danger">
          {error}
        </p>
      )}
    </fieldset>
  )
}
