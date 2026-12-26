import type { ReactNode } from 'react'

type PageHeaderProps = {
  title: string
  description?: string
  /** Buttons for the whole page. */
  actions?: ReactNode
}

/** The title of a page, and what people can do on it. */
export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <header className={`flex flex-wrap justify-between gap-x-8 gap-y-5 ${description ? 'items-end' : 'items-center'}`}>
      <div className="min-w-0">
        <h1 className="text-[2rem] text-balance wrap-anywhere sm:text-5xl">{title}</h1>
        {description && <p className="mt-2.5 max-w-prose text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
    </header>
  )
}
