import { AxeBuilder } from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { desktop, phone, signIn, startSignedIn, tablet } from './people'

// The numbers are ids in the demo data. Rental 1 is finished, 5 is overdue, and 11 is reserved.
const pages = [
  { email: null, paths: ['/', '/motorcycles/2', '/login', '/register', '/credits', '/nothing-here'] },
  { email: 'daniel@example.com', paths: ['/', '/motorcycles/2', '/rentals', '/rentals/1', '/rentals/11'] },
  {
    email: 'marco@example.com',
    // The last one shows only a message, because this rental starts later.
    paths: ['/desk', '/', '/motorcycles/2', '/rentals', '/rentals/5', '/rentals/5/check-in', '/rentals/11/check-out'],
  },
  {
    email: 'admin@example.com',
    paths: [
      '/admin',
      '/admin/motorcycles',
      '/admin/motorcycles/new',
      '/admin/motorcycles/2',
      '/admin/agents',
      '/admin/agents/new',
      '/admin/agents/2',
    ],
  },
]

for (const { email, paths } of pages) {
  for (const path of paths) {
    for (const viewport of [phone, tablet, desktop]) {
      test(`${email ?? 'a visitor'} can use ${path} at ${viewport.width} px`, async ({ page }) => {
        const problems: string[] = []
        page.on('console', (message) => ['error', 'warning'].includes(message.type()) && problems.push(message.text()))
        page.on('pageerror', (error) => problems.push(String(error)))
        await page.setViewportSize(viewport)
        if (email) {
          await startSignedIn(page, email)
        }

        await page.goto(path)
        await page.waitForLoadState('networkidle')
        await expectNoSidewaysScrolling(page)

        // Every page says what it is, on the page and in the tab of the browser.
        await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
        await expect(page).toHaveTitle(/^.+ · Motorcycle Rental$/)

        // Contrast, labels, headings and everything else in WCAG 2.1 AA that a program can check.
        const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
        expect(violations.map((violation) => `${violation.help}: ${violation.nodes.map((node) => node.html).join(' ')}`)).toEqual([])
        expect(problems).toEqual([])
      })
    }
  }
}

for (const path of ['/rentals', '/admin', '/admin/motorcycles', '/admin/agents']) {
  test(`the longest texts fit on ${path}`, async ({ page }) => {
    const longTexts: Record<string, string> = {
      name: 'Maria Fernanda Montgomery-Papadopoulos de Oliveira',
      email: 'maria.fernanda.montgomery-papadopoulos@a-long-company-name.example.com',
      model: 'StreetGlideSpecialAnniversaryEditionTouringPackage',
    }
    // On the way to the page, every person and motorcycle gets these, also the admin who signs in.
    await page.route('**/api/v1/**', async (route) => {
      const response = await route.fetch()
      const body = (await response.text())
        .replace(/"(name|email|model)":"[^"]*"/g, (_, key: string) => `"${key}":"${longTexts[key]}"`)
        // Every rental has the longest status and a large price.
        .replace(/"is_overdue":false/g, '"is_overdue":true')
        .replace(/"late_days":\d+/g, '"late_days":12')
        .replace(/"total_amount":"[^"]*"/g, '"total_amount":"1234.00"')
      await route.fulfill({ response, body })
    })
    await page.goto('/login')
    await signIn(page, 'admin@example.com')

    // From 1024 px on, the header shows the whole menu, and the lists are tables.
    for (const width of [375, 768, 1024, 1280]) {
      await page.setViewportSize({ width, height: 800 })
      await page.goto(path)
      await expect(page.getByRole('main').getByText(/Montgomery|StreetGlide/).first()).toBeVisible()
      await expectNoSidewaysScrolling(page)
      const header = await page.getByRole('banner').boundingBox()
      expect(header?.height, `The header should stay on one row at ${width} px.`).toBeLessThan(70)
    }
    await page.unrouteAll({ behavior: 'ignoreErrors' })
  })
}

/** Nobody should have to scroll sideways, neither the page nor a table on it. */
async function expectNoSidewaysScrolling(page: Page) {
  const tooWide = await page.evaluate(() =>
    Array.from(document.querySelectorAll('*'))
      .filter((element) => element === document.documentElement || ['auto', 'scroll'].includes(getComputedStyle(element).overflowX))
      .filter((element) => element.scrollWidth > element.clientWidth + 1)
      .map((element) => element.outerHTML.slice(0, 100)),
  )
  expect(tooWide).toEqual([])
}
