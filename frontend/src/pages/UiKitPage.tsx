import { useCallback, useState, type ReactNode } from 'react'
import { GarageDoor } from '../components/garage/GarageDoor'
import { GarageView } from '../components/garage/GarageView'
import { LitPlace } from '../components/garage/LitPlace'
import { Alert } from '../components/ui/Alert'
import { Badge } from '../components/ui/Badge'
import { Button, ButtonLink } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { ChoiceGroup } from '../components/ui/ChoiceGroup'
import { DataTable, type Column } from '../components/ui/DataTable'
import { Dialog } from '../components/ui/Dialog'
import { EmptyState } from '../components/ui/EmptyState'
import { ErrorState } from '../components/ui/ErrorState'
import { Field, Input, Select, Textarea } from '../components/ui/Field'
import { FuelGauge } from '../components/ui/FuelGauge'
import { Lamp } from '../components/ui/Lamp'
import { Loading } from '../components/ui/Loading'
import { Odometer } from '../components/ui/Odometer'
import { PageHeader } from '../components/ui/PageHeader'
import { Pagination } from '../components/ui/Pagination'
import { StatTile } from '../components/ui/StatTile'
import { Steps } from '../components/ui/Steps'
import { useToast } from '../components/ui/useToast'
import { categories, categoryLabels, type Category } from '../features/motorcycles/labels'
import { fuelLevels } from '../features/rentals/useHandover'

type SampleRental = {
  reference: string
  motorcycle: string
  client: string
  status: ReactNode
  total: string
}

const sampleRentals: SampleRental[] = [
  { reference: 'R-7K3M9Q', motorcycle: 'Honda CB500X', client: 'Daniel Ong', status: <Badge tone="success">Reserved</Badge>, total: '$260.00' },
  { reference: 'R-4T8WXA', motorcycle: 'KTM 390 Duke', client: 'Priya Nair', status: <Badge tone="danger">Overdue</Badge>, total: '$288.00' },
  {
    reference: 'R-9PCH2D',
    motorcycle: 'Triumph Street Triple 765 R',
    client: 'Maximiliana Featherstonehaugh-Cholmondeley',
    status: <Badge>Completed</Badge>,
    total: '$12,450.00',
  },
]

const columns: Column<SampleRental>[] = [
  { header: 'Reference', cell: (rental) => rental.reference },
  { header: 'Motorcycle', cell: (rental) => rental.motorcycle },
  { header: 'Client', cell: (rental) => rental.client },
  { header: 'Status', cell: (rental) => rental.status },
  { header: 'Total', cell: (rental) => rental.total, align: 'right' },
]

const statuses = [
  { value: 'reserved', label: 'Reserved' },
  { value: 'active', label: 'Active' },
  { value: 'completed', label: 'Completed' },
]

const pictures = Object.keys(import.meta.glob('../../public/images/motorcycles/*.webp')).map((path) => path.split('/').pop() ?? '')

