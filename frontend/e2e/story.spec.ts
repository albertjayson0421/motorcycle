import { expect, test, type Page } from '@playwright/test'
import { plusDays, shopToday } from './dates'
import { desktop, newPerson, phone, signIn } from './people'

/**
 * The whole story, with three people in three browsers. It leaves one finished rental behind in the demo data, and the
 * motorcycle is free again at the end, so the test can run as often as you like.
 */
test('a client books, an agent checks the motorcycle out and in, and an admin sees the result', async ({ browser, request }) => {
  const today = await shopToday(request)
  const client = await newPerson(browser, phone)
  const agent = await newPerson(browser, phone)
  const admin = await newPerson(browser, desktop)
  let reference = ''
  let price = 0
  let revenueBefore = 0

  await test.step('An admin looks at the revenue', async () => {
    await admin.goto('/login')
    await signIn(admin, 'admin@example.com')
    await expect(admin).toHaveURL('/admin')
    revenueBefore = await revenue(admin)
  })

  await test.step('A client finds a motorcycle and books it', async () => {
    await client.goto('/')
    await client.getByLabel('Start date').fill(today)
    await client.getByLabel('Return date').fill(plusDays(today, 2))
    await expect(client.getByText('free on your dates')).toBeVisible()
    await client.getByRole('main').getByRole('listitem').first().getByRole('link').click()

    await client.getByRole('link', { name: 'Sign in to book' }).click()
    await signIn(client, 'daniel@example.com')
    await client.getByRole('button', { name: 'Book', exact: true }).click()

    await expect(client.getByText(/^Booked\. The reference is R-/)).toBeVisible()
    reference = (await client.getByText(/^Booked\. The reference is R-/).innerText()).match(/R-\w+/)?.[0] ?? ''
    await expect(client.getByText('Reserved', { exact: true })).toBeVisible()
    price = amount(await client.getByText('Total', { exact: true }).locator('xpath=..').innerText())
    expect(price).toBeGreaterThan(0)
  })

  let reading = 0
  await test.step('An agent finds the rental and checks the motorcycle out', async () => {
    await agent.goto('/login')
    await signIn(agent, 'marco@example.com')
    await expect(agent).toHaveURL('/desk')
    await openFromDesk(agent, reference, 'Check out')

    const hint = await agent.getByText(/^Last reading:/).innerText()
    reading = Number(hint.replace(/\D/g, ''))
    await recordHandover(agent, 'Check out', reading + 5, 'Full', 'Small scratch on the tank.')
    await expect(agent.getByText(`${reference} is checked out.`)).toBeVisible()
  })

  await test.step('The client sees that the motorcycle is out', async () => {
    await client.reload()
    await expect(client.getByText('Active', { exact: true })).toBeVisible()
    await expect(client.getByText('Small scratch on the tank.')).toBeVisible()
    await expect(client.getByRole('button', { name: 'Cancel reservation' })).toBeHidden()
  })

  await test.step('The agent checks it in again, and sees what the client has to pay', async () => {
    await openFromDesk(agent, reference, 'Check in')
    await recordHandover(agent, 'Check in', reading + 125, '½', '')
    await expect(agent.getByText('Completed', { exact: true })).toBeVisible()
    expect(amount(await agent.getByText('Final price').locator('xpath=..').innerText())).toBe(price)
  })

  await test.step('The admin sees the rental and the money', async () => {
    await admin.reload()
    expect(await revenue(admin)).toBeCloseTo(revenueBefore + price, 2)

    await admin.getByRole('link', { name: 'Rentals', exact: true }).click()
    await admin.getByLabel('Search').fill(reference)
    await admin.getByRole('link', { name: `Open rental ${reference}` }).click()
    await expect(admin.getByText('Daniel Ong')).toBeVisible()
    await expect(admin.getByText('Marco Reyes')).toHaveCount(2)
    await expect(admin.getByText('(120 km ridden)')).toBeVisible()
  })
})

async function openFromDesk(agent: Page, reference: string, action: 'Check out' | 'Check in') {
  await agent.getByLabel('Find a rental').fill(reference)
  const rental = agent.getByRole('listitem').filter({ hasText: reference })
  await rental.getByRole('link', { name: action, exact: true }).click()
}

async function recordHandover(agent: Page, action: 'Check out' | 'Check in', odometer: number, fuel: string, notes: string) {
  await agent.getByLabel('Odometer').fill(String(odometer))
  await agent.getByText(fuel, { exact: true }).click()
  await agent.getByLabel('Condition').fill(notes)
  await agent.getByRole('button', { name: action, exact: true }).click()
}

async function revenue(admin: Page): Promise<number> {
  const tile = admin.getByRole('link', { name: /Revenue in/ })
  // Until the numbers are there, it shows dots.
  await expect(tile).toContainText(/\d\.\d{2}/)
  return amount(await tile.innerText())
}

/** "Total $48.00" becomes 48. */
function amount(text: string): number {
  return Number(text.match(/[\d,]+\.\d{2}/)?.[0].replaceAll(',', ''))
}
