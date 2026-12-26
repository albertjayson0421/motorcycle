import { useId, type ComponentProps, type ReactNode } from 'react'
import { FieldContext, useControl } from './useControl'

type FieldProps = {
  label: string
  /** Help that stays visible, such as the expected format. */
  hint?: ReactNode
  /** What is wrong with the value. Usually the API's message for this field. */
  error?: string
  optional?: boolean
  /** One Input, Select, Textarea or Odometer. */
  children: ReactNode
}

/** Connects the label, hint and error to the control inside, for the eye and for screen readers. */
export function Field({ label, hint, error, optional = false, children }: FieldProps) {
  const id = useId()
  const hintId = `${id}-hint`
  const errorId = `${id}-error`
  const describedBy = [hint && hintId, error && errorId].filter(Boolean).join(' ') || undefined

  return (
    <div className="grid content-start gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
        {optional && <span className="font-normal text-muted"> (optional)</span>}
      </label>
      <FieldContext value={{ id, invalid: Boolean(error), describedBy }}>{children}</FieldContext>
      {hint && (
        <p id={hintId} className="text-sm text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="text-sm font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  )
}

// At least 16px of text, because phones zoom in on anything smaller.
const look =
  'block min-h-13 w-full min-w-0 rounded-control border border-control bg-field py-3 text-base/6 font-medium text-ellipsis text-ink transition placeholder:font-normal ' +
  'hover:border-muted disabled:bg-surface disabled:text-muted aria-invalid:border-danger sm:text-[1.0625rem]/6 '
const margins = 'px-3 sm:px-4'
/** Two dates have to fit next to each other, also in Firefox, which puts more space around the slashes. */
const narrow = 'px-2.5 font-stretch-86% sm:px-3 sm:font-stretch-94%'

export function Input(props: Omit<ComponentProps<'input'>, 'className'>) {
  return <input {...useControl()} className={look + (props.type === 'date' ? narrow : margins)} {...props} />
}

export function Select(props: Omit<ComponentProps<'select'>, 'className'>) {
  return (
    <span className="relative block">
      <select {...useControl()} className={`${look} appearance-none pr-10 pl-3 sm:pl-4`} {...props} />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-4.5 size-2.25 -translate-y-2/3 rotate-45 border-r-2 border-b-2 border-muted"
      />
    </span>
  )
}

export function Textarea(props: Omit<ComponentProps<'textarea'>, 'className'>) {
  return <textarea rows={3} {...useControl()} className={look + margins} {...props} />
}
