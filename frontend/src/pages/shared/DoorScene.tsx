import type { ReactNode, Ref } from 'react'
import { GarageDoor } from '../../components/garage/GarageDoor'
import { Card } from '../../components/ui/Card'

type DoorSceneProps = {
  title: string
  description?: string
  /** The form. */
  children: ReactNode
  /** The way to the other form, for people who are in front of the wrong one. */
  other: ReactNode
  cardRef: Ref<HTMLDivElement>
}

/** In front of the closed garage, between its lamp and its floor. Signing in opens the door, see `OpeningDoor` in AppLayout.tsx. */
export function DoorScene({ title, description, children, other, cardRef }: DoorSceneProps) {
  return (
    <section aria-labelledby="title" className="scene relative -mt-24 grid min-h-svh content-center justify-items-center px-4 pt-32 pb-36">
      <GarageDoor className="absolute inset-0" />
      <div ref={cardRef} className="relative w-full max-w-105">
        <Card>
          <h1 id="title" className="text-4xl">
            {title}
          </h1>
          {description && <p className="mt-2.5 text-muted">{description}</p>}
          <div className="mt-6">{children}</div>
          <p className="mt-5 text-center">{other}</p>
        </Card>
      </div>
    </section>
  )
}
