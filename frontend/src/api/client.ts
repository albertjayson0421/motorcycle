import createClient from 'openapi-fetch'
import type { components, paths } from './schema'
import { getSession, setSession } from './session'

/** Every type in docs/api.yaml, such as Schemas['Rental']. */
export type Schemas = components['schemas']

type ErrorDetails = Schemas['Error']['error']

/** Calls the API. URLs, parameters and answers are all checked against docs/api.yaml. */
export const api = createClient<paths>({ baseUrl: '/api/v1' })

api.use({
  onRequest({ request, schemaPath }) {
    const session = getSession()
    // Signing in starts a new session. A wrong password there says nothing about the one that is still open.
    if (session && schemaPath !== '/auth/login') {
      request.headers.set('Authorization', `Bearer ${session.token}`)
    }
  },
  onResponse({ request, response }) {
    // The session expired, or an admin switched the account off. An answer to an older token changes nothing.
    if (response.status === 401 && request.headers.get('Authorization') === `Bearer ${getSession()?.token}`) {
      setSession(null)
    }
  },
})

/** An answer from the API that isn't a success, or no answer at all. */
export class ApiError extends Error {
  /** The HTTP status, or 0 when the API couldn't be reached. */
  readonly status: number
  readonly code: ErrorDetails['code'] | 'unreachable'
  /** The problems for each form field, after a 422. */
  readonly fields: Record<string, string[]>

  constructor(status: number, details: { code: ApiError['code']; message: string; fields?: Record<string, string[]> }) {
    super(details.message)
    this.name = 'ApiError'
    this.status = status
    this.code = details.code
    this.fields = details.fields ?? {}
  }
}

const unreachable = {
  code: 'unreachable',
  message: "We can't reach the server. Check your connection and try again.",
} as const

function hasDetails(body: unknown): body is Schemas['Error'] {
  return typeof body === 'object' && body !== null && 'error' in body
}

/** Gives back the data from an API call, or throws an ApiError. */
export async function unwrap<T>(call: Promise<{ data?: T; error?: unknown; response: Response }>): Promise<T> {
  const { data, error, response } = await call.catch(() => {
    throw new ApiError(0, unreachable)
  })
  if (response.ok) {
    return data as T
  }
  // Something other than the API can answer too, such as the web server while the API restarts.
  throw new ApiError(response.status, hasDetails(error) ? error.error : unreachable)
}
