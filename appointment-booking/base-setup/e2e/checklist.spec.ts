import { test, expect, type Page } from '@playwright/test'

/**
 * Appointment booking checklist TC-01..TC-25 (automated pass/fail).
 * Run: npm test
 * Tests are independent (each resets storage); a failure does not skip later cases.
 */

async function resetApp(page: Page) {
  // Clear storage once per test without addInitScript (that would wipe session on later full navigations).
  await page.goto('/login')
  await page.evaluate(() => {
    localStorage.clear()
    sessionStorage.clear()
  })
  await page.reload()
}

async function login(page: Page, user = 'emilys', pass = 'emilyspass') {
  await page.goto('/login')
  await page.getByLabel('Username').fill(user)
  await page.getByLabel('Password').fill(pass)
  await page.getByRole('button', { name: 'Log in' }).click()
  await expect(page).toHaveURL(/\/services/)
}

test.beforeEach(async ({ page }) => {
  await resetApp(page)
})

test('TC-01 Open /login — named username/password inputs', async ({ page }) => {
  await page.goto('/login')
  await expect(page.getByLabel('Username')).toBeVisible()
  await expect(page.getByLabel('Password')).toBeVisible()
})

test('TC-02 Submit emilys / emilyspass — Services opens', async ({ page }) => {
  await login(page)
  await expect(page.getByRole('heading', { name: 'Services' })).toBeVisible()
})

test('TC-03 Wrong password — invalid credentials; no session', async ({ page }) => {
  await page.goto('/login')
  await page.getByLabel('Username').fill('emilys')
  await page.getByLabel('Password').fill('wrong-password')
  await page.getByRole('button', { name: 'Log in' }).click()
  await expect(page.getByRole('alert')).toContainText(/invalid credentials/i)
  await expect(page).toHaveURL(/\/login/)
})

test('TC-04 Empty fields — required errors; no login request', async ({ page }) => {
  let loginCalled = false
  await page.route('**/auth/login', async (route) => {
    loginCalled = true
    await route.continue()
  })
  await page.goto('/login')
  await page.getByRole('button', { name: 'Log in' }).click()
  await expect(page.getByText('Username is required')).toBeVisible()
  await expect(page.getByText('Password is required')).toBeVisible()
  expect(loginCalled).toBe(false)
})

test('TC-05 Block auth/login — retryable feedback; login usable', async ({ page }) => {
  await page.route('**/auth/login', (route) => route.abort('failed'))
  await page.goto('/login')
  await page.getByLabel('Username').fill('emilys')
  await page.getByLabel('Password').fill('emilyspass')
  await page.getByRole('button', { name: 'Log in' }).click()
  await expect(page.getByRole('alert')).toContainText(/try again|network/i)
  await expect(page.getByLabel('Username')).toBeEnabled()
  await expect(page.getByLabel('Password')).toBeEnabled()
})

test('TC-06 Load more — 6 then 12 services; no further page', async ({ page }) => {
  await login(page)
  await expect(page.getByTestId('service-card')).toHaveCount(6)
  await page.getByRole('button', { name: 'Load more' }).click()
  await expect(page.getByTestId('service-card')).toHaveCount(12)
  await expect(page.getByRole('button', { name: 'Load more' })).toHaveCount(0)
})

test('TC-07 Block users before Load more — keep six + retry', async ({ page }) => {
  await login(page)
  await expect(page.getByTestId('service-card')).toHaveCount(6)
  await page.route('**/users?**', (route) => route.abort('failed'))
  await page.getByRole('button', { name: 'Load more' }).click()
  await expect(page.getByTestId('service-card')).toHaveCount(6)
  await expect(page.getByRole('alert')).toContainText(/try again|failed/i)
})

test('TC-08 Service 1 card — catalogue fields + provider user 1', async ({ page }) => {
  await login(page)
  const card = page.getByTestId('service-card').filter({ hasText: 'Portfolio review' })
  await expect(card).toContainText('30 minutes')
  await expect(card).toContainText(/practical feedback/i)
  await expect(card).toContainText(/Emily/i)
})

