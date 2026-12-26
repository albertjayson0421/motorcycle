import { useState } from 'react'
import { LitPlace } from '../../components/garage/LitPlace'
import { isCutOut } from '../../features/motorcycles/labels'

type MotorcyclePictureProps = {
  url: string | null
  /** Leave it empty when the name is already next to the picture. */
  alt?: string
  /** Nobody can rent this motorcycle, so its lamp is off. */
  isOff?: boolean
  /** It has no card around it, so its light ends softly in the dark of the page. */
  isScene?: boolean
  /** The size, for example `aspect-4/3 w-full`. */
  className?: string
  /** Only for a scene: the box for a picture from another site. That one has edges, so it can't lie under the words of the page. */
  photoClassName?: string
}

/** The app's own photos stand under a lamp in the garage. A picture from another site has a background, so it fills the place. */
export function MotorcyclePicture({
  url,
  alt = '',
  isOff = false,
  isScene,
  className = 'aspect-4/3 w-full',
  photoClassName = '',
}: MotorcyclePictureProps) {
  // An admin can mistype the address of a picture. A new address gets a new try.
  const [brokenUrl, setBrokenUrl] = useState<string | null>(null)
  const lamp = isOff ? 'off' : 'on'

  if (!url || url === brokenUrl) {
    return (
      <LitPlace lamp={lamp} isScene={isScene} className={className}>
        No picture yet
      </LitPlace>
    )
  }
  if (isCutOut(url)) {
    return <LitPlace photo={url} alt={alt} lamp={lamp} onError={() => setBrokenUrl(url)} isScene={isScene} className={className} />
  }
  const photo = { src: url, onError: () => setBrokenUrl(url) }
  return isScene ? (
    // It stands in the middle of its box, and nothing of it is cut off.
    <div className={`relative ${photoClassName}`}>
      <img {...photo} alt={alt} className={`absolute inset-0 m-auto max-h-full max-w-full rounded-card ${isOff ? 'brightness-45' : ''}`} />
    </div>
  ) : (
    <img {...photo} alt={alt} loading="lazy" className={`bg-raised object-cover ${isOff ? 'brightness-45' : ''} ${className}`} />
  )
}
