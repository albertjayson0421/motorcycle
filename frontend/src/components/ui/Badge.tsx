import type { ReactNode } from 'react'
import { Dot } from './Dot'
import type { Tone } from './tone'

type BadgeProps = {
  tone?: Tone
  children: ReactNode
}

/** A short status, such as "Active" or "Overdue", with its lamp. */
export function Badge({ tone, children }: BadgeProps) {
  return (
    <span className="inline-flex max-w-full gap-2 text-[0.9375rem]/5 font-semibold">
      {/* When the words need two lines, the lamp stays at the first one. */}
      <span className="flex h-5 shrink-0 items-center">
        <Dot tone={tone} />
      </span>
      {/* Next to other text, the words stand on one line with it, and not the lamp. With "text-balance", they would break in a table
          too, although nothing else there does. */}
      <span className="min-w-0 self-baseline wrap-anywhere [text-wrap-style:balance]">{children}</span>
    </span>
  )
}
