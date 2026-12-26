import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { GarageView } from '../components/garage/GarageView'
import { LitPlace } from '../components/garage/LitPlace'
import { ROW_FITS } from '../components/garage/measures'
import { modelPictures } from '../components/garage/stills'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Dot } from '../components/ui/Dot'
import { EmptyState } from '../components/ui/EmptyState'
import { Field, Input, Select } from '../components/ui/Field'
import { Pagination } from '../components/ui/Pagination'
import { isStaff, useUser } from '../features/auth/useSession'
import {
  categories,
  categoryLabels,
  motorcycleBadge,
  motorcycleName,
  statusLabels,
  type Category,
  type Motorcycle,
} from '../features/motorcycles/labels'
import { useCategories, type CategoryNumbers } from '../features/motorcycles/useCategories'
import { rentalDates, useMotorcycleList } from '../features/motorcycles/useMotorcycles'
import { days } from '../features/rentals/status'
import { useShop } from '../features/shop/shop'
import { formatDateRange, formatOptions } from '../lib/format'
import { useMediaQuery } from '../lib/useMediaQuery'
import { Loaded } from './shared/Loaded'
import { MotorcyclePicture } from './shared/MotorcyclePicture'

/** The garage and the list below it. Visitors and clients come here to find a motorcycle, and staff to look one up. */
export function MotorcyclesPage() {
  const { today } = useShop()
  const staff = isStaff(useUser())
  const { list, filters, setFilters, clearFilters, hasFilters, hasDates, detailUrl, setPage, problem } = useMotorcycleList()
  const dateProblem = problem('from') ?? problem('to')
  const dates = dateProblem ? null : rentalDates(filters.from, filters.to)
  const numbers = useCategories(dates)
  const selected = categories.find((category) => category === filters.category)
  const hidden = [filters.q, filters.max_rate, filters.sort, filters.status].filter(Boolean).length
  const rowFits = useMediaQuery(ROW_FITS)

  return (
    <>
      <title>Motorcycles · Motorcycle Rental</title>
      <section aria-labelledby="title" className="scene">
        <div className="page-columns relative z-1">
          <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-5 xl:flex-nowrap">
            <div>
              <h1 id="title" className="text-[clamp(2rem,4.2vw,3.75rem)]">
                {staff ? 'Motorcycles' : 'Find your motorcycle'}
              </h1>
              <p className="mt-2.5 text-muted lg:text-lg">Choose your dates to see what is free and what it costs.</p>
            </div>
            <search
              aria-label="Filter motorcycles"
              className="grid w-full grid-cols-[repeat(auto-fit,minmax(max(8.75rem,34%),1fr))] items-start gap-3 sm:max-w-136 sm:grid-cols-[1fr_1fr_auto]"
            >
              <Field label="Start date" error={problem('from')}>
                <Input type="date" min={today} value={filters.from} onChange={(event) => setFilters({ from: event.target.value })} />
              </Field>
              <Field label="Return date" error={problem('to')}>
                <Input
                  type="date"
                  min={filters.from || today}
                  value={filters.to}
                  onChange={(event) => setFilters({ to: event.target.value })}
                />
              </Field>
              <MoreFilters count={hidden}>
                <Field label="Search">
                  <Input
                    type="search"
                    placeholder={staff ? 'Brand, model or plate number' : 'Brand or model'}
                    value={filters.q}
                    onChange={(event) => setFilters({ q: event.target.value })}
                  />
                </Field>
                <Field label="Up to, per day" error={problem('max_rate')}>
                  <Input
                    inputMode="decimal"
                    placeholder="Any price"
                    value={filters.max_rate}
                    onChange={(event) => setFilters({ max_rate: event.target.value })}
                  />
                </Field>
                <Field label="Sort by">
                  <Select value={filters.sort} onChange={(event) => setFilters({ sort: event.target.value })}>
                    <option value="">Name</option>
                    <option value="daily_rate">Lowest price</option>
                    <option value="-daily_rate">Highest price</option>
                    <option value="-year">Newest</option>
                  </Select>
                </Field>
                {staff && (
                  <Field label="Status">
                    <Select value={filters.status} onChange={(event) => setFilters({ status: event.target.value })}>
                      <option value="">All</option>
                      {Object.entries(statusLabels).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </Select>
                  </Field>
                )}
              </MoreFilters>
            </search>
          </div>
        </div>
        {/* Each choice stands below its motorcycle, so the row and the choices share one box. On a laptop, the box is only so wide
            that people see the choices without scrolling. */}
        <div className="mx-auto w-full max-w-400 lg:max-w-[min(100rem,max(50rem,(100svh-15.75rem)*3.175))]">
          {/* A phone is too narrow for the row, so each choice there has its own small place. */}
          {rowFits && (
            <GarageView
              className="mt-3 aspect-[12.7/4] w-full xl:mt-0"
              free={hasDates ? Object.fromEntries(Object.entries(numbers).map(([category, { count }]) => [category, count])) : undefined}
              selected={selected}
              onSelect={(category) => setFilters({ category: category === selected ? '' : category })}
            />
          )}
          <TypeChoice
            numbers={numbers}
            hasDates={hasDates}
            hasPictures={!rowFits}
            selected={selected}
            onChange={(category) => setFilters({ category })}
          />
        </div>
      </section>

      {dateProblem ? (
        <EmptyState title="Please check your dates" look="words">
          {dateProblem}
        </EmptyState>
      ) : (
        <Loaded query={list} waiting={<WaitingPlaces />} look="words">
          {({ items, _meta: meta }) => (
            <div aria-busy={list.isPlaceholderData} className="grid gap-6 transition aria-busy:opacity-60">
              {/* When nothing is found, the words below say why. Then this line is only for screen readers, which hear every change of it. */}
              <div className={items.length === 0 ? 'sr-only' : 'flex min-h-11 flex-wrap items-center justify-between gap-x-6 gap-y-2'}>
                <output className="wide text-2xl text-balance">
                  {meta.totalCount === 1 ? '1 motorcycle' : `${meta.totalCount} motorcycles`}
                  {hasDates ? ' free on your dates' : ''}
                </output>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                  {hasDates && dates && items[0]?.quote && (
                    <p className="text-[0.9375rem] text-muted">
                      {days(items[0].quote.days)}, {formatDateRange(dates.from, dates.to)}
                    </p>
                  )}
                  {selected && items.length > 0 && (
                    <Button variant="secondary" onClick={() => setFilters({ category: '' })}>
                      All types
                    </Button>
                  )}
                  {hidden > 0 && items.length > 0 && (
                    <Button variant="secondary" onClick={clearFilters}>
                      Clear all filters
                    </Button>
                  )}
                </div>
              </div>
              {items.length === 0 ? (
                <EmptyState
                  look="words"
                  title={hasDates ? 'No motorcycles are free on these dates' : hasFilters ? 'No motorcycles match' : 'No motorcycles yet'}
                  action={
                    hasFilters && (
                      <Button variant="secondary" onClick={clearFilters}>
                        Clear all filters
                      </Button>
                    )
                  }
                >
                  {hasFilters && `You can ${whatToChange(filters, hasDates)}.`}
                </EmptyState>
              ) : (
                <>
                  <ul className="grid gap-5 sm:grid-cols-2 min-[70rem]:grid-cols-3 xl:gap-7">
                    {items.map((motorcycle, index) => (
                      <MotorcycleCard key={motorcycle.id} motorcycle={motorcycle} url={detailUrl(motorcycle.id)} index={index} />
                    ))}
                  </ul>
                  <Pagination page={meta.currentPage} pageCount={meta.pageCount} onChange={setPage} />
                </>
              )}
            </div>
          )}
        </Loaded>
      )}
    </>
  )
}

/** What people can do when nothing is found. It names only the filters that they use. */
function whatToChange({ q, category, max_rate, status }: Record<'q' | 'category' | 'max_rate' | 'status', string>, hasDates: boolean) {
  return formatOptions([
    ...(hasDates ? ['try other dates'] : []),
    ...(q ? ['check the spelling of your search'] : []),
    ...(max_rate ? ['allow a higher price'] : []),
    ...(category ? ['choose another type'] : []),
    ...(status ? ['choose another status'] : []),
  ])
}

/**
 * The filters that fewer people need. They lie over the garage, and close when people go on somewhere else. On a phone they stand
 * above the types and cover nothing, so they stay open there.
 */
function MoreFilters({ count, children }: { count: number; children: ReactNode }) {
  const [isOpen, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!isOpen) {
      return
    }
    const coversOthers = () => panelRef.current !== null && getComputedStyle(panelRef.current).position === 'absolute'
    const closeOutside = (event: Event) => !ref.current?.contains(event.target as Node) && coversOthers() && setOpen(false)
    const closeOnEscape = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('focusin', closeOutside)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('focusin', closeOutside)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [isOpen])

  return (
    <div ref={ref} className="max-sm:col-span-full max-sm:*:first:w-full sm:relative sm:pt-6.5 sm:*:first:min-h-13">
      <Button variant="secondary" aria-expanded={isOpen} aria-controls="more-filters" onClick={() => setOpen(!isOpen)}>
        More filters{count > 0 && ` (${count})`}
      </Button>
      <div
        ref={panelRef}
        id="more-filters"
        hidden={!isOpen}
        className="mt-3 animate-arrive rounded-panel border border-line bg-surface p-5 inset-shadow-lit sm:absolute sm:top-full sm:right-0 sm:z-10 sm:w-88 sm:shadow-panel"
      >
        <div className="grid gap-4">{children}</div>
      </div>
    </div>
  )
}

