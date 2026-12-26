import type { Schemas } from './client'

/** Who is signed in, with the token that proves it. */
export type Session = Schemas['Session']

const storageKey = 'motorcycle-rental.session'
const listeners = new Set<() => void>()
let current = read()

function read(): Session | null {
  try {
    const session = JSON.parse(localStorage.getItem(storageKey) ?? 'null') as Session | null
    return session && new Date(session.expires_at) > new Date() ? session : null
  } catch {
    return null
  }
}

function change(session: Session | null) {
  current = session
  listeners.forEach((listener) => listener())
}

export function getSession(): Session | null {
  return current
}

/** Signs in, or signs out with null. */
export function setSession(session: Session | null) {
  if (session) {
    localStorage.setItem(storageKey, JSON.stringify(session))
  } else {
    localStorage.removeItem(storageKey)
  }
  change(session)
}

export function onSessionChange(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

// Signing in or out in one tab counts in the others too.
window.addEventListener('storage', (event) => {
  if (event.key === storageKey || event.key === null) {
    change(read())
  }
})
