const dateFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

/** "2026-12-24" becomes "24 Dec 2026", which never breaks over two lines. The viewer's own time zone never shifts the day. */
export function formatDate(date: string): string {
  return dateFormat.format(new Date(`${date}T00:00:00Z`)).replaceAll(' ', '\u00a0')
}

/** Two dates in a few words, such as "24 – 26 December" or "30 November – 5 December". Each date stays on one line. */
export function formatDateRange(from: string, to: string): string {
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' })
    .formatRange(new Date(`${from}T00:00:00Z`), new Date(`${to}T00:00:00Z`))
    .replace(/(\w) (?=\w)/g, '$1\u00a0')
}

/** The month of a date, such as "December". */
export function formatMonth(date: string): string {
  return new Intl.DateTimeFormat('en-GB', { month: 'long', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`))
}

/** A UTC time such as "2026-12-24T01:30:00Z", shown as the time at the shop. */
export function formatDateTime(time: string, shopTimezone: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: shopTimezone,
  }).format(new Date(time))
}

/** Several things that people can do, such as "try other dates or choose another type". */
export function formatOptions(options: string[]): string {
  return new Intl.ListFormat('en-GB', { type: 'disjunction' }).format(options)
}

/** "45.00" becomes "$45.00". The API does all the arithmetic; this only formats. */
export function formatMoney(amount: string, currency: string): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(Number(amount))
}
