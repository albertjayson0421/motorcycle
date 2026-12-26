/** Query options for a record in an edit form: loaded fresh when the form opens, and left alone while someone types. */
export const forEditing = { staleTime: 'static', gcTime: 0 } as const

/**
 * The fields that someone changed in an edit form. Sending only these leaves the rest as it is now, such as an odometer
 * reading that an agent recorded while the form was open.
 */
export function changes<Input extends object>(input: Input, saved: { [Name in keyof Input]?: unknown }): Partial<Input> {
  const isSame = (name: keyof Input) => (input[name] ?? '') === (saved[name] ?? '')

  return Object.fromEntries(Object.entries(input).filter(([name]) => !isSame(name as keyof Input))) as Partial<Input>
}
