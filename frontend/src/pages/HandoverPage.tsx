import { useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { Alert } from '../components/ui/Alert'
import { Button, ButtonLink } from '../components/ui/Button'
import { EmptyState } from '../components/ui/EmptyState'
import { Field, Textarea } from '../components/ui/Field'
import { FuelGauge } from '../components/ui/FuelGauge'
import { Odometer } from '../components/ui/Odometer'
import { motorcycleName } from '../features/motorcycles/labels'
import { days, type Rental } from '../features/rentals/status'
import { fuelLevels, useHandover } from '../features/rentals/useHandover'
import { useRental } from '../features/rentals/useRentals'
import { useShop } from '../features/shop/shop'
import { formatDate } from '../lib/format'
import { Loaded } from './shared/Loaded'
import { MotorcyclePicture } from './shared/MotorcyclePicture'

type Action = 'check_out' | 'check_in'

const words = {
  check_out: { title: 'Check out', notAllowed: "This motorcycle can't be checked out now" },
  check_in: { title: 'Check in', notAllowed: "This motorcycle can't be checked in now" },
}

/** Used next to the motorcycle, with a phone in one hand: a number, one tap on the fuel gauge, and done. */
export function HandoverPage({ action }: { action: Action }) {
  const { id } = useParams()
  const rental = useRental(Number(id))

  return (
    <Loaded query={rental} look="page">
      {(data) =>
        data.allowed_actions.includes(action) ? (
          <Content rental={data} action={action} />
        ) : (
          <>
            <title>{`${words[action].notAllowed} · Motorcycle Rental`}</title>
            <EmptyState
              look="page"
              title={words[action].notAllowed}
              action={<ButtonLink to={`/rentals/${data.id}`}>Open the rental</ButtonLink>}
            >
              The rental shows what happened and what you can do next.
            </EmptyState>
          </>
        )
      }
    </Loaded>
  )
}

function Content({ rental, action }: { rental: Rental; action: Action }) {
  const { form, odometer, setOdometer, hasReading, fuel, setFuel, lastReading, distance, isStillOut, isInMaintenance } = useHandover(
    rental,
    action,
  )
  const [hasNotes, setHasNotes] = useState(false)
  const { title } = words[action]

  return (
    <div className="-mt-8 grid grid-cols-1 items-start gap-x-16 gap-y-6 lg:mt-0 lg:grid-cols-[minmax(0,1fr)_25rem]">
      <title>{`${title} ${rental.reference} · Motorcycle Rental`}</title>
      <div className="grid gap-5">
        {/* On wide screens, it goes out of its column to the edge of the window, and as far under the form. So all of its light is there.
            In a low window it is smaller, so that people see the title below it. */}
        <div className="-mx-(--margin) h-64 max-h-[60svh] sm:h-84 lg:relative lg:mx-0 lg:aspect-8/5 lg:h-auto lg:max-h-[calc(100svh-12.5rem)] lg:w-full">
          <MotorcyclePicture
            url={rental.motorcycle.image_url}
            isScene
            className="h-full lg:absolute lg:inset-x-[min(-1*var(--margin),(83rem-100vw)/2)]"
            photoClassName="mx-(--margin) h-full lg:mx-0"
          />
        </div>
        <header>
          <h1 className="text-[1.6875rem] text-balance wrap-anywhere sm:text-4xl">{`${title}: ${motorcycleName(rental.motorcycle)}`}</h1>
          <p className="mt-2 text-muted">
            {rental.motorcycle.plate_number} · {rental.client.name}
          </p>
        </header>
        {isStillOut && (
          <Alert tone="warning" title="This motorcycle is still out with another client">
            Check it in first.{' '}
            <Link to={`/desk?q=${rental.motorcycle.plate_number}`} className="font-semibold underline decoration-1 underline-offset-4">
              Find that rental
            </Link>
          </Alert>
        )}
        {isInMaintenance && (
          <Alert tone="warning" title="This motorcycle is in maintenance">
            An admin has to put it back in service before it can leave.
          </Alert>
        )}
        <Facts rental={rental} />
      </div>

      <form {...form.props} className="relative grid gap-5">
        {/* It looks like the instruments of a motorcycle. A small lamp goes on for each thing that is filled in. */}
        <div className="grid gap-6 rounded-[1.625rem] border border-line bg-[radial-gradient(120%_90%_at_50%_0,#25292d,#15181a_60%)] px-5 pt-5 pb-6 shadow-panel inset-shadow-[0_2px_0_rgb(255_255_255/0.08)]">
          <div aria-hidden="true" className="grid grid-cols-3">
            <Tell label="Odometer" isOn={hasReading} hasProblem={Boolean(form.problem('odometer_km'))} />
            <Tell label="Fuel" isOn={fuel !== null} hasProblem={Boolean(form.problem('fuel_percent'))} />
            <Tell label="Condition" isOn={hasNotes} hasProblem={Boolean(form.problem('notes'))} />
          </div>
          <Field
            label="Odometer (km)"
            hint={
              // Its space is always there, on a very narrow phone for two lines. So nothing below it moves while somebody types.
              <span className="flex min-h-lh flex-wrap content-start justify-between gap-x-4 max-[22rem]:min-h-[2lh]">
                {lastReading !== undefined && <span>Last reading: {lastReading.toLocaleString('en')} km</span>}{' '}
                {distance !== undefined && distance > 0 && (
                  <span className="font-semibold text-ink">{distance.toLocaleString('en')} km more</span>
                )}
              </span>
            }
            error={form.problem('odometer_km')}
          >
            <Odometer value={odometer} onChange={setOdometer} />
          </Field>
          <FuelGauge legend="Fuel" levels={fuelLevels} value={fuel} onChange={setFuel} error={form.problem('fuel_percent')} />
          <Field label="Condition" optional error={form.problem('notes')}>
            <Textarea
              name="notes"
              rows={2}
              placeholder="Scratches, dents, missing parts."
              onChange={(event) => setHasNotes(event.target.value.trim() !== '')}
            />
          </Field>
        </div>
        {form.message && <Alert tone="danger" title={form.message} />}
        <Button type="submit" size="lg" block loading={form.isSending}>
          {title}
        </Button>
      </form>
    </div>
  )
}

/** What an agent has to tell the client: when to bring it back and what it costs. At check-in, also how it left. */
function Facts({ rental }: { rental: Rental }) {
  const { money } = useShop()
  const { check_out: left } = rental

  return (
    <dl className="grid grid-cols-2 gap-5 border-t border-line pt-5 sm:grid-cols-3 max-sm:*:last:odd:col-span-2">
      <Fact label={rental.is_overdue ? 'Was due back' : 'Due back'} value={formatDate(rental.end_date)}>
        {rental.late_days > 0 ? <span className="text-danger">{days(rental.late_days)} late</span> : `${days(rental.days)} booked`}
      </Fact>
      <Fact label={left ? 'To pay' : 'To pay on return'} value={money(rental.total_amount)}>
        {days(rental.days + rental.late_days)} at {money(rental.daily_rate)}
      </Fact>
      {left && (
        <Fact label="It left with" value={`${left.fuel_percent}% fuel`}>
          {left.notes ?? (
            <>
              No notes were made at <span className="whitespace-nowrap">check-out</span>.
            </>
          )}
        </Fact>
      )}
    </dl>
  )
}

function Fact({ label, value, children }: { label: string; value: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-sm text-muted">{label}</dt>
      <dd>
        <span className="wide mt-1 mb-0.5 block text-xl sm:text-2xl">{value}</span>
        <span className="wrap-anywhere">{children}</span>
      </dd>
    </div>
  )
}

/** One of the small lamps at the top. The fields below say the same in words. */
function Tell({ label, isOn, hasProblem }: { label: string; isOn: boolean; hasProblem: boolean }) {
  const color = hasProblem ? 'text-danger' : 'text-success'

  return (
    <span className={`grid justify-items-center gap-2 text-[0.8125rem] font-semibold transition ${isOn || hasProblem ? '' : 'text-muted'}`}>
      <span className={`size-3.25 rounded-full transition duration-500 ${isOn || hasProblem ? `bg-current shadow-dot ${color}` : 'bg-unlit'}`} />
      {label}
    </span>
  )
}
