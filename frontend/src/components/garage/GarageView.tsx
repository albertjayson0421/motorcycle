import { use, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { categories, type Category } from '../../features/motorcycles/labels'
import { Button } from '../ui/Button'
import { canShow3D } from './canShow3D'
import type { GarageProps } from './Garage'
import { placeX, ROW, SCENE } from './measures'
import { GarageContext } from './sharedGarage'
import { metreOf } from './standing'

/** A motorcycle that turns for ever would only warm up the computer of somebody who went away. */
const ONE_MINUTE = 60_000

/**
 * The garage in 3D, or a still picture of it where 3D can't run. Give it a size with `className`. The whole row needs
 * `aspect-[12.7/4]`. Each motorcycle has 16.1% of the width, and there is 1.6% left at both ends.
 *
 * The selected motorcycle turns, and a button below it stops it. If there is a photo of it, the photo comes first, and the
 * button shows the 3D model instead. Everybody can also turn a 3D motorcycle by hand.
 *
 * Screen readers and keyboards skip the picture, so the page has to offer everything in it as text and controls too.
 */
export function GarageView({ className = '', photo, ...garage }: Omit<GarageProps, 'turning'> & { className?: string }) {
  const { selected, close } = garage
  const shared = use(GarageContext)
  const place = useRef<HTMLDivElement>(null)
  const [choice, setChoice] = useState<boolean>()
  /** The type that has turned for a minute. Another one that people select still turns. */
  const [resting, setResting] = useState<Category>()
  // Where the lamp is off, nothing turns.
  const canTurn = selected !== undefined && garage.free?.[selected] !== 0
  const isTurning = canTurn && selected !== resting && (choice ?? !photo)
  const isModel = selected !== undefined && (isTurning || !photo)

  useLayoutEffect(() => {
    if (shared) {
      place.current?.append(shared.frame)
      return () => shared.frame.remove()
    }
  }, [shared])

  // Without a list of what it depends on, because the garage follows every change of the page.
  useEffect(() => shared?.show({ ...garage, turning: isTurning, photo: isTurning ? undefined : photo }))

  useEffect(() => {
    if (isTurning) {
      const timer = setTimeout(() => setResting(selected), ONE_MINUTE)
      return () => clearTimeout(timer)
    }
  }, [isTurning, selected])

  const button =
    canTurn && canShow3D() && !shared?.hasFailed ? (
      <Button
        variant="secondary"
        onClick={() => {
          setChoice(!isTurning)
          setResting(undefined)
        }}
      >
        {photo ? (isTurning ? 'Show the photo' : 'Turn it in 3D') : isTurning ? 'Stop turning' : 'Turn it'}
      </Button>
    ) : null

  /** Where the button starts: on the floor in front of the turntable, in metres from the middle and from the lower edge. */
  const at = close ? { x: 0, y: 0.32 } : { x: placeX(selected ? categories.indexOf(selected) : 0), y: 0.8 }

  return (
    <div>
      <div className={`@container-size relative ${className}`}>
        {/* The light ends softly at the edges, so the garage and the page are one room. */}
        <div ref={place} aria-hidden="true" className={`absolute inset-0 overflow-hidden ${close ? 'soft-edges' : 'mask-x-from-96% mask-b-from-87%'}`} />
        {button ? (
          <div
            style={{
              ...metreOf(close ? SCENE : ROW),
              left: `calc(50% + var(--metre) * ${at.x})`,
              top: `calc(100% - var(--metre) * ${at.y})`,
            }}
            className="absolute -translate-x-1/2 whitespace-nowrap"
          >
            {button}
          </div>
        ) : null}
      </div>
      {close ? (
        // On a phone, the button reaches down to the end of the garage. So the line needs some room above it.
        <p className={`px-4 text-center text-sm text-muted max-sm:mt-4 ${isModel ? '' : 'invisible'}`}>This shows the type, not this exact model.</p>
      ) : null}
    </div>
  )
}