/** Every shared component in every state, on one page. Only available in development. */
export function UiKitPage() {
  const [fuel, setFuel] = useState<number | null>(75)
  const [odometer, setOdometer] = useState('8465')
  const [status, setStatus] = useState<string>('active')
  const [page, setPage] = useState(2)
  const [dialogOpen, setDialogOpen] = useState(false)
  const showToast = useToast()

  return (
    <>
      <title>UI kit · Motorcycle Rental</title>
      <PageHeader
        title="UI kit"
        description="Every shared component in every state, with long text to test the layout."
        actions={<Button variant="secondary">Page action</Button>}
      />

      <Section title="Garage in 3D">
        <GarageSample />
      </Section>

      <Section title="Lit places">
        <ul className="group grid gap-5 *:overflow-hidden *:rounded-card sm:grid-cols-2 lg:grid-cols-4">
          <li>
            <LitPlace photo="/images/motorcycles/honda-cb500x.webp" className="aspect-4/3 w-full" />
          </li>
          <li>
            <LitPlace photo="/images/motorcycles/honda-cb500x.webp" lamp="low" className="aspect-4/3 w-full" />
          </li>
          <li>
            <LitPlace photo="/images/motorcycles/honda-cb500x.webp" lamp="off" className="aspect-4/3 w-full" />
          </li>
          <li>
            <LitPlace className="aspect-4/3 w-full">No picture yet</LitPlace>
          </li>
          <li>
            <LitPlace lamp="off" className="aspect-4/3 w-full" />
          </li>
          <li>
            <LitPlace tone="warning" className="aspect-4/3 w-full" />
          </li>
          <li>
            <LitPlace tone="danger" className="aspect-4/3 w-full" />
          </li>
          <li>
            <LitPlace lamp="waiting" className="aspect-4/3 w-full" />
          </li>
        </ul>
        <LitPlace photo="/images/motorcycles/honda-cb500x.webp" isScene className="h-100 w-full" />
      </Section>

      <Section title="Garage door">
        <DoorSample />
      </Section>

      <Section title="Buttons">
        <div className="flex flex-wrap items-center gap-3">
          <Button>Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="danger">Danger</Button>
          <Button loading>Saving</Button>
          <Button disabled>Disabled</Button>
          <ButtonLink to="/" variant="secondary">
            A link
          </ButtonLink>
          <Button size="lg">Large, for the main action</Button>
        </div>
      </Section>

      <Section title="Status, always with words">
        <div className="flex flex-wrap gap-x-7 gap-y-2">
          <Badge>Completed</Badge>
          <Badge tone="success">Reserved</Badge>
          <Badge tone="info">Active</Badge>
          <Badge tone="warning">Due back today</Badge>
          <Badge tone="danger">2 days overdue</Badge>
        </div>
      </Section>

      <Section title="Lamps">
        <div className="grid grid-cols-5 gap-5">
          <Lamp />
          <Lamp isOn={false} />
          <Lamp tone="success" />
          <Lamp tone="warning" />
          <Lamp tone="danger" />
        </div>
      </Section>

      <Section title="The way of a rental">
        <Steps
          steps={[
            { title: 'Booked', isOn: true, content: '22 Dec 2026, 09:30' },
            { title: 'Check-out', isOn: false, content: "The motorcycle hasn't left yet." },
            { title: 'Check-in', isOn: true, tone: 'danger', content: 'This motorcycle was due back on 22 Dec 2026.' },
          ]}
        />
      </Section>

      <Section title="Form fields">
        <Card>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Plate number">
              <Input placeholder="MR-1001" />
            </Field>
            <Field label="Category">
              <Select>
                <option>Scooter</option>
                <option>Adventure</option>
              </Select>
            </Field>
            <Field label="Return date" error="The return date must be after the start date.">
              <Input type="date" defaultValue="2026-12-24" />
            </Field>
            <Field label="Daily rate (USD)" hint="A new rate only counts for new bookings.">
              <Input inputMode="decimal" defaultValue="65.00" />
            </Field>
            <Field label="Email">
              <Input type="email" defaultValue="daniel@example.com" disabled />
            </Field>
            <Field label="Condition" optional>
              <Textarea placeholder="Scratches, dents, missing parts." />
            </Field>
            <ChoiceGroup legend="Status" options={statuses} value={status} onChange={setStatus} />
            <ChoiceGroup legend="Status, not chosen" options={statuses} value={null} onChange={setStatus} error="Choose a status." />
          </div>
        </Card>
      </Section>

      <Section title="Instruments">
        <div className="grid max-w-3xl gap-8 sm:grid-cols-2">
          <div className="grid content-start gap-6">
            <Field label="Odometer (km)" hint="Last reading: 8,420 km">
              <Odometer value={odometer} onChange={setOdometer} />
            </Field>
            <Field label="Not a number" error="Enter whole kilometres, such as 12180.">
              <Odometer value="12180.5" onChange={setOdometer} />
            </Field>
          </div>
          <FuelGauge legend="Fuel" levels={fuelLevels} value={fuel} onChange={setFuel} />
          <div />
          <FuelGauge legend="Fuel, not chosen" levels={fuelLevels} value={null} onChange={setFuel} error="Choose the fuel level." />
        </div>
      </Section>

      <Section title="Numbers">
        <div className="grid gap-x-6 max-md:gap-y-6 md:grid-cols-[1fr_1fr_1fr_minmax(max-content,1.15fr)]">
          <StatTile label="Out now" value={3} tone="info" hint="Motorcycles with clients" />
          <StatTile label="Due back today" value={1} tone="warning" hint="Still out, and expected today" />
          <StatTile label="Overdue" value={1} tone="danger" hint="Should be back already" isLink />
          <StatTile label="Revenue in December" value="$12,450.00" hint="Rentals that came back" />
        </div>
      </Section>

      <Section title="Table (cards on phones and tablets)">
        <DataTable
          caption="Sample rentals"
          columns={columns}
          rows={sampleRentals}
          rowKey={(rental) => rental.reference}
          actions={() => <Button variant="secondary">Open</Button>}
        />
        <Pagination page={page} pageCount={5} onChange={setPage} />
      </Section>

      <Section title="Messages">
        <Alert title="The rental was checked in">The final price is $290.00, including two late days.</Alert>
        <Alert tone="success" title="Your motorcycle is booked" />
        <Alert tone="warning" title="This motorcycle is due back today" />
        <Alert tone="danger" title="This motorcycle is already booked">
          Choose other dates or another motorcycle.
        </Alert>
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={() => setDialogOpen(true)}>
            Open a dialog
          </Button>
          <Button variant="secondary" onClick={() => showToast({ tone: 'success', text: 'Changes saved.' })}>
            Show a toast
          </Button>
          <Button variant="secondary" onClick={() => showToast({ tone: 'danger', text: "The changes weren't saved." })}>
            Show an error toast
          </Button>
        </div>
        <Dialog
          open={dialogOpen}
          title="Cancel this reservation?"
          onClose={() => setDialogOpen(false)}
          footer={
            <>
              <Button variant="secondary" onClick={() => setDialogOpen(false)}>
                Keep it
              </Button>
              <Button variant="danger" onClick={() => setDialogOpen(false)}>
                Cancel reservation
              </Button>
            </>
          }
        >
          The Honda CB500X will be free for other people to book on these dates.
        </Dialog>
      </Section>

      <Section title="Waiting, empty and failed">
        <Loading />
        <EmptyState title="No motorcycles are free on these dates" action={<Button variant="secondary">Clear all filters</Button>}>
          Try fewer days, or start a day later.
        </EmptyState>
        <EmptyState title="No motorcycles are out." look="card" />
        <ErrorState message="We can't reach the server. Check your connection and try again." onRetry={() => undefined} />
      </Section>

      <Section title="Motorcycle pictures">
        <ul className="grid grid-cols-2 gap-5 lg:grid-cols-3">
          {pictures.map((file) => (
            <li key={file} className="overflow-hidden rounded-card bg-surface">
              <LitPlace photo={`/images/motorcycles/${file}`} className="aspect-4/3 w-full" />
              <p className="px-4 py-3 text-sm wrap-anywhere text-muted">{file}</p>
            </li>
          ))}
        </ul>
      </Section>
    </>
  )
}

