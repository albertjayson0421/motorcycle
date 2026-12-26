import { expect, test, type Page } from '@playwright/test'
import { plusDays, shopToday } from './dates'
import { startSignedIn } from './people'

// Some answers are still on their way when a test ends. That is fine.
test.afterEach(({ page }) => page.unrouteAll({ behavior: 'ignoreErrors' }))

test('a screen that stays open overnight moves on to the new day', async ({ page, request }) => {
  const shop = await pretendDate(page, await shopToday(request))
  await page.clock.install()
  await startSignedIn(page, 'marco@example.com')
  await page.goto('/desk')
  const date = page.getByText(/^Today is/)
  const yesterday = await date.innerText()

  shop.today = plusDays(shop.today, 1)
  const rentals = page.waitForRequest('**/api/v1/rentals?**', { timeout: 5000 })
  await page.clock.fastForward('10:00')

  await expect(date).not.toHaveText(yesterday)
  // Another day has other motorcycles that can leave, or that are late.
  await rentals
})

test('a reservation that nobody collected says so', async ({ page, request }) => {
  await pretendDate(page, plusDays(await shopToday(request), 30))
  await startSignedIn(page, 'daniel@example.com')
  await page.goto('/rentals?status=reserved')

  await expect(page.getByText('Not collected').first()).toBeVisible()
})

test('reservations that nobody collected never hide what can leave today', async ({ page, request }) => {
  const today = await shopToday(request)
  const reservation = (id: number, start: string, actions: string[]) => ({
    id,
    reference: `R-${id}`,
    status: 'reserved',
    is_overdue: false,
    start_date: start,
    end_date: plusDays(start, 1),
    motorcycle: { id: 3, brand: 'Vespa', model: 'Primavera 150', plate_number: 'MR-1003', image_url: null },
    client: { id: 6, name: 'Tom Becker', email: 'tom@example.com', phone: '+1 555 0112' },
    allowed_actions: actions,
  })
  // Fifty of them are all that fits in one answer.
  const old = Array.from({ length: 50 }, (_, index) => reservation(100 + index, plusDays(today, -9), ['cancel']))
  await page.route('**/api/v1/rentals?**', (route) => {
    const query = new URL(route.request().url()).searchParams
    const forToday = query.get('on') === today ? [reservation(999, today, ['check_out', 'cancel'])] : old
    return route.fulfill({ json: { items: query.get('status') === 'reserved' ? forToday : [], _links: {}, _meta: {} } })
  })
  await startSignedIn(page, 'marco@example.com')
  await page.goto('/desk')

  const ready = page.locator('section', { has: page.getByRole('heading', { name: 'Ready to leave' }) })
  await expect(ready.getByRole('listitem')).toHaveCount(1)
  await expect(ready.getByText('R-999')).toBeVisible()
  await expect(page.locator('section', { hasText: 'Other reservations' }).getByText('Not collected').first()).toBeVisible()
})

/** Tells the app another date than the shop's real one. Change "today" in the answer to move on. */
async function pretendDate(page: Page, today: string): Promise<{ today: string }> {
  const shop = { today }
  await page.route('**/api/v1/meta', async (route) => {
    const response = await route.fetch()
    await route.fulfill({ response, json: { ...((await response.json()) as object), ...shop } })
  })

  return shop
}
