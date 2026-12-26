import { expect, test } from '@playwright/test'
import { startSignedIn } from './people'

test('a refused form keeps what was typed and leads to the first problem', async ({ page }) => {
  await page.goto('/register')
  await page.getByLabel('Name').fill('Ana Lima')
  await page.getByLabel('Password').fill('short')
  await page.getByRole('button', { name: 'Create account' }).click()

  await expect(page.getByLabel('Email')).toBeFocused()
  await expect(page.getByLabel('Email')).toHaveAttribute('aria-invalid', 'true')
  await expect(page.getByLabel('Password')).toHaveAttribute('aria-invalid', 'true')
  await expect(page.getByLabel('Name')).toHaveValue('Ana Lima')
})

test('the first wrong field comes into view with its label and its message', async ({ page }) => {
  await startSignedIn(page, 'admin@example.com')
  await page.setViewportSize({ width: 1920, height: 969 })
  await page.goto('/admin/motorcycles/new')
  await page.getByRole('button', { name: 'Save' }).click()

  await expect(page.getByLabel('Brand')).toBeFocused()
  await expect(page.getByText('Brand', { exact: true })).toBeInViewport({ ratio: 1 })
  await expect(page.getByText('Brand cannot be blank.')).toBeInViewport({ ratio: 1 })
})

test('a form goes out only once, and its button keeps the keyboard while it waits', async ({ page }) => {
  let sent = 0
  let answer = () => {}
  const wait = new Promise<void>((resolve) => (answer = resolve))
  await page.route('**/api/v1/auth/login', async (route) => {
    sent += 1
    await wait
    await route.continue()
  })
  await page.goto('/login')
  await page.getByLabel('Email').fill('daniel@example.com')
  await page.getByLabel('Password').fill('not-right')
  const button = page.getByRole('button', { name: 'Sign in' })

  await button.press('Enter')
  await expect(button).toBeDisabled()
  await page.keyboard.press('Enter')
  answer()

  await expect(page.getByText('The email address or password is wrong.')).toBeVisible()
  await expect(button).toBeFocused()
  expect(sent).toBe(1)
})

test('an edit form sends only what was changed', async ({ page }) => {
  await startSignedIn(page, 'admin@example.com')
  await page.goto('/admin/motorcycles/2')
  await page.getByLabel('Daily rate').fill('26.50')
  // The answer doesn't matter here, so the demo data stays as it is.
  await page.route('**/api/v1/motorcycles/2', (route) => route.abort())

  const saving = page.waitForRequest((request) => request.method() === 'PATCH')
  await page.getByRole('button', { name: 'Save' }).click()

  expect((await saving).postDataJSON()).toEqual({ daily_rate: '26.50' })
})
