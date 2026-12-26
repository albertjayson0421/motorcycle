import { expect, test } from '@playwright/test'
import { signIn } from './people'

test('signing in brings people back to the page they wanted', async ({ page }) => {
  await page.goto('/rentals?status=reserved')
  await expect(page).toHaveURL(/\/login\?next=/)

  await signIn(page, 'daniel@example.com')

  await expect(page).toHaveURL('/rentals?status=reserved')
})

test('signing out closes the private pages in every tab, and loads nothing private again', async ({ page, context }) => {
  await page.goto('/login?next=/rentals')
  await signIn(page, 'daniel@example.com')
  const otherTab = await context.newPage()
  await otherTab.goto('/rentals')
  for (const tab of [page, otherTab]) {
    await expect(tab.getByRole('link', { name: /^Open rental/ }).first()).toBeVisible()
  }
  const asked: string[] = []
  context.on('request', (request) => asked.push(new URL(request.url()).pathname))

  await page.getByRole('button', { name: 'Sign out' }).click()

  await expect(otherTab).toHaveURL('/login?next=%2Frentals')
  await expect(page).toHaveURL('/')
  await expect(page.getByRole('main').getByRole('listitem').first()).toBeVisible()
  expect(asked).toContain('/api/v1/motorcycles')
  expect(asked).not.toContain('/api/v1/rentals')
})

// Browsers read all of these as an address on another site.
for (const address of ['https://example.com', '//example.com', '/\\example.com', '/\t/example.com']) {
  test(`signing in doesn't lead to ${JSON.stringify(address)}`, async ({ page }) => {
    await page.goto(`/login?next=${encodeURIComponent(address)}`)

    await signIn(page, 'daniel@example.com')

    await expect(page).toHaveURL('/')
  })
}
