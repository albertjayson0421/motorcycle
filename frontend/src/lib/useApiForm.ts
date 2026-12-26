import type { UseMutationResult } from '@tanstack/react-query'
import { useEffect, useRef, type SubmitEvent } from 'react'
import { ApiError } from '../api/client'

/**
 * Sends a form to the API and puts the API's answer next to the right fields.
 *
 * The API is the only place that checks input, so there is one set of rules and one set of messages. "fields" lists the
 * names that the form shows. A problem with anything else ends up in "message", so nothing goes wrong silently.
 */
export function useApiForm<Input, Result>(
  mutation: UseMutationResult<Result, Error, Input>,
  fields: readonly string[],
  toInput: (values: FormData) => Input,
) {
  const ref = useRef<HTMLFormElement>(null)
  const { error, isPending, mutate } = mutation
  const problems = error instanceof ApiError ? error.fields : {}
  const elsewhere = Object.entries(problems).find(([name]) => !fields.includes(name))

  useEffect(() => {
    if (error) {
      // Take the person to the first field that needs a change. In a group of choices that is its first choice.
      ref.current
        ?.querySelector<HTMLElement>('[aria-invalid="true"]:is(input, select, textarea), [aria-invalid="true"] input')
        ?.focus()
    }
  }, [error])

  return {
    /** Spread these on the <form>. */
    props: {
      ref,
      noValidate: true,
      onSubmit: (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault()
        mutate(toInput(new FormData(event.currentTarget)))
      },
    },
    /** What is wrong with one field. */
    problem: (name: string): string | undefined => problems[name]?.[0],
    /** What went wrong as a whole, such as a rental rule or a lost connection. */
    message: elsewhere?.[1][0] ?? (Object.keys(problems).length === 0 ? error?.message : undefined),
    isSending: isPending,
  }
}

/** The text in a form field. */
export function text(values: FormData, name: string): string {
  const value = values.get(name)
  return typeof value === 'string' ? value : ''
}

/** The number in a form field. An empty field becomes NaN, which JSON turns into null, so the API says it is missing. */
export function number(value: string): number {
  return value.trim() === '' ? Number.NaN : Number(value)
}
