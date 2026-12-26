import { expect, test, type Page } from '@playwright/test'
import { plusDays, shopToday } from './dates'
import { lampsOf, lookAt, type Lamp } from './light'
import { desktop, phone, signIn, startSignedIn, tablet, veryWide } from './people'

type View = { viewport: { width: number; height: number }; category?: string; lamps: Lamp[] }

/** Scooter, naked, sport, cruiser, adventure, touring: the lamps in the garage when no naked and no adventure bike is free. */
const free: Lamp[] = ['on', 'off', 'on', 'on', 'off', 'on']
/** The same with a chosen type. It has its full light, and the others that are free have less. */
const cruiser: Lamp[] = ['low', 'off', 'low', 'on', 'off', 'low']
/** A phone held sideways. From this width on, there is room for the whole row. */
const sideways = { width: 660, height: 660 }
const views: View[] = [
  { viewport: sideways, lamps: free },
  { viewport: tablet, lamps: free },
  { viewport: desktop, lamps: free },
  { viewport: desktop, category: 'cruiser', lamps: cruiser },
]
const nameOf = ({ viewport, category }: View) => `${viewport.width} px${category ? `, ${category}` : ''}`

/** What the browser complains about from now on. */
function problemsOf(page: Page) {
  const problems: string[] = []
  page.on('console', (message) => ['error', 'warning'].includes(message.type()) && problems.push(message.text()))
  page.on('pageerror', (error) => problems.push(String(error)))
  return problems
}

/** A busy computer needs a few seconds for each look at the garage, so there has to be time for more than one. */
const inTime = { timeout: 15_000 }

/** The addresses of the 3D models. On the dev server, there are also small scripts such as "sport.glb?import". */
const model = /\.glb$/

/** The 3D models that the page loads from now on. */
function modelsOf(page: Page) {
  const models: string[] = []
  page.on('request', (request) => model.test(request.url()) && models.push(request.url()))
  return models
}

/** Opens the list. No naked bike and no adventure bike is free there, but three of every other type, whatever is booked. */
async function openList(page: Page, { viewport, category }: Omit<View, 'lamps'>) {
  await page.route('**/api/v1/motorcycles?*', async (route) => {
    const response = await route.fetch()
    const json = (await response.json()) as { items: unknown[]; _meta: { totalCount: number } }
    const type = new URL(route.request().url()).searchParams.get('category')
    if (type === 'naked' || type === 'adventure') {
      json.items = []
      json._meta.totalCount = 0
    } else if (type) {
      json._meta.totalCount = 3
    }
    await route.fulfill({ response, json })
  })
  const today = await shopToday(page.request)
  await page.setViewportSize(viewport)
  await page.goto(`/?from=${today}&to=${plusDays(today, 2)}${category ? `&category=${category}` : ''}`)
}

const garageOf = (page: Page) => page.locator('main [aria-hidden="true"]').filter({ has: page.locator('canvas, img') }).first()

/** Waits until the 3D garage has taken the place of the still picture. Without a graphics card, the picture stays. */
async function waitFor3D(page: Page) {
  await page.waitForLoadState('networkidle')
  if ((await page.locator('canvas').count()) > 0) {
    await expect(garageOf(page).locator('img')).toHaveCount(0, inTime)
  }
}

/** The biggest distance between two lists of places, in pixels. */
const furthest = (some: number[][], others: number[][]) =>
  Math.max(...some.flatMap((place, index) => place.map((value, at) => Math.abs(value - (others[index]?.[at] ?? Infinity)))))

/** A lamp has light where a motorcycle is free, and nowhere else. All names on the wall are easy to read, also without a lamp. */
async function expectTrueLamps(page: Page, { lamps }: View) {
  const look = () => lookAt(garageOf(page), lamps.length)
  await expect.poll(async () => lampsOf(await look()), inTime).toEqual(lamps)
  for (const { name } of await look()) {
    expect(name).toBeGreaterThan(4.5)
  }
}

