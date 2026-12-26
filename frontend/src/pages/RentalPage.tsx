import { useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import type { Schemas } from '../api/client'
import { Alert } from '../components/ui/Alert'
import { Badge } from '../components/ui/Badge'
import { Button, ButtonLink } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Dialog } from '../components/ui/Dialog'
import { Steps } from '../components/ui/Steps'
import { useToast } from '../components/ui/useToast'
import { isStaff, useUser } from '../features/auth/useSession'
import { motorcycleName } from '../features/motorcycles/labels'
import { days, rentalBadge, type Rental } from '../features/rentals/status'
import { useCancelRental, useRental } from '../features/rentals/useRentals'
import { useShop } from '../features/shop/shop'
import { formatDate } from '../lib/format'
import { Loaded } from './shared/Loaded'
import { MotorcyclePicture } from './shared/MotorcyclePicture'

/** One rental: what was booked, what it costs, and what was recorded at check-out and check-in. */
export function RentalPage() {
  const { id } = useParams()
  const rental = useRental(Number(id))

  return (
    <Loaded query={rental} look="page">
      {(data) => <Content rental={data} />}
    </Loaded>
  )
}

function Content({ rental }: { rental: Rental }) {
  const { today } = useShop()
  const staff = isStaff(useUser())
  const badge = rentalBadge(rental, today)
  const name = motorcycleName(rental.motorcycle)

  return (
    <>
      <title>{`Rental ${rental.reference} · Motorcycle Rental`}</title>
      {/* On wide screens, the title and the price stand on both sides of the motorcycle, and on others below it. */}
      <section aria-labelledby="title" className="scene page-columns gap-y-6 *:xl:row-start-1">
        <div className="scene max-xl:-mt-8">
          {/* It stays in its light until the rental is over. In a low window it is smaller, so that people see what is below it. */}
          <MotorcyclePicture
            url={rental.motorcycle.image_url}
            isOff={rental.status === 'completed' || rental.status === 'cancelled'}
            isScene
            className="h-75 max-h-[60svh] sm:h-100 xl:h-125 xl:max-h-[max(20rem,100svh-15.25rem)] min-[90rem]:h-145"
            // As high, but only as wide as the page, or as the room between the title and the price.
            photoClassName="mx-(--margin) h-75 max-h-[60svh] sm:h-100 xl:mx-auto xl:h-125 xl:max-h-[max(20rem,100svh-15.25rem)] xl:w-[calc(min(100%-2*var(--margin),83rem)-48rem)] min-[90rem]:h-145"
          />
        </div>
        <div className="relative grid grid-cols-1 items-start justify-between gap-x-10 gap-y-7 md:grid-cols-[minmax(0,1fr)_21.75rem] xl:grid-cols-[minmax(0,22rem)_21.75rem]">
          <div className="min-w-0">
            <h1 id="title" className={`text-balance wrap-anywhere ${name.length > 20 ? 'text-[1.75rem] sm:text-[2.125rem]' : 'text-[2rem] sm:text-[2.625rem]'}`}>
              {name}
            </h1>
            <p className="mt-3 text-muted">{rental.motorcycle.plate_number}</p>
            <p className="mt-3 text-[1.0625rem]">
              Rental {rental.reference}
              <br />
              {formatDate(rental.start_date)} to {formatDate(rental.end_date)}
            </p>
            <p className="mt-4">
              <Badge tone={badge.tone}>{badge.label}</Badge>
            </p>
          </div>
          <Price rental={rental} />
        </div>
      </section>

      {/* It lies over the shadow of the price, which would make its lamps darker. */}
      <div className="relative grid grid-cols-1 gap-8">
        <Way rental={rental} />
        {/* The same three columns as the steps above. */}
        {staff && (
          <dl className="grid gap-x-7 gap-y-5 border-t border-line pt-6 sm:grid-cols-3">
            <Fact label="Client">{rental.client.name}</Fact>
            <Fact label="Phone">
              <a href={`tel:${rental.client.phone.replaceAll(' ', '')}`} className="link">
                {rental.client.phone}
              </a>
            </Fact>
            <Fact label="Email">
              <a href={`mailto:${rental.client.email}`} className="link">
                {rental.client.email}
              </a>
            </Fact>
          </dl>
        )}
        <p>
          <Link to="/rentals" className="font-semibold link">
            {staff ? 'All rentals' : 'My rentals'}
          </Link>
        </p>
      </div>
    </>
  )
}