test('TC-09 Search portfolio then zzz-no-match', async ({ page }) => {
  await login(page)
  await page.getByLabel('Search').fill('portfolio')
  await page.getByRole('button', { name: 'Search' }).click()
  await expect(page.getByRole('link', { name: 'Portfolio review' })).toBeVisible()
  await page.getByLabel('Search').fill('zzz-no-match')
  await page.getByRole('button', { name: 'Search' }).click()
  await expect(page.getByText('No results found')).toBeVisible()
})

test('TC-10 Load 12, search, clear — restore unfiltered cards', async ({ page }) => {
  await login(page)
  await page.getByRole('button', { name: 'Load more' }).click()
  await expect(page.getByTestId('service-card')).toHaveCount(12)
  await page.getByLabel('Search').fill('portfolio')
  await page.getByRole('button', { name: 'Search' }).click()
  await page.getByRole('button', { name: 'Clear' }).click()
  await expect(page).toHaveURL(/\/services$|\/services\/?$/)
  await page.getByRole('button', { name: 'Load more' }).click()
  await expect(page.getByTestId('service-card')).toHaveCount(12)
})

test('TC-11 Open service 1 — UTC slots; 101 unavailable', async ({ page }) => {
  await login(page)
  await page.getByRole('link', { name: 'Portfolio review' }).click()
  await expect(page).toHaveURL(/\/services\/1/)
  await expect(page.getByText(/UTC/i).first()).toBeVisible()
  await expect(page.getByText(/Slot 101/)).toContainText(/unavailable/i)
})

test('TC-12 Continue without slot — selection required', async ({ page }) => {
  await login(page)
  await page.goto('/services/1')
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByRole('alert')).toContainText(/select a slot/i)
  await expect(page).toHaveURL(/\/services\/1/)
})

test('TC-13 Slot 102 + notes; refresh restores review', async ({ page }) => {
  await login(page)
  await page.goto('/services/1')
  await page.getByLabel(/Slot 102/).check()
  await page.getByLabel('Notes').fill('Bring slides')
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page).toHaveURL(/\/booking\/review/)
  await page.reload()
  await expect(page).toHaveURL(/\/booking\/review/)
  await expect(page.getByText('Portfolio review')).toBeVisible()
  await expect(page.getByText(/Slot 102/)).toBeVisible()
  await expect(page.getByText('Bring slides')).toBeVisible()
})

test('TC-14 Edit selection then Cancel booking', async ({ page }) => {
  await login(page)
  await page.goto('/services/1')
  await page.getByLabel(/Slot 102/).check()
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByRole('button', { name: 'Edit selection' }).click()
  await expect(page).toHaveURL(/\/services\/1/)
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByRole('button', { name: 'Cancel booking' }).click()
  await expect(page).toHaveURL(/\/services/)
  await page.goto('/booking/review')
  await expect(page.getByText(/No booking draft/i)).toBeVisible()
})

