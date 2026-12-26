import { useParams } from 'react-router'
import { Alert } from '../../components/ui/Alert'
import { Button, ButtonLink } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Field, Input } from '../../components/ui/Field'
import { PageHeader } from '../../components/ui/PageHeader'
import { useAgentForm, useAgentToEdit, type Agent } from '../../features/agents/useAgents'
import { Loaded } from '../shared/Loaded'

/** Adds an agent, or changes one. Without an id in the address it is a new one. */
export function AgentEditPage() {
  const { id } = useParams()

  return id === undefined ? <Content /> : <Saved id={Number(id)} />
}

function Saved({ id }: { id: number }) {
  const agent = useAgentToEdit(id)

  return (
    <Loaded query={agent} look="page">
      {(data) => <Content key={data.id} agent={data} />}
    </Loaded>
  )
}

function Content({ agent }: { agent?: Agent }) {
  const form = useAgentForm(agent)
  const title = agent ? `Edit ${agent.name}` : 'Add an agent'

  return (
    <div className="grid w-full max-w-xl grid-cols-1 gap-8">
      <title>{`${title} · Motorcycle Rental`}</title>
      <PageHeader title={title} />
      <Card>
        <form {...form.props} className="grid gap-5">
          <Field label="Name" error={form.problem('name')}>
            <Input name="name" autoComplete="off" defaultValue={agent?.name} />
          </Field>
          <Field label="Email" hint="The agent signs in with it." error={form.problem('email')}>
            <Input name="email" type="email" autoComplete="off" defaultValue={agent?.email} />
          </Field>
          <Field label="Phone" error={form.problem('phone')}>
            <Input name="phone" type="tel" autoComplete="off" defaultValue={agent?.phone} />
          </Field>
          <Field
            label={agent ? 'New password' : 'Password'}
            hint={
              agent
                ? 'Leave it empty to keep the old one. A new password signs the agent out everywhere.'
                : 'At least 8 characters. Pass it on to the agent yourself.'
            }
            optional={agent !== undefined}
            error={form.problem('password')}
          >
            <Input name="password" type="password" autoComplete="new-password" />
          </Field>
          {form.message && <Alert tone="danger" title={form.message} />}
          <div className="flex flex-wrap gap-3 max-sm:*:grow">
            <Button type="submit" size="lg" loading={form.isSending}>
              Save
            </Button>
            <ButtonLink to="/admin/agents" variant="secondary" size="lg">
              Back without saving
            </ButtonLink>
          </div>
        </form>
      </Card>
    </div>
  )
}
