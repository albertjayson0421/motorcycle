import { expect, test } from '@playwright/test'
import { startSignedIn } from './people'

// These fields keep their value in the address. Playwright's fill() sets a whole value at once, but people type.

test('dates can be typed with the keyboard', async ({ page }) => {
  await page.goto('/')
  // Browsers start with the day or with the month, depending on their language. These dates look the same in both.
  await page.getByLabel('Start date').pressSequentially('11112030', { delay: 40 })
  await page.getByLabel('Return date').pressSequentially('12122030', { delay: 40 })

  await expect(page).toHaveURL('/?from=2030-11-11&to=2030-12-12')
  await expect(page.getByLabel('Start date')).toHaveValue('2030-11-11')
  await expect(page.getByLabel('Return date')).toHaveValue('2030-12-12')
})

test('a search keeps every letter, also in the middle of a word', async ({ page }) => {
  await startSignedIn(page, 'marco@example.com')
  await page.goto('/desk')
  const search = page.getByLabel('Find a rental')

  await search.pressSequentially('honda rebel')
  await expect(search).toHaveValue('honda rebel')

  await search.press('Home')
  await search.pressSequentially('new ', { delay: 40 })
  await expect(search).toHaveValue('new honda rebel')
})