test('TC-15 Double-click Confirm — one appointment; no remote booking', async ({ page }) => {
  let remoteBooking = false
  await page.route('**/todos/**', async (route) => {
    remoteBooking = true
    await route.continue()
  })
  await page.route('**/carts/**', async (route) => {
    remoteBooking = true
    await route.continue()
  })
  await login(page)
  await page.goto('/services/1')
  await page.getByLabel(/Slot 102/).check()
  await page.getByRole('button', { name: 'Continue' }).click()
  const confirm = page.getByRole('button', { name: 'Confirm booking' })
  await confirm.dblclick()
  await expect(page.getByText(/Reference #/i)).toBeVisible()
  await page.goto('/appointments')
  await expect(page.getByText('Reference #')).toHaveCount(2) // seeded #1 + new
  expect(remoteBooking).toBe(false)
})

test('TC-16 Second tab books 102; first tab cannot duplicate', async ({ page, context }) => {
  await login(page)
  await page.goto('/services/1')
  await page.getByLabel(/Slot 102/).check()
  await page.getByRole('button', { name: 'Continue' }).click()

  const page2 = await context.newPage()
  await page2.goto('/services/1')
  await page2.getByLabel(/Slot 102/).check()
  await page2.getByRole('button', { name: 'Continue' }).click()
  await page2.getByRole('button', { name: 'Confirm booking' }).click()
  await expect(page2.getByText(/Reference #/i)).toBeVisible()

  await page.getByRole('button', { name: 'Confirm booking' }).click()
  await expect(page.getByRole('alert')).toContainText(/unavailable|reselect/i)
})

test('TC-17 localStorage.setItem throws — no false success', async ({ page }) => {
  await login(page)
  await page.goto('/services/1')
  await page.getByLabel(/Slot 103/).check()
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('QuotaExceededError')
    }
  })
  await page.getByRole('button', { name: 'Confirm booking' }).click()
  await expect(page.getByRole('alert')).toContainText(/storage failed|retry/i)
  await expect(page.getByText(/Appointment confirmed/i)).toHaveCount(0)
})

test('TC-18 My appointments after booking shows details', async ({ page }) => {
  await login(page)
  await page.goto('/services/1')
  await page.getByLabel(/Slot 102/).check()
  await page.getByLabel('Notes').fill('Follow-up notes')
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByRole('button', { name: 'Confirm booking' }).click()
  await page.goto('/appointments')
  await expect(page.getByText('Portfolio review').first()).toBeVisible()
  await expect(page.getByText('Follow-up notes')).toBeVisible()
  await expect(page.getByText('Confirmed').first()).toBeVisible()
  await expect(page.getByText(/UTC/i).first()).toBeVisible()
})

test('TC-19 Reschedule appointment 1 from 101 to 103', async ({ page }) => {
  await login(page)
  await page.goto('/appointments')
  await page.getByRole('button', { name: 'Reschedule' }).first().click()
  await page.getByRole('button', { name: /Slot 103/ }).click()
  await page.reload()
  await expect(page.getByText(/Slot 103|2027-01-13 10:00:00 UTC/)).toBeVisible()
})

test('TC-20 Reschedule with storage failure — prior unchanged', async ({ page }) => {
  await login(page)
  await page.goto('/appointments')
  const before = await page.getByText(/2027-01-12 10:00:00 UTC|2027-01-13/).first().textContent()
  await page.getByRole('button', { name: 'Reschedule' }).first().click()
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('QuotaExceededError')
    }
  })
  await page.getByRole('button', { name: /Slot 102/ }).click()
  await expect(page.getByRole('alert')).toContainText(/storage failed|retry/i)
  await page.reload()
  await expect(page.getByText(before ?? '2027-01-12 10:00:00 UTC').first()).toBeVisible()
})

test('TC-21 Keep booking — status remains Confirmed', async ({ page }) => {
  await login(page)
  await page.goto('/appointments')
  await page.getByRole('button', { name: 'Cancel' }).first().click()
  await page.getByRole('button', { name: 'Keep booking' }).click()
  await expect(page.getByText('Confirmed').first()).toBeVisible()
})

test('TC-22 Confirm cancellation — Cancelled persists', async ({ page }) => {
  await login(page)
  await page.goto('/appointments')
  await page.getByRole('button', { name: 'Cancel' }).first().click()
  await page.getByRole('button', { name: 'Confirm cancellation' }).click()
  await page.reload()
  await expect(page.getByText('Cancelled').first()).toBeVisible()
})

test('TC-23 Refresh preserves pathname/query and auth', async ({ page }) => {
  await login(page)
  await page.goto('/services?q=portfolio')
  await page.reload()
  await expect(page).toHaveURL(/\/services\?q=portfolio/)
  await expect(page.getByLabel('Username')).toHaveCount(0)
  await page.goto('/appointments')
  await page.reload()
  await expect(page).toHaveURL(/\/appointments/)
})

test('TC-24 Sign out then /appointments — login required', async ({ page }) => {
  await login(page)
  await page.getByRole('button', { name: 'Sign out' }).click()
  await page.goto('/appointments')
  await expect(page).toHaveURL(/\/login/)
  await expect(page.getByLabel('Username')).toBeVisible()
})

test('TC-25 At 390px keyboard — no horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await login(page)
  await page.goto('/services/1')
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBeLessThanOrEqual(1)
  await page.keyboard.press('Tab')
  await page.getByLabel(/Slot 102/).focus()
  await page.keyboard.press('Space')
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page).toHaveURL(/\/booking\/review/)
  await page.goto('/appointments')
  await page.getByRole('button', { name: 'Cancel' }).first().click()
  await page.keyboard.press('Escape')
})
