import { useLocation, useParams } from 'react-router'
import type { Schemas } from '../api/client'
import { GarageView } from '../components/garage/GarageView'
import { Alert } from '../components/ui/Alert'
import { Badge } from '../components/ui/Badge'
import { Button, ButtonLink } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Field, Input } from '../components/ui/Field'
import { signInUrl } from '../features/auth/signInUrl'
import { isStaff, useUser } from '../features/auth/useSession'
import { categoryLabels, isCutOut, motorcycleBadge, motorcycleName, type Motorcycle } from '../features/motorcycles/labels'
import { nextDays } from '../features/motorcycles/nextDays'
import { useKnownMotorcycle, useMotorcycle } from '../features/motorcycles/useMotorcycles'
import { days } from '../features/rentals/status'
import { useBooking } from '../features/rentals/useBooking'
import { useShop } from '../features/shop/shop'
import { formatDate } from '../lib/format'
import { ClientPicker } from './shared/ClientPicker'
import { Loaded } from './shared/Loaded'
import { MotorcyclePicture } from './shared/MotorcyclePicture'

type MotorcycleDetail = Schemas['MotorcycleDetail']

/** One motorcycle: what it is, when it is free, and booking it. */
export function MotorcyclePage() {
  const id = Number(useParams().id)
  const motorcycle = useMotorcycle(id)
  const known = useKnownMotorcycle(id)

  if (motorcycle.isError && !motorcycle.data) {
    return (
      <Loaded query={motorcycle} look="page">
        {() => null}
      </Loaded>
    )
  }

  // The garage doesn't wait for the details. So people who come from the list see the camera drive to their motorcycle at once.
  const shown = motorcycle.data ?? known
  return (
    <>
      {/* On wide screens, the motorcycle stands in the middle of all the room beside the booking panel. */}
      <section aria-labelledby="title" className="scene page-columns gap-y-6 lg:grid-rows-[auto_1fr] lg:gap-y-3">
        <div className="lg:row-start-1 lg:mr-105 lg:pr-8">{shown && <Title motorcycle={shown} />}</div>
        {/* It goes under the panel to the right edge of the window, and as far out of the window on the left. */}
        <div className="scene lg:row-start-2 lg:-ml-105">
          <GarageView
            className="h-[min(107.5vw,36rem,max(20rem,100svh-4rem))] lg:h-[max(26rem,min(42rem,100svh-10.25rem,(100vw-29rem)*1.07))]"
            close
            selected={shown?.category}
            free={shown && shown.status !== 'in_service' ? { [shown.category]: 0 } : undefined}
            photo={shown && isCutOut(shown.image_url) ? shown.image_url : undefined}
          />
        </div>
        <div className="relative w-full lg:row-span-2 lg:row-start-1 lg:w-105 lg:justify-self-end">
          <Loaded query={motorcycle}>{(data) => <BookingPanel motorcycle={data} />}</Loaded>
        </div>
      </section>
      {motorcycle.data && (
        // It lies over the shadow of the booking panel, which would make its words darker.
        <div className="relative grid gap-x-18 gap-y-12 pt-2 lg:grid-cols-2">
          <About motorcycle={motorcycle.data} />
          <FreeDays motorcycle={motorcycle.data} />
        </div>
      )}
    </>
  )
}

/** A longer name is smaller, so that it stays above the motorcycle. */
function titleSize(name: string) {
  if (name.length > 40) {
    return 'text-[clamp(1.5rem,2.3vw,2rem)]'
  }
  return name.length > 20 ? 'text-[clamp(2rem,3.2vw,2.875rem)]' : 'text-[clamp(2rem,3.75vw,3.375rem)]'
}

