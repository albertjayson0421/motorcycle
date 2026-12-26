/** The sign-in page, which afterwards brings the person back to where they were. */
export function signInUrl({ pathname, search }: { pathname: string; search: string }, page = '/login'): string {
  return `${page}?next=${encodeURIComponent(pathname + search)}`
}
