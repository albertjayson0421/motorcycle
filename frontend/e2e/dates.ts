import type { APIRequestContext } from '@playwright/test'

/** The shop's date, which decides what people can book. */
export async function shopToday(request: APIRequestContext): Promise<string> {
  const { today } = (await (await request.get('/api/v1/meta')).json()) as { today: string }

  return today
}

export function plusDays(date: string, days: number): string {
  const result = new Date(`${date}T00:00:00Z`)
  result.setUTCDate(result.getUTCDate() + days)

  return result.toISOString().slice(0, 10)
}
