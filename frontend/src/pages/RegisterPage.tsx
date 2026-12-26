import { Link } from 'react-router'
import { Alert } from '../components/ui/Alert'
import { Button } from '../components/ui/Button'
import { Field, Input } from '../components/ui/Field'
import { useRegister } from '../features/auth/useSignIn'
import { DoorScene } from './shared/DoorScene'

export function RegisterPage() {
  const { form, next, cardRef } = useRegister()

  return (
    <DoorScene
      cardRef={cardRef}
      title="Create an account"
      description="Then you can book motorcycles and see your rentals."
      other={
        <>
          Already have an account?{' '}
          <Link
            to={`/login${next ? `?next=${encodeURIComponent(next)}` : ''}`}
            className="font-semibold link"
          >
            Sign in
          </Link>
        </>
      }
    >
      <title>Create an account · Motorcycle Rental</title>
      <form {...form.props} className="grid gap-4.5">
        <Field label="Name" error={form.problem('name')}>
          <Input name="name" autoComplete="name" />
        </Field>
        <Field label="Email" error={form.problem('email')}>
          <Input name="email" type="email" autoComplete="username" />
        </Field>
        <Field label="Phone" hint="We only call about your rentals." error={form.problem('phone')}>
          <Input name="phone" type="tel" autoComplete="tel" />
        </Field>
        <Field label="Password" hint="At least 8 characters." error={form.problem('password')}>
          <Input name="password" type="password" autoComplete="new-password" />
        </Field>
        {form.message && <Alert tone="danger" title={form.message} />}
        <div className="mt-2">
          <Button type="submit" size="lg" block loading={form.isSending}>
            Create account
          </Button>
        </div>
      </form>
    </DoorScene>
  )
}
