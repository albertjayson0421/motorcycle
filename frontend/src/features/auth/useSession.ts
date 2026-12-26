import { useSyncExternalStore } from 'react'
import type { Schemas } from '../../api/client'
import { getSession, onSessionChange } from '../../api/session'

export type User = Schemas['User']

/** The signed-in person, or null for a visitor. */
export function useUser(): User | null {
  return useSyncExternalStore(onSessionChange, getSession)?.user ?? null
}

/** Agents and admins: the people behind the counter. */
export function isStaff(user: User | null): boolean {
  return user?.role === 'agent' || user?.role === 'admin'
}
