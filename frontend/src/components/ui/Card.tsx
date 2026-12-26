import type { ReactNode } from 'react'

/** A panel for things that belong together, such as a form or a price. */
export function Card({ children }: { children: ReactNode }) {
  return <div className="overflow-hidden rounded-panel border border-line bg-surface p-5 shadow-panel sm:p-7">{children}</div>
}