/** The name on the wall of the garage. */
function Title({ motorcycle }: { motorcycle: Motorcycle }) {
  const name = motorcycleName(motorcycle)
  const badge = motorcycleBadge(motorcycle)

  return (
    <>
      <title>{`${name} · Motorcycle Rental`}</title>
      <h1 id="title" className={`text-balance wrap-anywhere ${titleSize(name)}`}>
        {name}
      </h1>
      {(badge || motorcycle.plate_number) && (
        <p className="mt-3 flex flex-wrap items-baseline gap-x-5 gap-y-1 font-semibold">
          {motorcycle.plate_number}
          {badge && <Badge tone={badge.tone}>{badge.label}</Badge>}
        </p>
      )}
    </>
  )
}

function BookingPanel({ motorcycle }: { motorcycle: MotorcycleDetail }) {
  const { today, money } = useShop()
  const user = useUser()
  const location = useLocation()
  const { from, to, setDates, quote, quoteError, isPricing, fromProblem, toProblem, client, setClient, form } = useBooking(motorcycle.id)

  if (motorcycle.status !== 'in_service') {
    return (
      <Alert tone="warning" title={motorcycle.status === 'retired' ? 'This motorcycle is retired' : 'This motorcycle is in maintenance'}>
        Nobody can book it{motorcycle.status === 'retired' ? '' : ' until it is ready again'}.
      </Alert>
    )
  }

  const perDay = money(motorcycle.daily_rate)
  return (
    <Card>
      <form {...form.props} className="grid gap-5">
        <h2 className="text-[1.375rem]">Book this motorcycle</h2>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(8.75rem,1fr))] items-start gap-3">
          <Field label="Start date" error={fromProblem}>
            <Input type="date" min={today} value={from} onChange={(event) => setDates({ from: event.target.value })} />
          </Field>
          <Field label="Return date" error={toProblem}>
            <Input type="date" min={from || today} value={to} onChange={(event) => setDates({ to: event.target.value })} />
          </Field>
        </div>

        <div aria-live="polite" className="grid gap-3 border-t border-line pt-4">
          {!isPricing && quoteError && <Alert tone="danger" title={quoteError} />}
          {!isPricing && quote && !quote.is_available && (
            <Alert tone="warning" title="It isn't free on all of these dates">
              See below when it is free, and choose other dates.
            </Alert>
          )}
          {isPricing || quote?.is_available || (!quote && !quoteError) ? (
            <p className="flex min-h-11 flex-wrap items-baseline justify-between gap-x-4">
              <span className="text-muted">{isPricing ? 'Updating price…' : quote ? `${days(quote.days)} at ${perDay}` : 'Per day'}</span>
              {/* While a new price is on its way, there is none. Nobody should read an old one. */}
              {!isPricing && <span className="wide ml-auto text-[2.125rem] sm:text-[2.5rem]">{quote ? money(quote.total_amount) : perDay}</span>}
            </p>
          ) : null}
          {!isPricing && !quote && !quoteError && !fromProblem && !toProblem && (
            <p className="text-[0.9375rem] text-muted">Choose both dates to see what it costs.</p>
          )}
        </div>

        {isStaff(user) && <ClientPicker client={client} onChange={setClient} problem={form.problem('client_id')} />}
        {/* Once the price says that the dates are gone, a second message would only repeat it. */}
        {form.message && quote?.is_available !== false && <Alert tone="danger" title={form.message} />}

        {user ? (
          <Button type="submit" size="lg" block loading={form.isSending} disabled={!quote?.is_available}>
            Book
          </Button>
        ) : (
          <ButtonLink to={signInUrl(location)} size="lg" block>
            Sign in to book
          </ButtonLink>
        )}
        <p className="text-sm text-muted">
          {isStaff(user) ? 'The client pays when the motorcycle comes back.' : 'You pay at the shop when you bring it back.'} Each late day costs
          the same daily rate.
        </p>
      </form>
    </Card>
  )
}