type TypeChoiceProps = {
  numbers: Partial<Record<Category, CategoryNumbers>>
  hasDates: boolean
  /** Each choice has its own small place in the garage. Without them, the choices stand below the motorcycles of the whole row. */
  hasPictures: boolean
  selected?: Category
  onChange: (category: Category) => void
}

/** One choice for each type of motorcycle, with how many are free, or what the cheapest one costs. */
function TypeChoice({ numbers, hasDates, hasPictures, selected, onChange }: TypeChoiceProps) {
  const { money } = useShop()
  const textOf = ({ count, from }: CategoryNumbers) =>
    count === 0 ? 'None free' : hasDates ? `${count} free` : from ? `From ${money(from)}` : ''

  return (
    <fieldset
      className={
        hasPictures ? 'mt-6 grid w-full grid-cols-2 gap-2 px-4 min-[22rem]:grid-cols-3' : 'grid w-full grid-cols-6 px-[1.575%]'
      }
    >
      <legend className="sr-only">Type of motorcycle</legend>
      {categories.map((category) => {
        const number = numbers[category]
        const isFree = number === undefined || number.count > 0
        return (
          <label
            key={category}
            className={
              'relative cursor-pointer border border-transparent transition hover:border-control has-checked:border-control ' +
              'has-focus-visible:outline-3 has-focus-visible:outline-lamp ' +
              // In high contrast, a transparent edge would show, and all six would look chosen.
              'forced-colors:border-[Canvas] forced-colors:has-checked:border-[CanvasText] ' +
              (hasPictures
                ? 'overflow-hidden rounded-card bg-surface has-checked:border-lamp'
                : 'flex min-h-11 items-center justify-center gap-x-2 justify-self-center rounded-full px-1.5 py-1.5 text-sm whitespace-nowrap ' +
                  'has-checked:bg-surface lg:px-4 lg:text-[0.9375rem]')
            }
          >
            <input
              type="radio"
              name="category"
              className="sr-only"
              checked={category === selected}
              onChange={() => onChange(category)}
            />
            {hasPictures && (
              <LitPlace
                photo={modelPictures[category]}
                lamp={!isFree ? 'off' : selected && category !== selected ? 'low' : 'on'}
                className="aspect-5/4 w-full"
              />
            )}
            <span className={hasPictures ? 'grid gap-0.5 px-1 pt-1 pb-2.5 text-center text-sm' : 'contents'}>
              {/* From tablets on, the name is on the wall of the garage. */}
              <span className={hasPictures ? 'font-semibold' : 'sr-only'}>{categoryLabels[category]} </span>
              <span className="flex min-h-lh items-center justify-center gap-1.5">
                {number && (
                  <>
                    {/* Next to a price on a phone, there is no room for it. */}
                    {(hasDates || !hasPictures) && (
                      <span className="flex sm:max-md:hidden">
                        <Dot tone={isFree ? 'success' : 'neutral'} />
                      </span>
                    )}
                    <span className={isFree && !hasPictures ? 'font-semibold' : 'text-muted'}>{textOf(number)}</span>
                  </>
                )}
              </span>
            </span>
          </label>
        )
      })}
    </fieldset>
  )
}

