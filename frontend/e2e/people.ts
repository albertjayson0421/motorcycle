import { expect, type Browser, type Page } from '@playwright/test'

export const phone = { width: 375, height: 812 }
export const tablet = { width: 768, height: 1024 }
export const desktop = { width: 1280, height: 800 }
/** A window that fills a screen of 3440 × 1440 pixels. */
export const veryWide = { width: 3440, height: 1270 }

const password = 'demo-1234'

/** A browser of their own for one person, so that several people can be signed in at the same time. */
export async function newPerson(browser: Browser, viewport: { width: number; height: number }): Promise<Page> {
  const context = await browser.newContext({ viewport })

  return context.newPage()
}

/** Fills in the sign-in form that is on the screen. */
export async function signIn(page: Page, email: string) {
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page).not.toHaveURL(/\/login/)
}

/** Opens the app with someone signed in already. */
export async function startSignedIn(page: Page, email: string) {
  const answer = await page.request.post('/api/v1/auth/login', { data: { email, password } })
  expect(answer.ok()).toBe(true)
  const session = await answer.text()
  await page.addInitScript((value) => localStorage.setItem('motorcycle-rental.session', value), session)
}