function About({ motorcycle }: { motorcycle: MotorcycleDetail }) {
  const { image_url: picture } = motorcycle
  const facts = [
    { label: 'Category', value: categoryLabels[motorcycle.category] },
    { label: 'Engine', value: `${motorcycle.engine_cc} cc` },
    { label: 'Year', value: motorcycle.year },
    { label: 'Odometer', value: `${motorcycle.odometer_km.toLocaleString('en')} km` },
  ]

  return (
    <section className="@container">
      <h2 className="text-2xl">About this motorcycle</h2>
      {motorcycle.description && <p className="mt-3.5 max-w-prose text-[1.0625rem]">{motorcycle.description}</p>}
      <dl className="mt-6 grid grid-cols-2 gap-y-5 @lg:grid-cols-[repeat(4,auto)]">
        {facts.map((fact) => (
          <div
            key={fact.label}
            className="border-l border-line py-1 pr-2 pl-5 first:border-0 first:pl-0 @max-lg:odd:border-0 @max-lg:odd:pl-0"
          >
            <dt className="text-muted">{fact.label}</dt>
            <dd className="wide mt-1 text-xl sm:text-[1.375rem]">{fact.value}</dd>
          </div>
        ))}
      </dl>
      {/* The garage can only show photos without a background. An admin's own photo has one, so it stands here. */}
      {picture && !isCutOut(picture) && (
        <div className="mt-8 overflow-hidden rounded-card">
          <MotorcyclePicture url={picture} alt={motorcycleName(motorcycle)} />
        </div>
      )}
    </section>
  )
}

/** A day that is free, and one that isn't. */
const dayLooks = {
  free: 'bg-linear-to-b from-[#fff3dd] via-lamp via-40% to-[#d9b988] shadow-[0_0_12px_rgb(255_217_160/0.25)]',
  taken: 'bg-unlit',
}

/** The next month, with one lamp for each day. As everywhere, a lamp that is on means that people can have it. */
function FreeDays({ motorcycle }: { motorcycle: MotorcycleDetail }) {
  const { today } = useShop()
  const ranges = motorcycle.booked_ranges
  const isInService = motorcycle.status === 'in_service'
  const next = nextDays(ranges, today)

  return (
    <section>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <h2 className="text-2xl">When it is free</h2>
        {isInService && next.some((day) => day.isTaken) && (
          <p aria-hidden="true" className="flex gap-x-5 text-sm text-muted">
            {(['free', 'taken'] as const).map((look) => (
              <span key={look} className="flex items-center gap-x-2">
                <span className={`h-3.5 w-2.5 rounded-[3px] ${dayLooks[look]}`} />
                {look === 'free' ? 'Free' : 'Taken'}
              </span>
            ))}
          </p>
        )}
      </div>
      {/* The words on the page say the same. */}
      <div aria-hidden="true" className="mt-5 grid grid-cols-31 gap-0.5 sm:gap-1.25">
        {next.map(({ date, isTaken }, index) => (
          <span
            key={date}
            title={formatDate(date)}
            style={{ '--wait': `${index * 14}ms` }}
            className={`h-6.5 rounded-[3px] ${isTaken || !isInService ? dayLooks.taken : `animate-appear ${dayLooks.free}`}`}
          />
        ))}
      </div>
      <p aria-hidden="true" className="mt-2 flex justify-between text-sm text-muted">
        <span>Today, {formatDate(today)}</span>
        <span>{formatDate(next.at(-1)?.date ?? today)}</span>
      </p>
      {ranges.length === 0 ? (
        <p className="mt-4">{isInService ? 'It is free from today on.' : `Nobody can book it while it is ${motorcycle.status === 'retired' ? 'retired' : 'in maintenance'}.`}</p>
      ) : (
        <>
          <ul className="mt-4 grid gap-0.5">
            {ranges.map((range) => (
              <li key={range.from}>
                Taken from {formatDate(range.from)} to {formatDate(range.to)}
              </li>
            ))}
          </ul>
          <p className="mt-2.5 text-sm text-muted">It can go out again on the day it comes back.</p>
        </>
      )}
    </section>
  )
}
