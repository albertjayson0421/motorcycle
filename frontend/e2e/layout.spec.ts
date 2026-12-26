import { expect, test, type Locator } from '@playwright/test'
import { desktop, phone, startSignedIn, tablet, veryWide } from './people'

// The right thing in the right place. The numbers are ids in the demo data: rental 5 is out and overdue, and 11 is reserved.

const withMotorcycles = [
  { email: null, path: '/' },
  { email: null, path: '/motorcycles/2' },
  { email: 'daniel@example.com', path: '/rentals' },
  { email: 'marco@example.com', path: '/desk' },
  { email: 'marco@example.com', path: '/rentals/5' },
  { email: 'marco@example.com', path: '/rentals/5/check-in' },
  { email: 'admin@example.com', path: '/admin' },
]

for (const { email, path } of withMotorcycles) {
  test(`every motorcycle on ${path} is whole, inside its place`, async ({ page }) => {
    if (email) {
      await startSignedIn(page, email)
    }
    for (const viewport of [phone, tablet, desktop]) {
      await page.setViewportSize(viewport)
      await page.goto(path)
      const photos = page.locator('main img[src^="/images/motorcycles/"]')
      await expect(photos.first()).toBeVisible()

      // Those further down would only load when somebody scrolls to them.
      await photos.evaluateAll((all: HTMLImageElement[]) => all.forEach((photo) => (photo.loading = 'eager')))
      await expect
        .poll(() => photos.evaluateAll((all: HTMLImageElement[]) => all.every((photo) => photo.complete && photo.naturalWidth > 0)))
        .toBe(true)
      const wrong = await photos.evaluateAll((all) =>
        all
          .filter((photo) => {
            const motorcycle = photo.getBoundingClientRect()
            const place = photo.closest('[class*="container-size"]')!.getBoundingClientRect()
            const isInside =
              motorcycle.left >= place.left - 1 &&
              motorcycle.right <= place.right + 1 &&
              motorcycle.top >= place.top - 1 &&
              motorcycle.bottom <= place.bottom + 1
            return !isInside || motorcycle.width < 60
          })
          .map((photo) => photo.getAttribute('src')),
      )
      expect(wrong, `at ${viewport.width} px`).toEqual([])
    }
  })
}

