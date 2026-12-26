import { useCallback, useRef, useState, type ReactNode } from 'react'
import { Dot } from './Dot'
import { ToastContext, type ToastMessage } from './useToast'

type ToastProviderProps = {
  children: ReactNode
}

const visibleFor = 6000

/** Shows short messages at the bottom, above every page. Wrap the whole app in it once. */
export function ToastProvider({ children }: ToastProviderProps) {
  const [toasts, setToasts] = useState<(ToastMessage & { id: number })[]>([])
  const nextId = useRef(0)

  const show = useCallback((message: ToastMessage) => {
    const id = nextId.current++
    setToasts((current) => [...current, { ...message, id }])
    setTimeout(() => setToasts((current) => current.filter((toast) => toast.id !== id)), visibleFor)
  }, [])

  return (
    <ToastContext value={show}>
      {children}
      {/* They end where the page ends. In the corner of a very wide window, nobody would see them. */}
      <div className="page-columns pointer-events-none fixed inset-x-0 bottom-4 z-50">
        <div aria-live="polite" className="grid justify-items-center gap-2 sm:justify-items-end">
          {toasts.map((toast) => (
            <p
              key={toast.id}
              className="flex animate-arrive items-center gap-3 rounded-card border border-line bg-raised px-5 py-4 font-semibold shadow-panel inset-shadow-lit"
            >
              <Dot tone={toast.tone} />
              <span className="min-w-0 wrap-anywhere">{toast.text}</span>
            </p>
          ))}
        </div>
      </div>
    </ToastContext>
  )
}
