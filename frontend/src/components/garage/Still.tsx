import { useState } from 'react'
import { categories, type Category } from '../../features/motorcycles/labels'
import type { GarageProps } from './Garage'
import rowLow from './garage-low.webp'
import rowOff from './garage-off.webp'
import row from './garage.webp'
import { lampPower, type Free } from './lampPower'
import { LitPlace } from './LitPlace'
import { ROW, ROW_PICTURE, SPACING } from './measures'
import { metreOf, standing } from './standing'
import { modelPictures } from './stills'

/**
 * Pictures of the 3D garage. Everybody sees them until it is loaded, and who doesn't get it in 3D keeps them. The camera is the
 * same, so everything stands where it stands in 3D, and a lamp is on here if it is on there.
 */
export function Still({ free, selected, close = false, photo }: GarageProps) {
  if (close) {
    // Until the motorcycle is loaded, nobody knows which one it will be. Its lamp glows a little.
    return selected ? (
      <FromNear category={selected} free={free} photo={photo} />
    ) : (
      <LitPlace lamp="waiting" isScene className="size-full" />
    )
  }
  return <Row free={free} selected={selected} />
}

/** One motorcycle: its photo, or the 3D model where there is none. */
function FromNear({ category, free, photo }: { category: Category; free?: Free; photo?: string }) {
  const [missing, setMissing] = useState<string>()
  // When the file of a photo is missing, the model stands there instead, as in 3D.
  const picture = photo === undefined || photo === missing ? modelPictures[category] : photo

  return (
    <LitPlace
      photo={picture}
      onError={() => setMissing(photo)}
      lamp={lampPower(category, free) === 0 ? 'off' : 'on'}
      isScene
      className="size-full"
    />
  )
}

/** The whole row. */
function Row({ free, selected }: { free?: Free; selected?: Category }) {
  const [isHere, setHere] = useState(false)
  const powers = categories.map((category) => lampPower(category, free, selected))
  const place = standing(ROW_PICTURE, ROW)
  /** They cover the lit row where a lamp is low or off. */
  const darker = [
    { picture: rowLow, places: powers.map((power) => power > 0 && power < 1) },
    { picture: rowOff, places: powers.map((power) => power === 0) },
  ]

  return (
    <div className="@container-size size-full">
      <div style={metreOf(ROW)} className="*:absolute *:max-w-none">
        <img
          src={row}
          alt=""
          fetchPriority="high"
          onLoad={() => setHere(true)}
          style={place}
          className={isHere ? 'animate-lights' : 'opacity-0'}
        />
        {darker.map(({ picture, places }) =>
          places.includes(true) ? <img key={picture} src={picture} alt="" style={{ ...place, maskImage: only(places) }} /> : null,
        )}
      </div>
    </div>
  )
}

/** Shows only these places of the row, with soft edges at the posts between them. */
function only(places: boolean[]) {
  const atPost = (index: number) => ((0.2 + SPACING * index) / ROW.width) * 100
  const stops = places.flatMap((isShown, index) =>
    [atPost(index) + 2, atPost(index + 1) - 2].map((edge) => `${isShown ? 'black' : 'transparent'} ${edge}%`),
  )
  return `linear-gradient(to right, ${stops.join(', ')})`
}
