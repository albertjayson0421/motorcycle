import { useState } from 'react'
import { createPortal } from 'react-dom'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { Dialog } from '../../components/ui/Dialog'
import { Field, Input } from '../../components/ui/Field'
import { useClientSearch, useNewClient, type Client } from '../../features/clients/useClients'

type ClientPickerProps = {
  client: Client | null
  onChange: (client: Client | null) => void
  problem?: string
}

/** Lets staff choose who a rental is for: someone the shop knows, or a new walk-in client. */
export function ClientPicker({ client, onChange, problem }: ClientPickerProps) {
  const { search, setSearch, hasSearched, results } = useClientSearch()
  const [isAdding, setAdding] = useState(false)
  const choose = (chosen: Client) => {
    onChange(chosen)
    setSearch('')
    setAdding(false)
  }

  if (client) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-control bg-raised px-4 py-3">
        <div className="min-w-0">
          <p className="text-sm text-muted">Client</p>
          <p className="font-semibold wrap-anywhere">{client.name}</p>
          <p className="text-sm wrap-anywhere text-muted">{client.phone}</p>
        </div>
        <Button variant="secondary" onClick={() => onChange(null)}>
          Change
        </Button>
      </div>
    )
  }

  return (
    <div className="grid gap-2">
      <Field label="Client" hint="Search by name, email or phone number." error={problem}>
        <Input
          type="search"
          autoComplete="off"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          // Enter would send the whole booking.
          onKeyDown={(event) => event.key === 'Enter' && event.preventDefault()}
        />
      </Field>
      {results.isError && <Alert tone="danger" title={results.error.message} />}
      {hasSearched && results.data && (
        <ul aria-label="Clients found" className="grid gap-1">
          {results.data.items.map((found) => (
            <li key={found.id}>
              <Button variant="secondary" block onClick={() => choose(found)}>
                <span className="flex w-full flex-wrap justify-between gap-x-4 text-left">
                  <span className="min-w-0 wrap-anywhere">{found.name}</span> <span className="font-normal text-muted">{found.phone}</span>
                </span>
              </Button>
            </li>
          ))}
          {results.data.items.length === 0 && (
            <li className="text-sm text-muted">Nobody matches. You can add them as a new client.</li>
          )}
        </ul>
      )}
      <div className="mt-1">
        <Button variant="secondary" onClick={() => setAdding(true)}>
          Add a new client
        </Button>
      </div>
      <NewClientDialog open={isAdding} onClose={() => setAdding(false)} onAdded={choose} />
    </div>
  )
}

type NewClientDialogProps = {
  open: boolean
  onClose: () => void
  onAdded: (client: Client) => void
}

function NewClientDialog({ open, onClose, onAdded }: NewClientDialogProps) {
  // The picker is used inside the booking form, and a form can't hold another form. So this goes outside of it.
  return createPortal(
    <Dialog open={open} title="Add a new client" onClose={onClose}>
      {/* Mounted only while open, so it always starts empty. */}
      {open && <NewClientForm onAdded={onAdded} />}
    </Dialog>,
    document.body,
  )
}

function NewClientForm({ onAdded }: { onAdded: (client: Client) => void }) {
  const form = useNewClient(onAdded)

  return (
    <form
      {...form.props}
      onSubmit={(event) => {
        // React still passes this on to the booking form, which must not be sent as well.
        event.stopPropagation()
        form.props.onSubmit(event)
      }}
      className="grid gap-4"
    >
      <Field label="Name" error={form.problem('name')}>
        <Input name="name" autoComplete="off" />
      </Field>
      <Field label="Email" error={form.problem('email')}>
        <Input name="email" type="email" autoComplete="off" />
      </Field>
      <Field label="Phone" error={form.problem('phone')}>
        <Input name="phone" type="tel" autoComplete="off" />
      </Field>
      {form.message && <Alert tone="danger" title={form.message} />}
      <Button type="submit" size="lg" block loading={form.isSending}>
        Add client
      </Button>
    </form>
  )
}
