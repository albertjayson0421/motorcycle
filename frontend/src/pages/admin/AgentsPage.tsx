import { useState } from 'react'
import { Alert } from '../../components/ui/Alert'
import { Badge } from '../../components/ui/Badge'
import { Button, ButtonLink } from '../../components/ui/Button'
import { ChoiceGroup } from '../../components/ui/ChoiceGroup'
import { DataTable, type Column } from '../../components/ui/DataTable'
import { Dialog } from '../../components/ui/Dialog'
import { EmptyState } from '../../components/ui/EmptyState'
import { Field, Input } from '../../components/ui/Field'
import { PageHeader } from '../../components/ui/PageHeader'
import { Pagination } from '../../components/ui/Pagination'
import { useToast } from '../../components/ui/useToast'
import { useAgentList, useAgentSwitch, type Agent } from '../../features/agents/useAgents'
import { Loaded } from '../shared/Loaded'
import { LongText } from '../shared/LongText'

const statuses = [
  { value: '', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
]

const columns: Column<Agent>[] = [
  { header: 'Name', cell: (agent) => <LongText>{agent.name}</LongText> },
  { header: 'Email', cell: (agent) => <LongText>{agent.email}</LongText> },
  { header: 'Phone', cell: (agent) => agent.phone },
  {
    header: 'Status',
    cell: (agent) => (agent.status === 'active' ? <Badge tone="success">Active</Badge> : <Badge>Inactive</Badge>),
  },
  { header: 'Check-outs and check-ins', cell: (agent) => agent.handover_count, align: 'right' },
]

/** The people behind the counter: who they are, how much they did, and whether they can sign in. */
export function AgentsPage() {
  const { list, filters, setFilters, clearFilters, hasFilters, setPage } = useAgentList()

  return (
    <>
      <title>Agents · Motorcycle Rental</title>
      <PageHeader title="Agents" actions={<ButtonLink to="/admin/agents/new">Add an agent</ButtonLink>} />

      <search aria-label="Filter agents" className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div className="w-full max-w-md">
          <Field label="Search">
            <Input
              type="search"
              placeholder="Name or email"
              value={filters.q}
              onChange={(event) => setFilters({ q: event.target.value })}
            />
          </Field>
        </div>
        <ChoiceGroup legend="Status" hideLegend options={statuses} value={filters.status} onChange={(status) => setFilters({ status })} />
      </search>

      <Loaded query={list}>
        {({ items, _meta: meta }) =>
          items.length === 0 ? (
            <EmptyState
              title={hasFilters ? 'No agents match' : 'There are no agents yet'}
              action={
                hasFilters ? (
                  <Button variant="secondary" onClick={clearFilters}>
                    Show all agents
                  </Button>
                ) : (
                  <ButtonLink to="/admin/agents/new">Add the first one</ButtonLink>
                )
              }
            />
          ) : (
            <div aria-busy={list.isPlaceholderData} className="grid grid-cols-1 gap-6 transition aria-busy:opacity-60">
              <DataTable
                caption="Agents"
                columns={columns}
                rows={items}
                rowKey={(agent) => agent.id}
                actions={(agent) => (
                  <>
                    <ButtonLink variant="secondary" to={`/admin/agents/${agent.id}`} aria-label={`Edit ${agent.name}`}>
                      Edit
                    </ButtonLink>
                    <SwitchButton agent={agent} />
                  </>
                )}
              />
              <Pagination page={meta.currentPage} pageCount={meta.pageCount} onChange={setPage} />
            </div>
          )
        }
      </Loaded>
    </>
  )
}

function SwitchButton({ agent }: { agent: Agent }) {
  const [isOpen, setOpen] = useState(false)
  const showToast = useToast()
  const change = useAgentSwitch(agent, ({ name, status }) => {
    setOpen(false)
    showToast({ tone: 'success', text: status === 'active' ? `${name} can sign in again.` : `${name} is deactivated.` })
  })
  const isActive = agent.status === 'active'
  const action = isActive ? 'Deactivate' : 'Activate'
  const close = () => {
    setOpen(false)
    change.reset()
  }

  return (
    <>
      <Button variant="secondary" aria-label={`${action} ${agent.name}`} onClick={() => setOpen(true)}>
        {action}
      </Button>
      <Dialog
        open={isOpen}
        title={`${action} ${agent.name}?`}
        onClose={close}
        footer={
          <>
            <Button variant="secondary" onClick={close}>
              Go back
            </Button>
            <Button variant={isActive ? 'danger' : 'primary'} loading={change.isPending} onClick={() => change.mutate()}>
              {action}
            </Button>
          </>
        }
      >
        <div className="grid gap-3">
          <p>
            {isActive
              ? "They are signed out everywhere at once and can't sign in any more. Their past work stays on record."
              : 'They can sign in again with their old password.'}
          </p>
          {change.isError && <Alert tone="danger" title={change.error.message} />}
        </div>
      </Dialog>
    </>
  )
}
