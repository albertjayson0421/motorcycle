import { useEffect, useRef } from 'react'
import wallPicture from './door-front.webp'
import doorPicture from './door.webp'

/** The door is made of sections, one above the other, that can bend between them. */
const SECTIONS = 7
/** How much of the whole height the door has. The rest is floor. */
const DOOR = 0.88
/** How wide the opening in the wall is, compared with the whole height. */
const GAP = 1.32
const OPENING = { duration: 900, easing: 'cubic-bezier(0.5, 0, 0.2, 1)', fill: 'forwards' } as const
/** The wall comes closer while it fades. */
const COMING_CLOSER = [
  { scale: 1, opacity: 1 },
  { scale: 1.12, opacity: 1, offset: 0.4 },
  { scale: 1.35, opacity: 0 },
]

type GarageDoorProps = {
  /** Without it, the door stays closed. With it, the door goes up at once, and then calls it. Pass the same function each time. */
  onOpened?: () => void
  /** Where it is, and how big. */
  className: string
}

/**
 * The garage door from outside, with one lamp above it. When it opens, its sections go up and bend away under the ceiling, and
 * the wall comes closer while it fades. So people go in.
 *
 * There are two pictures. One is the whole door, and each section shows its own strip of it. The other one is everything that
 * stays where it is: the lamp, the wall and the floor. Both depend only on the height. At the top it is dark, so that people can
 * read the header in front of it. The door never blocks a click.
 */
export function GarageDoor({ onOpened, className }: GarageDoorProps) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const [door, wall] = ref.current?.children ?? []
    if (!onOpened || !door || !wall) {
      return
    }
    const { clientWidth: width, clientHeight: height } = door
    const comesCloser = wall.animate(
      COMING_CLOSER.map(({ scale, ...step }) => ({ ...step, transform: `scale(${scale})` })),
      OPENING,
    )
    // While the wall fades, the door behind it is still only as wide as the opening.
    const staysInside = door.animate(
      COMING_CLOSER.map(({ scale, offset }) => ({ offset, clipPath: `inset(0 ${(width - GAP * height * scale) / 2}px)` })),
      OPENING,
    )
    const goesUp = Array.from(door.children, (section, index) => section.animate(wayOf(index, (height * DOOR) / SECTIONS), OPENING))
    comesCloser.onfinish = onOpened
    return () => [comesCloser, staysInside, ...goesUp].forEach((movement) => movement.cancel())
  }, [onOpened])

  return (
    <div ref={ref} aria-hidden="true" className={`pointer-events-none overflow-hidden ${className}`}>
      <div className="absolute inset-0 perspective-[1100px] perspective-origin-[50%_30%]">
        {Array.from({ length: SECTIONS }, (_, index) => (
          <div
            key={index}
            className="absolute inset-x-0 top-0 origin-top"
            style={{
              // One pixel more than its share, so that no light comes through between two sections.
              height: `calc(${(DOOR / SECTIONS) * 100}% + 1px)`,
              transform: `translateY(calc(${index} * (100% - 1px)))`,
              backgroundImage: `url(${doorPicture})`,
              backgroundRepeat: 'no-repeat',
              backgroundPosition: `50% ${(index / (SECTIONS - 1)) * 100}%`,
              backgroundSize: `auto calc((100% - 1px) * ${SECTIONS})`,
            }}
          />
        ))}
      </div>
      <div className="absolute inset-0 origin-[50%_70%]">
        <img src={wallPicture} alt="" className="absolute top-0 left-1/2 h-full max-w-none -translate-x-1/2" />
        <div className="absolute inset-x-0 top-0 h-18 bg-linear-to-b from-ground from-55% to-transparent" />
        {/* The light on the floor gets weaker and weaker to the lower edge, so the floor and the page are one room. */}
        <div className="absolute inset-0 bg-[linear-gradient(transparent_89%,96%,var(--color-ground))]" />
      </div>
    </div>
  )
}

/**
 * The way of one section. It goes straight up to the top edge. There its upper end goes back under the ceiling while its lower
 * end still comes up, and then it lies flat.
 */
function wayOf(index: number, height: number): Keyframe[] {
  const steps = 48

  return Array.from({ length: steps + 1 }, (_, step) => {
    // Where its two ends are, counted in sections from the top edge. Below zero they are under the ceiling.
    const upper = index - (step / steps) * SECTIONS
    const lower = upper + 1
    const [y, back] = [Math.max(upper, 0), Math.max(-upper, 0)]
    const [down, forward] = [Math.max(lower, 0) - y, back - Math.max(-lower, 0)]
    const bend = `rotateX(${Math.atan2(forward, down)}rad) scaleY(${Math.hypot(down, forward)})`
    return {
      transform: `translate3d(0, ${y * height}px, ${-back * height}px) ${bend}`,
      opacity: Math.min(1, (steps - step) / (steps * 0.2)),
    }
  })
}
