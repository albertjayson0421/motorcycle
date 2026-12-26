import { useParams } from 'react-router'
import { Alert } from '../../components/ui/Alert'
import { Button, ButtonLink } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Field, Input, Select, Textarea } from '../../components/ui/Field'
import { PageHeader } from '../../components/ui/PageHeader'
import { categoryLabels, motorcycleName, statusLabels, type Motorcycle } from '../../features/motorcycles/labels'
import { useMotorcycleForm } from '../../features/motorcycles/useMotorcycleForm'
import { useMotorcycleToEdit } from '../../features/motorcycles/useMotorcycles'
import { useShop } from '../../features/shop/shop'
import { Loaded } from '../shared/Loaded'
import { MotorcyclePicture } from '../shared/MotorcyclePicture'

/** Adds a motorcycle, or changes one. Without an id in the address it is a new one. */
export function MotorcycleEditPage() {
  const { id } = useParams()

  return id === undefined ? <Content /> : <Saved id={Number(id)} />
}

function Saved({ id }: { id: number }) {
  const motorcycle = useMotorcycleToEdit(id)

  return (
    <Loaded query={motorcycle} look="page">
      {(data) => <Content key={data.id} motorcycle={data} />}
    </Loaded>
  )
}

function Content({ motorcycle }: { motorcycle?: Motorcycle }) {
  const { currency } = useShop()
  const { form, picture, setPicture } = useMotorcycleForm(motorcycle)
  const title = motorcycle ? `Edit ${motorcycleName(motorcycle)}` : 'Add a motorcycle'

  return (
    <>
      <title>{`${title} · Motorcycle Rental`}</title>
      <PageHeader
        title={title}
        actions={
          motorcycle && (
            <ButtonLink variant="secondary" to={`/rentals?q=${encodeURIComponent(motorcycle.plate_number ?? '')}`}>
              See its rentals
            </ButtonLink>
          )
        }
      />
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,26rem)]">
        <Card>
          <form {...form.props} className="grid gap-5">
            <div className="grid items-start gap-5 sm:grid-cols-2">
              <Field label="Brand" error={form.problem('brand')}>
                <Input name="brand" autoComplete="off" defaultValue={motorcycle?.brand} />
              </Field>
              <Field label="Model" error={form.problem('model')}>
                <Input name="model" autoComplete="off" defaultValue={motorcycle?.model} />
              </Field>
              <Field label="Plate number" error={form.problem('plate_number')}>
                <Input name="plate_number" autoComplete="off" defaultValue={motorcycle?.plate_number} />
              </Field>
              <Field label="Category" error={form.problem('category')}>
                <Select name="category" defaultValue={motorcycle?.category ?? ''}>
                  <option value="">Choose one</option>
                  {Object.entries(categoryLabels).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Year" error={form.problem('year')}>
                <Input name="year" inputMode="numeric" autoComplete="off" defaultValue={motorcycle?.year} />
              </Field>
              <Field label="Engine size (cc)" error={form.problem('engine_cc')}>
                <Input name="engine_cc" inputMode="numeric" autoComplete="off" defaultValue={motorcycle?.engine_cc} />
              </Field>
              <Field
                label={`Daily rate (${currency})`}
                hint={motorcycle && 'A new rate only counts for new bookings.'}
                error={form.problem('daily_rate')}
              >
                <Input name="daily_rate" inputMode="decimal" autoComplete="off" defaultValue={motorcycle?.daily_rate} />
              </Field>
              <Field
                label="Odometer (km)"
                hint={motorcycle && 'Change it only to correct a wrong reading.'}
                error={form.problem('odometer_km')}
              >
                <Input name="odometer_km" inputMode="numeric" autoComplete="off" defaultValue={motorcycle?.odometer_km ?? 0} />
              </Field>
            </div>
            <Field label="Status" hint="Only motorcycles in service can be booked." error={form.problem('status')}>
              <Select name="status" defaultValue={motorcycle?.status ?? 'in_service'}>
                {Object.entries(statusLabels).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Description" optional error={form.problem('description')}>
              <Textarea name="description" defaultValue={motorcycle?.description ?? ''} />
            </Field>
            <Field
              label="Picture"
              hint="The address of a picture, such as /images/motorcycles/honda-cb500x.webp or https://…"
              optional
              error={form.problem('image_url')}
            >
              <Input autoComplete="off" value={picture} onChange={(event) => setPicture(event.target.value)} />
            </Field>
            {form.message && <Alert tone="danger" title={form.message} />}
            <div className="flex flex-wrap gap-3 max-sm:*:grow">
              <Button type="submit" size="lg" loading={form.isSending}>
                Save
              </Button>
              <ButtonLink to="/admin/motorcycles" variant="secondary" size="lg">
                Back without saving
              </ButtonLink>
            </div>
          </form>
        </Card>
        {/* It follows the address while people type it. */}
        <aside className="lg:sticky lg:top-6">
          <h2 className="mb-4 text-xl">The picture in the garage</h2>
          <div className="overflow-hidden rounded-card">
            <MotorcyclePicture url={picture} alt="How the picture looks" />
          </div>
        </aside>
      </div>
    </>
  )
}
