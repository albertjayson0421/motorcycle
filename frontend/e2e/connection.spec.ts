import { expect, test, type Page } from '@playwright/test'
import { plusDays, shopToday } from './dates'
import { startSignedIn } from './people'

test('nobody can book before they see the price for the dates they chose', async ({ page, request }) => {
  const start = plusDays(await shopToday(request), 200)
  await startSignedIn(page, 'daniel@example.com')
  await page.goto(`/motorcycles/2?from=${start}&to=${plusDays(start, 2)}`)
  const book = page.getByRole('button', { name: 'Book', exact: true })
  await expect(page.getByText('2 days at')).toBeVisible()
  await expect(book).toBeEnabled()

  const answer = await holdAnswers(page)
  await page.getByLabel('Return date').fill(plusDays(start, 7))
  await expect(page.getByText('Updating price')).toBeVisible()
  await expect(book).toBeDisabled()

  answer()
  await expect(page.getByText('7 days at')).toBeVisible()
  await expect(book).toBeEnabled()
})

test('motorcycles are only called free once that is known', async ({ page, request }) => {
  const today = await shopToday(request)
  await page.goto('/')
  await expect(page.getByText(/^\d+ motorcycles$/)).toBeVisible()

  const answer = await holdAnswers(page)
  await page.getByLabel('Start date').fill(today)
  await page.getByLabel('Return date').fill(plusDays(today, 2))
  await expect(page.locator('[aria-busy="true"]')).toBeVisible()
  await expect(page.getByText('free on your dates')).toBeHidden()

  answer()
  await expect(page.getByText('free on your dates')).toBeVisible()
})

test('the app works on a computer without internet, as long as it reaches the server', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText(/^\d+ motorcycles$/)).toBeVisible()

  await page.evaluate(() => window.dispatchEvent(new Event('offline')))
  await page.getByRole('main').getByRole('listitem').first().getByRole('link').click()

  await expect(page.getByText('About this motorcycle')).toBeVisible()
})

test('without a connection, the app says so, and goes on by itself when it is back', async ({ page, context }) => {
  await page.goto('/')
  await expect(page.getByText(/^\d+ motorcycles$/)).toBeVisible()

  await context.setOffline(true)
  await page.getByRole('main').getByRole('listitem').first().getByRole('link').click()
  await expect(page.getByText("We can't reach the server")).toBeVisible()

  await context.setOffline(false)
  await expect(page.getByText('About this motorcycle')).toBeVisible()
})

test('a booking without a connection fails, and is not sent later by itself', async ({ page, context, request }) => {
  const start = plusDays(await shopToday(request), 200)
  await startSignedIn(page, 'daniel@example.com')
  await page.goto(`/motorcycles/2?from=${start}&to=${plusDays(start, 2)}`)
  await expect(page.getByRole('button', { name: 'Book', exact: true })).toBeEnabled()

  await context.setOffline(true)
  await page.getByRole('button', { name: 'Book', exact: true }).click()
  await expect(page.getByText("We can't reach the server")).toBeVisible()

  const sent: string[] = []
  page.on('request', (later) => sent.push(later.method()))
  const reloaded = page.waitForResponse('**/api/v1/motorcycles/2?**')
  await context.setOffline(false)
  await reloaded
  expect(sent).not.toContain('POST')
})

/** Keeps everything about motorcycles waiting until the returned function is called. */
async function holdAnswers(page: Page): Promise<() => void> {
  let answer = () => {}
  const wait = new Promise<void>((resolve) => (answer = resolve))
  await page.route('**/api/v1/motorcycles**', async (route) => {
    await wait
    await route.continue()
  })

  return answer
}
