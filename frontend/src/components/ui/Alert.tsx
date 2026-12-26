import type { ReactNode } from 'react'
import { Dot } from './Dot'
import type { Tone } from './tone'

type AlertProps = {
  tone?: Exclude<Tone, 'neutral'>
  title: string
  /** More detail, in a sentence or two. */
  children?: ReactNode
}

const tones = {
  info: 'border-lamp/35 bg-lamp/6',
  success: 'border-success/40 bg-success/8',
  warning: 'border-warning/45 bg-warning/8',
  danger: 'border-danger/50 bg-danger/10',
}

/** A message inside the page that stays until the situation changes. */
export function Alert({ tone = 'info', title, children }: AlertProps) {
  return (
    <div role={tone === 'danger' ? 'alert' : 'status'} className={`flex gap-3 rounded-control border px-4 py-3 ${tones[tone]}`}>
      <span className="flex h-6 items-center">
        <Dot tone={tone} />
      </span>
      <div className="min-w-0">
        <p className="font-semibold wrap-anywhere">{title}</p>
        {children && <div className="mt-0.5 text-[0.9375rem] text-ink/85">{children}</div>}
      </div>
    </div>
  )
}