for (const width of [1024, 1280, 1920]) {
  test(`one motorcycle stands in the middle of the room beside the booking panel at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/motorcycles/2')
    const title = await boxOf(page.getByRole('heading', { level: 1 }))
    const panel = await boxOf(page.getByRole('heading', { name: 'Book this motorcycle' }).locator('xpath=ancestor::form/..'))
    const motorcycle = await boxOf(page.locator('main img[src^="/images/motorcycles/"]').first())

    expect(Math.abs((motorcycle.left + motorcycle.right) / 2 - (title.left + panel.left) / 2)).toBeLessThan(width * 0.03)
    expect(title.bottom).toBeLessThan(motorcycle.top + 1)
    expect(title.right).toBeLessThanOrEqual(panel.left)
  })
}

test('in the low window of a laptop, people see what matters most without scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 625 })
  await page.goto('/')
  await expect(page.getByText(/^From \$/)).toHaveCount(6)
  await expect(page.getByText(/^From \$/).last()).toBeInViewport({ ratio: 1 })

  await startSignedIn(page, 'marco@example.com')
  await page.goto('/rentals/5')
  await expect(page.getByText('This motorcycle was due back on')).toBeInViewport({ ratio: 1 })
  await page.goto('/rentals/5/check-in')
  const title = page.getByRole('heading', { level: 1 })
  await expect(title).toBeInViewport({ ratio: 1 })

  // The title is as wide as its column, and the motorcycle stands in the middle above it.
  const column = await boxOf(title)
  const motorcycle = await boxOf(page.locator('main img[src^="/images/motorcycles/"]').first())
  expect(Math.abs((motorcycle.left + motorcycle.right) / 2 - (column.left + column.right) / 2)).toBeLessThan(40)
})

test('on a phone on its side, people see which motorcycle it is without scrolling', async ({ page }) => {
  await startSignedIn(page, 'marco@example.com')
  await page.setViewportSize({ width: 667, height: 375 })
  for (const path of ['/rentals/5', '/rentals/5/check-in']) {
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1 })).toBeInViewport({ ratio: 1 })
  }
})

for (const viewport of [phone, desktop]) {
  test(`a photo from another site stands beside the words, and not below them, at ${viewport.width} px`, async ({ page }) => {
    await startSignedIn(page, 'marco@example.com')
    await page.route('**/api/v1/rentals/11', async (route) => {
      const response = await route.fetch()
      const body = (await response.text()).replace(/"image_url": ?"[^"]*"/, '"image_url":"https://photos.example/wide.svg"')
      await route.fulfill({ response, body })
    })
    await page.route('https://photos.example/wide.svg', (route) =>
      route.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" />' }),
    )
    await page.setViewportSize(viewport)
    await page.goto('/rentals/11')
    const image = page.locator('main img[src^="https://photos.example/"]')
    await expect.poll(() => image.evaluate((photo: HTMLImageElement) => photo.naturalWidth)).toBe(1600)

    const photo = await boxOf(image)
    expect(photo.width / photo.height).toBeCloseTo(16 / 9, 1)
    expect(photo.left).toBeGreaterThan(0)
    expect(photo.right).toBeLessThan(viewport.width)
    for (const words of [page.getByRole('heading', { level: 1 }), page.getByRole('heading', { name: 'Price' }), page.getByText('Rental R-')]) {
      const { left, top, right, bottom } = await boxOf(words)
      expect(right <= photo.left || left >= photo.right || bottom <= photo.top || top >= photo.bottom).toBe(true)
    }
  })
}

test('under the mouse, a motorcycle and its turntable come closer together', async ({ page }) => {
  await page.setViewportSize(desktop)
  await page.goto('/')
  const card = page.getByRole('listitem').filter({ has: page.getByRole('link', { name: 'Harley-Davidson Sportster S' }) })
  const motorcycle = card.locator('img[src^="/images/motorcycles/"]')
  const place = card.locator('img:not([src^="/images/"])').first()
  await card.scrollIntoViewIfNeeded()
  const before = [(await boxOf(motorcycle)).width, (await boxOf(place)).width]

  await card.hover()
  await expect.poll(async () => (await boxOf(motorcycle)).width / before[0]).toBeCloseTo(1.04, 3)
  expect((await boxOf(place)).width / before[1]).toBeCloseTo(1.04, 3)
})

for (const viewport of [phone, desktop]) {
  test(`"per day" stands right below its price at ${viewport.width} px`, async ({ page }) => {
    await page.setViewportSize(viewport)
    await page.goto('/')
    const cards = page.getByRole('listitem').filter({ has: page.getByRole('heading') })
    await expect(cards.filter({ hasText: 'Triumph Street Triple 765 R' })).toBeVisible()
    for (const card of await cards.all()) {
      const price = await boxOf(card.getByText(/^\$/))
      const unit = await boxOf(card.getByText('per day', { exact: true }).last())
      expect(unit.top - price.bottom, await card.innerText()).toBeLessThan(10)
      expect(Math.abs(unit.right - price.right)).toBeLessThan(2)
    }
  })
}

// A phone on its side shows two narrow cards next to each other, and a tablet two wide ones.
for (const viewport of [{ width: 667, height: 375 }, tablet]) {
  test(`in a row of motorcycles, everything is level at ${viewport.width} px, also when one name needs two lines`, async ({ page }) => {
    await page.setViewportSize(viewport)
    await page.goto('/')
    const nameOf = (name: string) => page.getByRole('heading', { name, exact: true }).getByRole('link')
    const long = nameOf('Harley-Davidson Sportster S')
    await expect(long).toBeVisible()
    expect(await countLines(long)).toBe(2)

    for (const [left, right] of [
      [nameOf('BMW R 1250 RT'), long],
      [page.getByText('Touring · 1254 cc'), page.getByText('Cruiser · 1252 cc')],
      [page.getByText(/^\$160/), page.getByText(/^\$145/)],
    ]) {
      expect(Math.abs((await lineOf(left)) - (await lineOf(right)))).toBeLessThan(0.3)
    }
  })
}

test('on a big screen, every name in the list fits on one line', async ({ page }) => {
  await page.setViewportSize(desktop)
  await page.goto('/')
  await expect(page.getByRole('link', { name: 'Harley-Davidson Sportster S' })).toBeVisible()
  for (const name of await page.getByRole('listitem').getByRole('heading').getByRole('link').all()) {
    expect(await countLines(name), await name.innerText()).toBe(1)
  }
})

test('in a row of rentals, everything is level, also when one name needs two lines', async ({ page }) => {
  await startSignedIn(page, 'priya@example.com')
  await page.setViewportSize(desktop)
  await page.goto('/rentals')
  const cardOf = (name: string) => page.getByRole('listitem').filter({ hasText: name }).first()
  const long = cardOf('Triumph Street Triple 765 R')
  const short = cardOf('Honda Click125')
  await expect(long).toBeVisible()
  expect(await countLines(long.getByRole('heading').getByRole('link'))).toBe(2)

  for (const [left, right] of [
    [long.getByText('MR-'), short.getByText('MR-')],
    [long.getByText('Cancelled'), short.getByText('Completed')],
  ]) {
    expect(Math.abs((await lineOf(left)) - (await lineOf(right)))).toBeLessThan(0.3)
  }
})

test('the names of the clients that an agent finds stand right below each other', async ({ page }) => {
  await startSignedIn(page, 'marco@example.com')
  await page.goto('/motorcycles/2')
  await page.getByRole('searchbox', { name: 'Client' }).fill('example')

  const found = page.getByRole('list', { name: 'Clients found' }).getByRole('button')
  await expect(found.nth(1)).toBeVisible()
  const starts = await found.evaluateAll((clients) => clients.map((client) => client.querySelector('span > span')!.getBoundingClientRect().left))
  expect(new Set(starts).size).toBe(1)
})

test('on the check-out and check-in page, the dates stay on one line at every size', async ({ page }) => {
  await startSignedIn(page, 'marco@example.com')
  await page.goto('/desk')
  const dates = page.getByRole('listitem').getByText(/\d{4}\sto\s/)
  await expect(dates.first()).toBeVisible()

  for (const width of [768, 1024, 1120, 1180, 1280]) {
    await page.setViewportSize({ width, height: 800 })
    for (const text of await dates.all()) {
      expect(await countLines(text), `at ${width} px`).toBe(1)
    }
  }
})

test('nothing in the form moves while an agent types the odometer reading', async ({ page }) => {
  await startSignedIn(page, 'marco@example.com')
  await page.setViewportSize(phone)
  await page.goto('/rentals/5/check-in')
  await expect(page.getByText(/^Last reading:/)).toBeVisible()
  const odometer = page.getByLabel('Odometer')
  const toFuel = async () => (await boxOf(page.getByRole('radiogroup', { name: 'Fuel' }))).top - (await boxOf(odometer)).top
  const before = await toFuel()

  await odometer.fill('99999')
  await expect(page.getByText(/km more$/)).toBeVisible()
  expect(await toFuel()).toBeCloseTo(before, 1)
})

// From 1024 px on, the lists are tables, and there the longest status has the least room.
for (const width of [1024, desktop.width]) {
  test(`in a table, the status stands on one line with the rest of its row at ${width} px`, async ({ page }) => {
    await startSignedIn(page, 'marco@example.com')
    await page.setViewportSize({ width, height: 800 })
    await page.goto('/rentals')
    const row = page.getByRole('row').filter({ hasText: 'overdue' }).first()
    const status = row.getByText('overdue')

    expect(await countLines(status)).toBe(1)
    expect(Math.abs((await lineOf(status)) - (await lineOf(row.getByText('R-'))))).toBeLessThan(0.3)
  })
}

test('the numbers of the dashboard stand on one line, also when one of their labels needs two', async ({ page }) => {
  await startSignedIn(page, 'admin@example.com')
  await page.setViewportSize(tablet)
  await page.goto('/admin')
  const numbers = page.getByRole('main').getByRole('list').first().getByRole('link')
  await expect(numbers.filter({ hasText: '$' })).toHaveCount(1)

  const lines = await Promise.all((await numbers.all()).map((number) => lineOf(number.locator('p').nth(1))))
  expect(lines).toHaveLength(4)
  expect(Math.max(...lines) - Math.min(...lines)).toBeLessThan(0.3)
})

for (const viewport of [phone, desktop, veryWide]) {
  test(`a message ends where the page ends, and not far away from it, at ${viewport.width} px`, async ({ page }) => {
    await startSignedIn(page, 'admin@example.com')
    await page.setViewportSize(viewport)
    const loaded = page.waitForResponse('**/api/v1/motorcycles/2')
    await page.goto('/admin/motorcycles/2')
    const motorcycle = (await (await loaded).json()) as object
    // The answer is made up, so the demo data stays as it is.
    await page.route('**/api/v1/motorcycles/2', (route) =>
      route.request().method() === 'GET' ? route.continue() : route.fulfill({ json: motorcycle }),
    )
    await page.getByLabel('Daily rate').fill('26.50')
    await page.getByRole('button', { name: 'Save' }).click()

    const message = await boxOf(page.getByText('is saved.').locator('..'))
    const footer = await boxOf(page.getByRole('contentinfo').locator('p'))
    expect(message.left).toBeGreaterThanOrEqual(footer.left)
    if (viewport === phone) {
      expect(Math.abs((message.left + message.right - viewport.width) / 2)).toBeLessThan(1)
    } else {
      expect(Math.abs(message.right - footer.right)).toBeLessThan(1)
    }
  })
}

const menus = [
  { email: null, path: '/', lamp: 'Motorcycles' },
  { email: 'daniel@example.com', path: '/motorcycles/2', lamp: 'Motorcycles' },
  { email: 'daniel@example.com', path: '/rentals/11', lamp: 'My rentals' },
  { email: 'marco@example.com', path: '/rentals/5', lamp: 'Rentals' },
  { email: 'marco@example.com', path: '/rentals/5/check-in', lamp: 'Check-out and check-in' },
  { email: 'admin@example.com', path: '/', lamp: 'Motorcycles' },
  { email: 'admin@example.com', path: '/admin/motorcycles/2', lamp: 'Motorcycles' },
  { email: 'admin@example.com', path: '/admin/agents/new', lamp: 'Agents' },
]

for (const { email, path, lamp } of menus) {
  test(`in the menu of ${email ?? 'a visitor'}, the lamp of ${lamp} is on at ${path}`, async ({ page }) => {
    if (email) {
      await startSignedIn(page, email)
    }
    await page.goto(path)

    await expect(page.getByRole('navigation', { name: 'Main' }).locator('[aria-current="page"]')).toHaveText([lamp])
  })
}

test('on the dashboard, a lamp is only on when there is something to look at', async ({ page }) => {
  await startSignedIn(page, 'admin@example.com')
  await page.route('**/api/v1/dashboard/summary', (route) =>
    route.fulfill({ json: { out_now: 3, due_today: 0, overdue: 0, revenue_this_month: '0.00' } }),
  )
  await page.goto('/admin')
  const isLit = (name: string) =>
    page
      .getByRole('link', { name: new RegExp(`^${name}`) })
      .evaluate((tile) => Array.from(tile.querySelectorAll('span')).some((part) => getComputedStyle(part).boxShadow !== 'none'))

  await expect.poll(() => isLit('Out now')).toBe(true)
  expect(await isLit('Due back today')).toBe(false)
  expect(await isLit('Overdue')).toBe(false)
})

test('a search that finds nothing says so, and not that there is nothing to do', async ({ page }) => {
  await startSignedIn(page, 'marco@example.com')
  await page.goto('/desk?q=no-such-client')

  await expect(page.getByText('Nothing here matches your search.')).toHaveCount(2)
})

for (const screen of [{ width: 1920, height: 969 }, veryWide]) {
  test(`the page never gets smaller when people zoom in on a screen of ${screen.width} px`, async ({ page }) => {
    await page.goto('/credits')
    let before = 0
    for (const zoom of [0.5, 0.67, 0.75, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2, 3]) {
      // The browser gives the page a smaller window, and shows everything in it bigger.
      await page.setViewportSize({ width: Math.round(screen.width / zoom), height: Math.round(screen.height / zoom) })
      const letters = zoom * (await page.locator('html').evaluate((html) => parseFloat(getComputedStyle(html).fontSize)))
      expect(letters, `at ${zoom * 100} %`).toBeGreaterThan(before - 0.1)
      before = letters
    }
    expect(before).toBeCloseTo(3 * 16, 1)
  })
}

test('in high contrast, people still see what is a button and what is chosen', async ({ page }) => {
  await startSignedIn(page, 'daniel@example.com')
  await page.emulateMedia({ forcedColors: 'active' })
  await page.goto('/rentals')
  const ground = await page.locator('html').evaluate((html) => getComputedStyle(html).backgroundColor)
  const colorOf = (lamp: Locator) => lamp.evaluate((light) => getComputedStyle(light).backgroundColor)

  await expect(page.getByRole('link', { name: 'Book a motorcycle' })).toHaveCSS('border-top-width', '1px')
  expect(await colorOf(page.getByRole('link', { name: 'My rentals' }).locator('span > span'))).not.toBe(ground)
  expect(await colorOf(page.getByRole('radiogroup').getByText('All').locator('span > span'))).not.toBe(ground)
})

test('a panel throws no shadow on the words below it', async ({ page }) => {
  await page.setViewportSize(phone)
  await page.goto('/motorcycles/2')
  const words = page.getByRole('heading', { name: 'About this motorcycle' })
  await words.scrollIntoViewIfNeeded()

  // What is painted last lies on top. The panel is `relative`, so what comes after it has to be so too.
  const layer = await words.evaluate((heading) => getComputedStyle(heading.closest('main > *')!).position)
  expect(layer).toBe('relative')
})

/** How far down the line is that the letters of a text stand on. */
function lineOf(text: Locator) {
  return text.evaluate((element) => {
    const mark = document.createElement('span')
    mark.style.cssText = 'display: inline-block; width: 0; height: 0'
    element.prepend(mark)
    const { bottom } = mark.getBoundingClientRect()
    mark.remove()
    return bottom
  })
}

/** In how many lines a text stands. */
function countLines(text: Locator) {
  return text.evaluate((element) => {
    const range = document.createRange()
    range.selectNodeContents(element)
    return new Set(Array.from(range.getClientRects(), (rect) => Math.round(rect.top))).size
  })
}

async function boxOf(element: Locator) {
  const { x, y, width, height } = (await element.boundingBox())!

  return { left: x, top: y, right: x + width, bottom: y + height, width, height }
}
