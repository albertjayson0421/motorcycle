import { useMutation } from '@tanstack/react-query'
import { useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { api, unwrap, type Schemas } from '../../api/client'
import { setSession, type Session } from '../../api/session'
import { wantsLessMotion } from '../../lib/motion'
import { text, useApiForm } from '../../lib/useApiForm'
import { homeFor } from './navigation'

/** The sign-in form. `cardRef` is for the card around it. */
export function useSignIn() {
  const { next, cardRef, enter } = useEntrance()
  const mutation = useMutation({
    mutationFn: (body: Schemas['LoginInput']) => unwrap(api.POST('/auth/login', { body })),
    onSuccess: enter,
  })
  const form = useApiForm(mutation, ['email', 'password'], (values) => ({
    email: text(values, 'email'),
    password: text(values, 'password'),
  }))

  return { form, next, cardRef }
}

/** The form for a new client account. */
export function useRegister() {
  const { next, cardRef, enter } = useEntrance()
  const mutation = useMutation({
    mutationFn: (body: Schemas['RegisterInput']) => unwrap(api.POST('/auth/register', { body })),
    onSuccess: enter,
  })
  const form = useApiForm(mutation, ['name', 'email', 'phone', 'password'], (values) => ({
    name: text(values, 'name'),
    email: text(values, 'email'),
    phone: text(values, 'phone'),
    password: text(values, 'password'),
  }))

  return { form, next, cardRef }
}

export function useSignOut() {
  const navigate = useNavigate()
  const mutation = useMutation({
    mutationFn: () => unwrap(api.POST('/auth/logout')),
    onSettled: async () => {
      // Leave first. A private page sends people to the sign-in page as soon as the session ends.
      await navigate('/')
      setSession(null)
    },
  })

  return { signOut: () => mutation.mutate(), isSigningOut: mutation.isPending }
}

/** After signing in, people go on to the page they wanted. It is in the address as "next". */
function useEntrance() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const wanted = params.get('next') ?? ''
  // Only pages of this app. Browsers read addresses like //example.com and /\example.com as another site.
  const next = /^\/(?![/\\\s])/.test(wanted) ? wanted : ''
  const cardRef = useRef<HTMLDivElement>(null)

  return {
    next,
    cardRef,
    enter: async (session: Session) => {
      // First the form fades out, and then the garage door opens, see `OpeningDoor` in AppLayout.tsx.
      if (!wantsLessMotion()) {
        await cardRef.current?.animate({ opacity: 0 }, { duration: 180, fill: 'forwards' }).finished
      }
      setSession(session)
      void navigate(next || homeFor(session.user), { replace: true })
    },
  }
}
