import { useState, type ReactNode } from 'react'
import { EMPTY_PLACE, MOTORCYCLE, NEAR, SCENE } from './measures'
import placeLow from './place-low.webp'
import placeOff from './place-off.webp'
import place from './place.webp'
import { metreOf, standing } from './standing'

type LitPlaceProps = {
  /** One of the app's own photos without a background, or a picture from `stills.ts`. Without one, the place is empty. */
  photo?: string
  /** Leave it empty when the name is already next to the picture. */
  alt?: string
  onError?: () => void
  /**
   * "on" waits for the photo. "low" is one that isn't chosen. "off" means that people can't use this motorcycle, and an empty dark
   * place is one where nothing is. "waiting" glows a little while something loads, and "failing" goes on again twice before it
   * stays off.
   */
  lamp?: 'on' | 'low' | 'off' | 'waiting' | 'failing'
  /** A lamp that warns has another colour. */
  tone?: 'warning' | 'danger'
  /** It has no card around it. So there is more floor in front of it, and its light ends softly in the dark of the page. */
  isScene?: boolean
  /** The size. The whole place always fits in, and a wide one has more dark on both sides. */
  className: string
  /** A few words on the wall, such as "No picture yet". A very small place hides them. */
  children?: ReactNode
}

const light = {
  on: '',
  low: 'opacity-0',
  off: 'opacity-0',
  waiting: 'opacity-10 animate-waiting',
  failing: 'opacity-0 animate-failing',
}
const colour = { warning: 'bg-warning', danger: 'bg-danger' }
const change = 'delay-[var(--wait,0ms)] duration-500'

/**
 * A motorcycle in its place in the garage. The place is a picture of the 3D garage, so its light is the same, and it needs no
 * graphics card. It has exactly the same measures as the 3D garage from near, so one can change into the other.
 *
 * In a list, `--wait` on each item lets the lamps go on one after the other. Inside a `group`, everything comes a little closer
 * under the mouse, so the motorcycle and its shadow stay on the turntable.
 */
export function LitPlace({ photo, alt = '', onError, lamp = 'on', tone, isScene = false, className, children }: LitPlaceProps) {
  const [arrived, setArrived] = useState<string>()
  const isHere = arrived === photo
  const view = isScene ? SCENE : NEAR
  const now = isHere || lamp === 'off' || lamp === 'failing' ? lamp : 'waiting'

  return (
    <div className={`@container-size relative overflow-hidden bg-ground ${isScene ? 'soft-edges' : ''} ${className}`}>
      <div
        style={metreOf(view)}
        className="absolute inset-0 transition-[scale] duration-500 ease-settle *:absolute *:max-w-none group-focus-within:scale-104 group-hover:scale-104"
      >
        <img src={placeOff} alt="" style={standing(EMPTY_PLACE, view)} />
        <img
          src={placeLow}
          alt=""
          style={standing(EMPTY_PLACE, view)}
          className={`transition-opacity ${change} ${now === 'low' || now === 'on' ? '' : 'opacity-0'}`}
        />
        <div style={standing(EMPTY_PLACE, view)} className={`isolate transition-opacity ${change} ${light[now]}`}>
          <img src={place} alt="" className="size-full" />
          {/* It is a part of the picture, so it keeps its colour in high contrast too. */}
          {tone ? <div className={`absolute inset-0 mix-blend-multiply forced-color-adjust-none ${colour[tone]}`} /> : null}
        </div>
        {photo ? (
          <img
            src={photo}
            alt={alt}
            loading="lazy"
            onLoad={() => setArrived(photo)}
            onError={onError}
            style={standing(MOTORCYCLE, view)}
            className={
              `transition-[opacity,filter] ease-settle ${change} ${isHere ? '' : 'opacity-0'} ` +
              `${now === 'off' ? 'brightness-45' : now === 'low' ? 'brightness-70' : ''}`
            }
          />
        ) : null}
        {children ? (
          <p
            style={{ bottom: `calc(var(--metre) * ${view.floor + 0.8})` }}
            className="left-1/2 hidden -translate-x-1/2 rounded-control bg-surface px-3 py-2 text-sm whitespace-nowrap text-muted @min-[14rem]:block"
          >
            {children}
          </p>
        ) : null}
      </div>
    </div>
  )
}
