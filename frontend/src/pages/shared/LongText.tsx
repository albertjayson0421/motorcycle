/** A name or an email address in a table. However long it is, it wraps, so the columns after it stay on the screen. */
export function LongText({ children }: { children: string }) {
  return <span className="block text-balance whitespace-normal wrap-anywhere lg:max-w-64 lg:min-w-28">{children}</span>
}