/** The door opens once. Then a button closes it again. */
function DoorSample() {
  const [state, setState] = useState<'closed' | 'opens' | 'open'>('closed')
  const onOpened = useCallback(() => setState('open'), [])

  return (
    <>
      <div className="relative h-100 overflow-hidden rounded-card">
        <LitPlace photo="/images/motorcycles/triumph-street-triple-765-r.webp" className="size-full" />
        {state === 'open' ? null : <GarageDoor className="absolute inset-0" onOpened={state === 'opens' ? onOpened : undefined} />}
      </div>
      <div>
        <Button variant="secondary" onClick={() => setState(state === 'open' ? 'closed' : 'opens')}>
          {state === 'open' ? 'Close the door' : 'Open the door'}
        </Button>
      </div>
    </>
  )
}

/** Click a motorcycle, or turn it by dragging once the camera is close. A page can only have one garage. */
function GarageSample() {
  const [selected, setSelected] = useState<Category | 'all'>('all')
  const [isClose, setClose] = useState(false)
  const [someAreOut, setSomeAreOut] = useState(false)
  const [hasPhoto, setHasPhoto] = useState(false)
  const photos: Record<Category, string> = {
    scooter: 'vespa-primavera-150',
    naked: 'yamaha-mt-07',
    sport: 'kawasaki-ninja-400',
    cruiser: 'harley-davidson-sportster-s',
    adventure: 'honda-cb500x',
    touring: 'bmw-r-1250-rt',
  }

  return (
    <>
      <GarageView
        className={isClose ? 'h-100' : 'aspect-[12.7/4] w-full'}
        selected={selected === 'all' ? undefined : selected}
        close={isClose}
        photo={hasPhoto && selected !== 'all' ? `/images/motorcycles/${photos[selected]}.webp` : undefined}
        free={someAreOut ? { cruiser: 0, touring: 0 } : {}}
        onSelect={setSelected}
      />
      <ChoiceGroup
        legend="Type"
        options={[{ value: 'all', label: 'All' }, ...categories.map((value) => ({ value, label: categoryLabels[value] }))]}
        value={selected}
        onChange={setSelected}
      />
      <div className="flex flex-wrap gap-3">
        <Button variant="secondary" aria-pressed={isClose} onClick={() => setClose(!isClose)}>
          Camera close to the type
        </Button>
        <Button variant="secondary" aria-pressed={hasPhoto} onClick={() => setHasPhoto(!hasPhoto)}>
          A real motorcycle in its place
        </Button>
        <Button variant="secondary" aria-pressed={someAreOut} onClick={() => setSomeAreOut(!someAreOut)}>
          No cruiser and no touring free
        </Button>
      </div>
    </>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid grid-cols-1 gap-5 border-t border-line py-8">
      <h2 className="text-2xl">{title}</h2>
      {children}
    </section>
  )
}