function MotorcycleCard({ motorcycle, url, index }: { motorcycle: Motorcycle; url: string; index: number }) {
  const { money } = useShop()
  const badge = motorcycleBadge(motorcycle)
  const { quote } = motorcycle
  const unit = quote ? `${days(quote.days)} at ${money(motorcycle.daily_rate)}` : 'per day'

  return (
    <li
      style={{ '--wait': `${index * 90}ms` }}
      className="group relative flex flex-col overflow-hidden rounded-card bg-surface has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-lamp"
    >
      <MotorcyclePicture url={motorcycle.image_url} isOff={motorcycle.status !== 'in_service'} />
      <div className="flex grow flex-col p-5 xl:px-6">
        <h2 className="mb-2 text-[1.3125rem] text-balance wrap-anywhere">
          {/* The link covers the whole card, so the card shows the focus. */}
          <Link
            to={url}
            className="outline-hidden after:absolute after:inset-0 after:rounded-card after:border after:border-transparent after:transition hover:after:border-control"
          >
            {motorcycleName(motorcycle)}
          </Link>
        </h2>
        {/* This stands at the lower edge. So in a row of cards everything is level, also when one name needs two lines.
            A wide card shows the price at the right, and a narrow one below everything else. */}
        <div className="@container mt-auto text-[0.9375rem]">
          <div className="flex flex-wrap items-baseline gap-x-2 @min-[18.75rem]:block">
            <div className="contents flex-wrap items-baseline justify-between gap-x-4 @min-[18.75rem]:flex">
              <p className="w-full text-muted @min-[18.75rem]:w-auto">
                {categoryLabels[motorcycle.category]} · {motorcycle.engine_cc} cc · {motorcycle.year}
              </p>
              <p className="wide order-2 mt-1 text-[1.4375rem] @min-[18.75rem]:mt-0 @min-[18.75rem]:ml-auto">
                {money(quote?.total_amount ?? motorcycle.daily_rate)}
                <span className="sr-only"> {unit}</span>
              </p>
            </div>
            <div className="contents items-baseline gap-x-4 @min-[18.75rem]:flex">
              {/* Only staff see the plate number, and next to it whether the motorcycle is out. */}
              {motorcycle.plate_number && (
                <p className="order-1 flex w-full flex-wrap items-baseline gap-x-4 @min-[18.75rem]:w-auto @min-[18.75rem]:flex-1">
                  <span className="text-muted">{motorcycle.plate_number}</span>
                  {badge && <Badge tone={badge.tone}>{badge.label}</Badge>}
                </p>
              )}
              <p
                aria-hidden="true"
                className={`order-3 text-muted @min-[18.75rem]:ml-auto @min-[18.75rem]:w-auto ${quote ? 'w-full' : ''}`}
              >
                {unit}
              </p>
            </div>
          </div>
        </div>
      </div>
    </li>
  )
}

/** While the first list is on its way, its places are there already, and their lamps glow a little. */
function WaitingPlaces() {
  return (
    <output className="grid gap-6">
      <span className="wide flex min-h-11 items-center text-2xl text-muted">Loading…</span>
      <span className="grid gap-5 sm:grid-cols-2 min-[70rem]:grid-cols-3 xl:gap-7">
        {Array.from({ length: 6 }, (_, index) => (
          <LitPlace key={index} lamp="waiting" className="aspect-4/3 w-full rounded-card" />
        ))}
      </span>
    </output>
  )
}
