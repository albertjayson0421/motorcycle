import { createContext, useContext } from 'react'

type FieldState = {
  id: string
  invalid: boolean
  describedBy: string | undefined
}

export const FieldContext = createContext<FieldState | null>(null)

/** Connects a control to the label, hint and error of the <Field> around it. Spread it on the control. */
export function useControl() {
  const field = useContext(FieldContext)

  return {
    id: field?.id,
    'aria-describedby': field?.describedBy,
    'aria-invalid': field?.invalid || undefined,
  }
}
