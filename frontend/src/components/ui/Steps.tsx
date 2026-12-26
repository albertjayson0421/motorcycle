import type { ReactNode } from 'react'
import { Lamp } from './Lamp'
import type { Tone } from './tone'

type StepsProps = {
  steps: {
    title: string
    /** The step is done. A step that is late is on too, in another colour. */
    isOn: boolean
    tone?: Exclude<Tone, 'neutral'>
    /** What was recorded, or why there is nothing yet. */
    content: ReactNode
  }[]
}

/** The way of something, such as a rental, with one lamp for each step. */
export function Steps({ steps }: StepsProps) {
  return (
    <ol className="grid gap-x-7 gap-y-9 sm:grid-cols-3">
      {steps.map(({ title, isOn, tone, content }, index) => (
        <li key={title} style={{ '--wait': `${index * 150}ms` }} className={`min-w-0 ${isOn ? '' : 'text-muted'}`}>
          <Lamp isOn={isOn} tone={tone} />
          <h2 className="mt-5 text-[1.375rem]">{title}</h2>
          <div className="mt-1.5 wrap-anywhere">{content}</div>
        </li>
      ))}
    </ol>
  )
}
