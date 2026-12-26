import { createContext, useContext } from 'react'

export type ToastMessage = {
  tone: 'success' | 'danger'
  text: string
}

export const ToastContext = createContext<((message: ToastMessage) => void) | null>(null)

/** Confirms something that just happened: `const showToast = useToast()`. */
export function useToast() {
  const show = useContext(ToastContext)
  if (!show) {
    throw new Error('useToast only works inside <ToastProvider>.')
  }
  return show
}