// Every other test asks for less motion and gets still pictures. Only here does the garage come in 3D. A computer without a
// graphics card shows the still pictures here too, and has to pass as well.
test.describe('with motion', () => {
  test.use({ contextOptions: { reducedMotion: 'no-preference' } })
  // One after the other, because each one keeps the graphics card busy.
  test.describe.configure({ mode: 'default' })

  for (const { path, viewport } of [
    { path: '/', viewport: desktop },
    { path: '/motorcycles/2', viewport: desktop },
    { path: '/motorcycles/2', viewport: phone },
  ]) {
    test(`${path} works in 3D at ${viewport.width} px`, async ({ page }) => {
      const problems = problemsOf(page)
      await page.setViewportSize(viewport)

      await page.goto(path)
      await waitFor3D(page)
      // Now the motorcycles make their first round.
      await page.waitForTimeout(1500)

      expect(problems).toEqual([])
    })
  }

  for (const view of views) {
    test(`in 3D, the lamps show what is free at ${nameOf(view)}`, async ({ page }) => {
      await openList(page, view)
      await waitFor3D(page)

      await expectTrueLamps(page, view)
    })
  }

  for (const view of views) {
    test(`while the 3D files load, a picture shows what is free at ${nameOf(view)}`, async ({ page }) => {
      await page.route(model, () => undefined)
      await openList(page, view)

      await expectTrueLamps(page, view)
    })
  }

  for (const { path, places } of [
    { path: '/', places: 6 },
    { path: '/motorcycles/2', places: 1 },
  ]) {
    test(`on ${path}, nothing moves when the 3D garage takes the place of the picture`, async ({ page }) => {
      const measure = async () => (await lookAt(garageOf(page), places)).map(({ left, right, y }) => [left, right, y])
      await page.goto(path)
      await waitFor3D(page)
      // The camera and the lamps have to be at rest.
      await page.waitForTimeout(1500)
      const in3D = await measure()

      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.reload()
      await expect(garageOf(page).locator('img').first()).toBeVisible()
      await expect.poll(async () => furthest(await measure(), in3D), inTime).toBeLessThanOrEqual(3)
    })
  }

  test('the button that stops a motorcycle stands right below it', async ({ page }) => {
    await page.goto('/')
    await waitFor3D(page)
    const choice = page.getByRole('group', { name: 'Type of motorcycle' })
    const button = page.getByRole('button', { name: 'Stop turning' })

    for (const [index, type] of (await choice.getByRole('radio').all()).entries()) {
      await type.check({ force: true })
      // A computer that can't show 3D has nothing to stop.
      if ((await page.locator('canvas').count()) > 0) {
        const { x, y, width, height } = (await button.boundingBox())!
        const garage = (await garageOf(page).boundingBox())!

        expect(Math.abs(x + width / 2 - (garage.x + garage.width * (0.5 + 0.161 * (index - 2.5))))).toBeLessThan(6)
        expect(y + height).toBeLessThanOrEqual((await choice.boundingBox())!.y)
      }
    }
  })

  test('on a phone, the button below a motorcycle stands above the line under the garage, and not on it', async ({ page }) => {
    for (const width of [320, 360, 414]) {
      await page.setViewportSize({ width, height: 740 })
      await page.goto('/motorcycles/2')
      await expect(page.getByRole('heading', { name: 'Yamaha NMAX' })).toBeVisible()
      const button = page.getByRole('button', { name: 'Turn it in 3D' })
      // A computer that can't show 3D has nothing to turn.
      if ((await button.count()) > 0) {
        const { y, height } = (await button.boundingBox())!
        const line = (await page.getByText('This shows the type, not this exact model.').boundingBox())!

        expect(line.y - y - height, `at ${width} px`).toBeGreaterThan(8)
      }
    }
  })

  test('a page about one motorcycle loads no other ones, also when the API is slow', async ({ page }) => {
    const models = modelsOf(page)
    await page.route('**/api/v1/motorcycles/2', async (route) => {
      await page.waitForTimeout(1500)
      await route.continue()
    })
    await page.setViewportSize(phone)

    await page.goto('/motorcycles/2')
    await expect(page.getByRole('heading', { name: 'Yamaha NMAX' })).toBeVisible()
    await waitFor3D(page)

    // There is a photo of this one, so it needs no 3D model before people want to turn it.
    expect(models).toEqual([])
  })

  test('the garage door opens after signing in, and then it is gone', async ({ page }) => {
    const problems = problemsOf(page)
    const door = page.locator('img[src*="door-front"]')
    await page.goto('/login')
    await expect(door).toBeVisible()

    await signIn(page, 'marco@example.com')

    await expect(door).toHaveCount(0)
    await expect(page.getByRole('heading', { name: 'Check-out and check-in' })).toBeVisible()
    expect(problems).toEqual([])
  })
})

test('people who ask for less motion get still pictures and load no 3D', async ({ page }) => {
  const models = modelsOf(page)

  for (const path of ['/', '/motorcycles/2']) {
    await page.goto(path)
    await page.waitForLoadState('networkidle')

    await expect(garageOf(page).locator('img').first()).toBeVisible()
    await expect(page.locator('canvas')).toHaveCount(0)
  }
  expect(models).toEqual([])
})

for (const view of views) {
  test(`in the still picture, the lamps show what is free at ${nameOf(view)}`, async ({ page }) => {
    await openList(page, view)

    await expectTrueLamps(page, view)
  })
}

for (const viewport of [sideways, desktop, veryWide]) {
  test(`each price stands in the middle below its lamp at ${viewport.width} px`, async ({ page }) => {
    await page.setViewportSize(viewport)
    await page.goto('/')
    const prices = page.getByRole('group', { name: 'Type of motorcycle' }).locator('label')
    await expect(prices.filter({ hasText: '$' })).toHaveCount(6)
    const { x } = (await garageOf(page).boundingBox())!

    for (const [index, { left, right }] of (await lookAt(garageOf(page), 6)).entries()) {
      const price = (await prices.nth(index).boundingBox())!
      expect(Math.abs(price.x + price.width / 2 - (x + (left + right) / 2))).toBeLessThan(3)
    }
  })
}

for (const view of [
  { viewport: phone, lamps: free },
  { viewport: phone, category: 'cruiser', lamps: cruiser },
]) {
  test(`on a phone, each type has a small place of its own that shows what is free at ${nameOf(view)}`, async ({ page }) => {
    await openList(page, view)
    const places = page.getByRole('group', { name: 'Type of motorcycle' }).locator('label')
    await expect(places).toHaveCount(6)

    await expect
      .poll(async () => {
        const looks = []
        for (const place of await places.all()) {
          looks.push(...(await lookAt(place.locator('div').first(), 1)))
        }
        return lampsOf(looks)
      }, inTime)
      .toEqual(view.lamps)
  })
}

test('an empty place is dark, because nothing is there', async ({ page }) => {
  await startSignedIn(page, 'daniel@example.com')
  for (const path of ['/nothing-here', '/rentals?q=no-such-rental']) {
    await page.goto(path)

    await expect.poll(async () => (await lookAt(page.locator('.soft-edges'), 1))[0]?.lamp, inTime).toBeLessThan(0.1)
  }
})
