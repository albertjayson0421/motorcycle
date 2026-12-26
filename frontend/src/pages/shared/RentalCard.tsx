import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Badge } from '../../components/ui/Badge'
import { motorcycleName } from '../../features/motorcycles/labels'
import { rentalBadge, type Rental } from '../../features/rentals/status'
import { useShop } from '../../features/shop/shop'
import { MotorcyclePicture } from './MotorcyclePicture'

type RentalCardProps = {
  rental: Rental
  /** Its place in the list, because the lamps go on one after the other. */
  index: number
  /** What people look for in this list, line by line: the client, the dates, or what it costs. */
  children: ReactNode
  /** The button for the next step. */
  action?: ReactNode
}

/** One rental in a list: the motorcycle in its place, and what matters about the rental. */
export function RentalCard({ rental, index, children, action }: RentalCardProps) {
  const { today } = useShop()
  const badge = rentalBadge(rental, today)
  const name = motorcycleName(rental.motorcycle)
  const isOver = rental.status === 'completed' || rental.status === 'cancelled'

  return (
    <li
      style={{ '--wait': `${index * 90}ms` }}
      className="group @container relative overflow-hidden rounded-panel bg-surface has-[h3_:focus-visible]:outline-3 has-[h3_:focus-visible]:outline-offset-3 has-[h3_:focus-visible]:outline-lamp"
    >
      {/* A wide card has everything in one row: the picture, the words and the button. In a narrower one, the dates would need two
          lines there. */}
      <div className="grid h-full grid-cols-[8.5rem_minmax(0,1fr)] grid-rows-[auto_1fr] @sm:grid-cols-[11rem_minmax(0,1fr)] @min-[35.5rem]:grid-cols-[11rem_minmax(0,1fr)_auto]">
        {/* The words decide how high the card is, and the picture fills what it gets. A name of two lines fits next to it, so cards
            side by side stay level. */}
        <div className="relative min-h-31.5 @min-[35.5rem]:row-span-2">
          <div className="absolute inset-0">
            <MotorcyclePicture url={rental.motorcycle.image_url} isOff={isOver} className="size-full" />
          </div>
        </div>
        <div className="flex flex-col px-4 py-3.5 @min-[35.5rem]:pr-2 @min-[35.5rem]:pb-0">
          <h3 className="text-[1.1875rem] text-balance wrap-anywhere">
            {/* The link covers the whole card. The button below lies on top of it. */}
            <Link
              to={`/rentals/${rental.id}`}
              aria-label={`Open rental ${rental.reference}, ${name}`}
              className="outline-hidden after:absolute after:inset-0 after:rounded-panel after:border after:border-transparent after:transition hover:after:border-control"
            >
              {name}
            </Link>
          </h3>
          {/* This stands at the lower edge of the picture. So in a row of cards it is level, also when one name needs two lines. */}
          <p className="mt-auto pt-0.5 pb-2.5 text-sm text-muted *:inline-block">
            <span>{rental.motorcycle.plate_number}</span> · <span>{rental.reference}</span>
          </p>
          <p>
            <Badge tone={badge.tone}>{badge.label}</Badge>
          </p>
        </div>
        <div className="grid content-start gap-0.5 px-4 pt-3 pb-4 @max-[35.5rem]:col-span-2 @min-[35.5rem]:col-start-2">{children}</div>
        {action && (
          <div className="relative col-span-2 px-4 pb-4 @min-[35.5rem]:col-span-1 @min-[35.5rem]:col-start-3 @min-[35.5rem]:row-span-2 @min-[35.5rem]:row-start-1 @min-[35.5rem]:self-center @min-[35.5rem]:pr-5 @min-[35.5rem]:pb-0 @min-[35.5rem]:pl-0">
            {action}
          </div>
        )}
      </div>
    </li>
  )
}
