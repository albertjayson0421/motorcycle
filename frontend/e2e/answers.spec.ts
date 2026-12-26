import { expect, test, type Page } from '@playwright/test'
import { plusDays, shopToday } from './dates'
import { startSignedIn } from './people'

// What people see right after they press a button. In the demo data, rental 5 is out and overdue, and 11 is reserved.
// The answers that would change something are made up here, so the demo data stays as it is.

// Some answers are still on their way when a test ends. That is fine.
test.afterEach(({ page }) => page.unrouteAll({ behavior: 'ignoreErrors' }))

test('a refusal shows up at once, and not after everything is loaded again', async ({ page }) => {
  await startSignedIn(page, 'marco@example.com')
  await page.goto('/rentals/5/check-in')
  await page.getByLabel('Odometer').fill('1')
  await page.getByText('Full', { exact: true }).click()

  // From now on, nothing that gets loaded ever arrives.
  await page.route('**/api/v1/**', (route) => (route.request().method() === 'GET' ? undefined : route.continue()))
  await page.getByRole('button', { name: 'Check in', exact: true }).click()

  await expect(page.getByText("it can't go down")).toBeVisible()
  await expect(page.getByLabel('Odometer')).toBeFocused()
})

test('after a check-in, the rental is completed at once', async ({ page }) => {
  await startSignedIn(page, 'marco@example.com')
  const loaded = page.waitForResponse('**/api/v1/rentals/5')
  await page.goto('/rentals/5/check-in')
  const rental = (await (await loaded).json()) as object
  await page.getByLabel('Odometer').fill('99999')
  await page.getByText('Full', { exact: true }).click()

  await page.route('**/api/v1/**', (route) =>
    route.request().method() === 'GET' ? undefined : route.fulfill({ json: { ...rental, status: 'completed', is_overdue: false, allowed_actions: [] } }),
  )
  await page.getByRole('button', { name: 'Check in', exact: true }).click()

  await expect(page.getByText('is checked in.')).toBeVisible()
  await expect(page.getByText('Completed', { exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Check in', exact: true })).toBeHidden()
})

test('the odometer takes a number as the page shows it, and never guesses', async ({ page }) => {
  await startSignedIn(page, 'marco@example.com')
  await page.goto('/rentals/5/check-in')
  const odometer = page.getByLabel('Odometer')
  await odometer.pressSequentially('99,999')
  await expect(page.getByText(/^[\d,]+ km more$/)).toBeVisible()

  await odometer.fill('')
  await odometer.pressSequentially('99999.5')
  await expect(page.getByText('km more')).toBeHidden()
  await page.getByText('Full', { exact: true }).click()
  await page.getByRole('button', { name: 'Check in', exact: true }).click()

  await expect(page.getByText('Enter whole kilometres, such as 12180.')).toBeVisible()
  await expect(odometer).toHaveValue('99999.5')
})

test('a motorcycle in maintenance says so before anyone fills in the check-out', async ({ page }) => {
  await startSignedIn(page, 'marco@example.com')
  // Rental 11 is for motorcycle 14. It starts in a few days, but here it can leave today.
  await changeAnswer(page, '**/api/v1/rentals/11', { allowed_actions: ['check_out'] })
  await changeAnswer(page, '**/api/v1/motorcycles/14', { status: 'maintenance' })
  await page.goto('/rentals/11/check-out')

  await expect(page.getByText('This motorcycle is in maintenance')).toBeVisible()
})

test('a motorcycle in maintenance never says that it is free', async ({ page }) => {
  await changeAnswer(page, '**/api/v1/motorcycles/2', { status: 'maintenance', booked_ranges: [] })
  await page.goto('/motorcycles/2')

  await expect(page.getByText('This motorcycle is in maintenance')).toBeVisible()
  await expect(page.getByText('Nobody can book it while it is in maintenance.')).toBeVisible()
  await expect(page.getByText('It is free from today on.')).toBeHidden()
})

test('a refused cancellation says why, although there is nothing left to cancel', async ({ page }) => {
  await startSignedIn(page, 'daniel@example.com')
  await page.goto('/rentals/11')
  await page.getByRole('button', { name: 'Cancel reservation' }).click()

  // Meanwhile, the shop checks the motorcycle out.
  const message = "This rental is active, so it can't be cancelled."
  await page.route('**/api/v1/rentals/11/cancel', (route) =>
    route.fulfill({ status: 409, json: { error: { code: 'rental_status_conflict', message } } }),
  )
  await changeAnswer(page, '**/api/v1/rentals/11', { status: 'active', allowed_actions: [] })
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel reservation' }).click()

  await expect(page.getByText('Active', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Cancel reservation' })).toBeHidden()
  await expect(page.getByText(message)).toBeVisible()
})

test('a wrong password does not end the session that is open', async ({ page }) => {
  await startSignedIn(page, 'daniel@example.com')
  await page.goto('/login')
  await page.getByLabel('Email').fill('daniel@example.com')
  await page.getByLabel('Password').fill('not-the-password')
  await page.getByRole('button', { name: 'Sign in' }).click()

  await expect(page.getByText('The email address or password is wrong.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible()
})

test('someone who books at an old price sees the new one first', async ({ page, request }) => {
  const start = plusDays(await shopToday(request), 200)
  await startSignedIn(page, 'daniel@example.com')
  let price = '40.00'
  await page.route('**/api/v1/motorcycles/2?**', async (route) => {
    const response = await route.fetch()
    const motorcycle = (await response.json()) as { quote: object }
    await route.fulfill({ response, json: { ...motorcycle, quote: { ...motorcycle.quote, total_amount: price } } })
  })
  await page.goto(`/motorcycles/2?from=${start}&to=${plusDays(start, 2)}`)
  await expect(page.getByText('$40.00')).toBeVisible()

  // Meanwhile, an admin raises the price.
  price = '50.00'
  const message = 'The price has just changed. Please check the new one before you book.'
  const agreedTo: unknown[] = []
  await page.route('**/api/v1/rentals', (route) => {
    agreedTo.push((route.request().postDataJSON() as { expected_total: string }).expected_total)
    return route.fulfill({ status: 409, json: { error: { code: 'price_changed', message } } })
  })
  await page.getByRole('button', { name: 'Book', exact: true }).click()

  await expect(page.getByText(message)).toBeVisible()
  await expect(page.getByText('$50.00')).toBeVisible()
  await page.getByRole('button', { name: 'Book', exact: true }).click()
  await expect.poll(() => agreedTo).toEqual(['40.00', '50.00'])
})

/** Changes a few values in an answer from the API on its way to the page. */
async function changeAnswer(page: Page, url: string, changes: object) {
  await page.route(url, async (route) => {
    const response = await route.fetch()
    await route.fulfill({ response, json: { ...((await response.json()) as object), ...changes } })
  })
}
