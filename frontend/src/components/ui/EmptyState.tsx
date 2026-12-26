import type { ReactNode } from 'react'
import { LitPlace } from '../garage/LitPlace'

/**
 * "scene" has an empty place in the garage above its words. "page" is the same for a page that has nothing else, so its title is the
 * title of the page. "words" is for a page that shows the whole garage already, and "card" for a small part of a page.
 */
export type Look = 'scene' | 'page' | 'words' | 'card'

type EmptyStateProps = {
  title: ReactNode
  /** Why it is empty, or what to do next. */
  children?: ReactNode
  /** A Button or ButtonLink. */
  action?: ReactNode
  look?: Look
}

/** Takes the place of a list that has nothing in it: a place in the garage where nothing stands, with the lamp off. */
export function EmptyState({ title, children, action, look = 'scene' }: EmptyStateProps) {
  if (look === 'card') {
    return (
      <div className="grid justify-items-start gap-3 rounded-card bg-surface p-5">
        <p className="font-semibold">{title}</p>
        {children && <div className="text-muted">{children}</div>}
        {action}
      </div>
    )
  }

  const Title = look === 'page' ? 'h1' : 'p'

  return (
    <div className={`grid justify-items-center gap-3 text-center ${look === 'words' ? 'py-6 sm:py-10' : ''}`}>
      {look !== 'words' && <LitPlace isScene lamp="off" className="h-56 w-full sm:h-72" />}
      <Title className="wide text-2xl text-balance">{title}</Title>
      {children && <div className="max-w-prose text-muted">{children}</div>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  )
}
