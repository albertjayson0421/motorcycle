import { useEffect, useId, useRef, type ReactNode } from 'react'

type DialogProps = {
  open: boolean
  title: string
  /** Called for the close button, the Escape key, and after the dialog closes. */
  onClose: () => void
  children: ReactNode
  /** Usually two buttons: the way out first, then the main action. */
  footer?: ReactNode
}

/** Asks for a decision or a few details without leaving the page. The browser keeps the focus inside. */
export function Dialog({ open, title, onClose, children, footer }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (open && !dialog?.open) {
      dialog?.showModal()
    } else if (!open && dialog?.open) {
      dialog.close()
    }
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      // Its text looks the same everywhere, also when the dialog belongs to a button in a table.
      className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-panel border border-line bg-surface text-left text-base text-ink shadow-panel inset-shadow-lit backdrop:bg-ground/80 open:animate-arrive"
    >
      <div className="flex items-start justify-between gap-4 px-6 pt-6">
        <h2 id={titleId} className="min-w-0 text-xl wrap-anywhere">
          {title}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="-mt-2 -mr-4 -mb-1 grid size-11 shrink-0 cursor-pointer place-items-center rounded-control text-2xl leading-none text-muted transition hover:bg-raised hover:text-ink"
        >
          ×
        </button>
      </div>
      <div className="px-6 py-4 last:pb-6">{children}</div>
      {footer && <div className="flex flex-wrap justify-end gap-3 px-6 pt-2 pb-6">{footer}</div>}
    </dialog>
  )
}
