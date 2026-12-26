import { Link } from 'react-router'
import { Alert } from '../components/ui/Alert'
import { Button } from '../components/ui/Button'
import { Field, Input } from '../components/ui/Field'
import { useSignIn } from '../features/auth/useSignIn'
import { DoorScene } from './shared/DoorScene'

export function SignInPage() {
  const { form, next, cardRef } = useSignIn()

  return (
    <DoorScene
      cardRef={cardRef}
      title="Sign in"
      description={next ? 'Please sign in to continue.' : undefined}
      other={
        <>
          New here?{' '}
          <Link
            to={`/register${next ? `?next=${encodeURIComponent(next)}` : ''}`}
            className="font-semibold link"
          >
            Create an account
          </Link>
        </>
      }
    >
      <title>Sign in · Motorcycle Rental</title>
      <form {...form.props} className="grid gap-4.5">
        <Field label="Email" error={form.problem('email')}>
          <Input name="email" type="email" autoComplete="username" />
        </Field>
        <Field label="Password" error={form.problem('password')}>
          <Input name="password" type="password" autoComplete="current-password" />
        </Field>
        {form.message && <Alert tone="danger" title={form.message} />}
        <div className="mt-2">
          <Button type="submit" size="lg" block loading={form.isSending}>
            Sign in
          </Button>
        </div>
      </form>
    </DoorScene>
  )
}