function Price({ rental }: { rental: Rental }) {
  const { money } = useShop()
  const totalLabel = { reserved: 'Total', active: 'Total so far', completed: 'Final price', cancelled: 'Nothing to pay' }[rental.status]
  const can = (action: Rental['allowed_actions'][number]) => rental.allowed_actions.includes(action)

  return (
    <Card>
      <h2 className="text-[1.375rem]">Price</h2>
      <dl className="mt-4 grid gap-3">
        <div className="flex justify-between gap-4">
          <dt>
            {days(rental.days)} at {money(rental.daily_rate)}
          </dt>
          <dd>{rental.status === 'cancelled' ? <s className="text-muted">{money(rental.base_amount)}</s> : money(rental.base_amount)}</dd>
        </div>
        {rental.late_days > 0 && (
          <div className="flex justify-between gap-4 text-danger">
            <dt>
              {days(rental.late_days)} late at {money(rental.daily_rate)}
            </dt>
            <dd>{money(rental.late_amount)}</dd>
          </div>
        )}
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 border-t border-line pt-3">
          <dt>{totalLabel}</dt>
          <dd className="wide ml-auto text-4xl">{money(rental.total_amount)}</dd>
        </div>
      </dl>
      {rental.allowed_actions.length > 0 && (
        <div className="mt-5 grid gap-3">
          {can('check_out') && (
            <ButtonLink to={`/rentals/${rental.id}/check-out`} size="lg" block>
              Check out
            </ButtonLink>
          )}
          {can('check_in') && (
            <ButtonLink to={`/rentals/${rental.id}/check-in`} size="lg" block>
              Check in
            </ButtonLink>
          )}
          {can('cancel') && <CancelButton rental={rental} />}
        </div>
      )}
    </Card>
  )
}

/** The way of the rental, with one lamp for each step. A late motorcycle turns the last one red. */
function Way({ rental }: { rental: Rental }) {
  const booked = {
    title: 'Booked',
    isOn: true,
    content: <When at={rental.created_at} by={rental.created_by.id === rental.client.id ? undefined : rental.created_by.name} />,
  }

  if (rental.cancelled_at) {
    return <Steps steps={[booked, { title: 'Cancelled', isOn: false, content: <When at={rental.cancelled_at} /> }]} />
  }
  return (
    <Steps
      steps={[
        booked,
        {
          title: 'Check-out',
          isOn: rental.check_out !== null,
          content: rental.check_out ? <Recorded handover={rental.check_out} /> : "The motorcycle hasn't left yet.",
        },
        rental.is_overdue
          ? {
              title: 'Check-in',
              isOn: true,
              tone: 'danger',
              content: `This motorcycle was due back on ${formatDate(rental.end_date)}. Each late day costs the same daily rate.`,
            }
          : {
              title: 'Check-in',
              isOn: rental.check_in !== null,
              content: rental.check_in ? (
                <Recorded handover={rental.check_in} startedAt={rental.check_out?.odometer_km} />
              ) : (
                "The motorcycle hasn't come back yet."
              ),
            },
      ]}
    />
  )
}

/** The person stands on the next line as a whole, and is not cut in two, when there is no room. */
function When({ at, by }: { at: string; by?: string }) {
  const { dateTime } = useShop()

  return (
    <>
      {dateTime(at)} {by && <span className="inline-block">by {by}</span>}
    </>
  )
}

type RecordedProps = {
  handover: Schemas['Handover']
  /** The odometer at check-out, to show the distance ridden. */
  startedAt?: number
}

function Recorded({ handover, startedAt }: RecordedProps) {
  return (
    <>
      <p>
        <When at={handover.recorded_at} by={handover.recorded_by.name} />
      </p>
      <p>
        {handover.odometer_km.toLocaleString('en')} km
        {startedAt !== undefined &&
          handover.odometer_km >= startedAt &&
          ` (${(handover.odometer_km - startedAt).toLocaleString('en')} km ridden)`}
        , {handover.fuel_percent}% fuel
      </p>
      {handover.notes && <p className="mt-2 text-muted">{handover.notes}</p>}
    </>
  )
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-1 text-[1.0625rem] font-semibold wrap-anywhere">{children}</dd>
    </div>
  )
}

function CancelButton({ rental }: { rental: Rental }) {
  const [isOpen, setOpen] = useState(false)
  const showToast = useToast()
  const cancel = useCancelRental(rental.id, () => {
    setOpen(false)
    showToast({ tone: 'success', text: `${rental.reference} is cancelled.` })
  })
  const close = () => {
    setOpen(false)
    cancel.reset()
  }

  return (
    <>
      <Button variant="secondary" block onClick={() => setOpen(true)}>
        Cancel reservation
      </Button>
      <Dialog
        open={isOpen}
        title="Cancel this reservation?"
        onClose={close}
        footer={
          <>
            <Button variant="secondary" onClick={close}>
              Keep it
            </Button>
            <Button variant="danger" loading={cancel.isPending} onClick={() => cancel.mutate()}>
              Cancel reservation
            </Button>
          </>
        }
      >
        <div className="grid gap-3">
          <p>
            Other people can then book the {motorcycleName(rental.motorcycle)} from {formatDate(rental.start_date)} to{' '}
            {formatDate(rental.end_date)}.
          </p>
          {cancel.isError && <Alert tone="danger" title={cancel.error.message} />}
        </div>
      </Dialog>
    </>
  )
}
