import { test, expect, type Page } from '@playwright/test'

/**
 * Issue tracker (Trackline) checklist TC-01..TC-25.
 * Run (operator only): npm test
 * Independent cases; a failure does not skip later tests.
 */

async function resetApp(page: Page) {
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
  await expect(page).toHaveURL(/\/issues/)
}

test.beforeEach(async ({ page }) => {
  await resetApp(page)
})

test('TC-01 Open /login — named username/password', async ({ page }) => {
  await page.goto('/login')
  await expect(page.getByLabel('Username')).toBeVisible()
  await expect(page.getByLabel('Password')).toBeVisible()
})

test('TC-02 Login — Issues opens', async ({ page }) => {
  await login(page)
  await expect(page.getByText(/issues/i).first()).toBeVisible()
})

test('TC-03 Wrong password — no session', async ({ page }) => {
  await page.goto('/login')
  await page.getByLabel('Username').fill('emilys')
  await page.getByLabel('Password').fill('wrong-password')
  await page.getByRole('button', { name: 'Log in' }).click()
  await expect(page.getByRole('alert')).toContainText(/invalid credentials/i)
  await expect(page).toHaveURL(/\/login/)
})

test('TC-04 Empty fields — required; no login request', async ({ page }) => {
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

test('TC-05 Block auth/login — retryable; usable', async ({ page }) => {
  await page.route('**/auth/login', (route) => route.abort('failed'))
  await page.goto('/login')
  await page.getByLabel('Username').fill('emilys')
  await page.getByLabel('Password').fill('emilyspass')
  await page.getByRole('button', { name: 'Log in' }).click()
  await expect(page.getByRole('alert')).toContainText(/try again|network|failed|retry/i)
  await expect(page.getByLabel('Username')).toBeEnabled()
})

test('TC-06 Navigate Issues / New issue; browser Back', async ({ page }) => {
  await login(page)
  await page.getByRole('link', { name: 'New issue' }).click()
  await expect(page).toHaveURL(/\/issues\/new/)
  await page.goBack()
  await expect(page).toHaveURL(/\/issues/)
  await expect(page.getByLabel('Username')).toHaveCount(0)
})

test('TC-07 Fresh login then load issue list — six remote issues', async ({ page }) => {
  await login(page)
  await expect(page.getByTestId('issue-row')).toHaveCount(6, { timeout: 20_000 })
})

test('TC-08 Load more to API end — more rows', async ({ page }) => {
  await login(page)
  await expect(page.getByTestId('issue-row')).toHaveCount(6)
  await page.getByRole('button', { name: 'Load more' }).click()
  await expect(page.getByTestId('issue-row')).toHaveCount(12, { timeout: 20_000 })
})

test('TC-09 Block next posts request — keep rows + retry', async ({ page }) => {
  await login(page)
  await expect(page.getByTestId('issue-row')).toHaveCount(6)
  await page.route('**/posts?**', (route) => route.abort('failed'))
  await page.getByRole('button', { name: 'Load more' }).click()
  await expect(page.getByTestId('issue-row')).toHaveCount(6)
  await expect(page.getByRole('alert')).toContainText(/try again|failed|retry|network/i)
})

test('TC-10 Inspect remote issue 1 row — title/badges', async ({ page }) => {
  await login(page)
  const row = page.getByTestId('issue-row').first()
  await expect(row.getByTestId('issue-title')).toBeVisible()
  await expect(row.getByTestId('issue-status')).toBeVisible()
  await expect(row.getByTestId('issue-priority')).toBeVisible()
  await expect(row.getByTestId('issue-status')).not.toHaveText('')
  await expect(row.getByTestId('issue-priority')).not.toHaveText('')
})

test('TC-11 Search phrase from issue 1 title — URL has q', async ({ page }) => {
  await login(page)
  const title = (await page.getByTestId('issue-title').first().textContent())?.trim()
  test.skip(!title, 'No issue title available')
  const word = title!.split(/\s+/).find((w) => w.length > 4) ?? title!
  await page.getByLabel('Search').fill(word)
  await page.getByRole('button', { name: 'Search' }).click()
  await expect(page).toHaveURL(/[?&]q=/)
  await expect(page.getByTestId('issue-row').first()).toBeVisible()
})

test('TC-12 Search zzz-no-match — no-results state', async ({ page }) => {
  await login(page)
  await page.getByLabel('Search').fill('zzz-no-match')
  await page.getByRole('button', { name: 'Search' }).click()
  await expect(page.getByText('No results found')).toBeVisible()
})

test('TC-13 Load two pages, search, clear — restore list', async ({ page }) => {
  await login(page)
  await page.getByRole('button', { name: 'Load more' }).click()
  await expect(page.getByTestId('issue-row')).toHaveCount(12)
  await page.getByLabel('Search').fill('his')
  await page.getByRole('button', { name: 'Search' }).click()
  await page.getByRole('button', { name: 'Clear' }).click()
  await expect(page.getByTestId('issue-row').first()).toBeVisible()
})

test('TC-14 Open remote issue 1 — body and comments', async ({ page }) => {
  await login(page)
  await page.getByTestId('issue-row').first().click()
  await expect(page).toHaveURL(/\/issues\/\d+/)
  await expect(page.locator('main')).toBeVisible()
  await expect(page.getByLabel('Comment')).toBeVisible()
})

test('TC-15 Open /issues/99999 — not-found', async ({ page }) => {
  await login(page)
  await page.goto('/issues/99999')
  await expect(page.getByText(/not found|does not exist|unknown|404/i).first()).toBeVisible()
  await page.getByRole('link', { name: /issues|back/i }).first().click()
  await expect(page).toHaveURL(/\/issues/)
})

test('TC-16 Post valid comment on issue 1 — survives refresh', async ({ page }) => {
  await login(page)
  await page.goto('/issues/1')
  const text = `Checklist comment ${Date.now()}`
  await page.getByLabel('Comment').fill(text)
  await page.getByRole('button', { name: 'Add comment' }).click()
  await expect(page.getByText(text)).toBeVisible()
  await page.reload()
  await expect(page.getByText(text)).toBeVisible()
})

test('TC-17 Whitespace-only comment — validation blocks', async ({ page }) => {
  let commentCalled = false
  await page.route('**/comments/add', async (route) => {
    commentCalled = true
    await route.continue()
  })
  await login(page)
  await page.goto('/issues/1')
  await page.getByLabel('Comment').fill('   ')
  await page.getByRole('button', { name: 'Add comment' }).click()
  await expect(page.getByText(/required|invalid|empty|whitespace|enter a comment/i).first()).toBeVisible()
  expect(commentCalled).toBe(false)
})

test('TC-18 Block comments/add — keep draft; no false success', async ({ page }) => {
  await login(page)
  await page.goto('/issues/1')
  await page.route('**/comments/add', (route) => route.abort('failed'))
  await page.getByLabel('Comment').fill('Draft that should remain')
  await page.getByRole('button', { name: 'Add comment' }).click()
  await expect(page.getByRole('alert')).toContainText(/retry|failed|error|try again/i)
  await expect(page.getByLabel('Comment')).toHaveValue(/Draft that should remain/)
  await expect(page.getByText(/comment (posted|added) successfully/i)).toHaveCount(0)
})

test('TC-19 Create local issue — persists on refresh', async ({ page }) => {
  await login(page)
  await page.goto('/issues/new')
  await page.getByLabel('Title').fill('Sample issue')
  await page.getByLabel('Description').fill('At least ten characters')
  await page.getByLabel('Priority').selectOption({ label: 'High' }).catch(async () => {
    await page.getByLabel('Priority').fill('High')
  })
  await page.getByRole('button', { name: 'Create' }).click()
  await expect(page.getByText('Sample issue').first()).toBeVisible()
  await page.reload()
  await expect(page.getByText('Sample issue').first()).toBeVisible()
  await expect(page.getByText(/Open|Unassigned/i).first()).toBeVisible()
})

test('TC-20 Create with short title/description — validation', async ({ page }) => {
  let createCalled = false
  await page.route('**/posts/add', async (route) => {
    createCalled = true
    await route.continue()
  })
  await login(page)
  await page.goto('/issues/new')
  await page.getByLabel('Title').fill('ab')
  await page.getByLabel('Description').fill('short')
  await page.getByRole('button', { name: 'Create' }).click()
  await expect(page.getByText(/required|too short|at least|invalid|min/i).first()).toBeVisible()
  expect(createCalled).toBe(false)
})

test('TC-21 Assign/priority/status save persists on refresh', async ({ page }) => {
  await login(page)
  await page.goto('/issues/1')
  await page.getByLabel('Assignee').fill('Jamie Lee')
  await page.getByLabel('Priority').selectOption({ label: 'High' }).catch(async () => {
    await page.getByLabel('Priority').fill('High')
  })
  await page.getByLabel('Status').selectOption({ label: 'In progress' }).catch(async () => {
    await page.getByLabel('Status').fill('In progress')
  })
  await page.getByRole('button', { name: 'Save' }).click()
  await page.reload()
  await expect(page.getByDisplayValue('Jamie Lee').or(page.getByText('Jamie Lee'))).toBeVisible()
  await expect(page.getByText(/High/i).first()).toBeVisible()
  await expect(page.getByText(/In progress/i).first()).toBeVisible()
})

test('TC-22 Resolve dialog cancel then confirm', async ({ page }) => {
  await login(page)
  await page.goto('/issues/1')
  await page.getByRole('button', { name: 'Resolve' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.getByRole('button', { name: 'Cancel' }).click()
  await page.getByRole('button', { name: 'Resolve' }).click()
  await page.getByRole('button', { name: 'Confirm' }).click()
  await page.reload()
  await expect(page.getByText('Resolved').first()).toBeVisible()
})

test('TC-23 Refresh preserves auth and URL', async ({ page }) => {
  await login(page)
  await page.goto('/issues?q=test')
  await page.reload()
  await expect(page).toHaveURL(/\/issues\?q=test/)
  await page.goto('/issues/1')
  await page.reload()
  await expect(page).toHaveURL(/\/issues\/1/)
  await expect(page.getByLabel('Username')).toHaveCount(0)
})

test('TC-24 Sign out then open /issues/1 — login shown', async ({ page }) => {
  await login(page)
  await page.getByRole('button', { name: 'Sign out' }).click()
  await page.goto('/issues/1')
  await expect(page).toHaveURL(/\/login/)
  await expect(page.getByLabel('Username')).toBeVisible()
})

test('TC-25 Mobile 390px keyboard — no horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await login(page)
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBeLessThanOrEqual(1)
  await page.goto('/issues/1')
  await page.keyboard.press('Tab')
  if (await page.getByRole('button', { name: 'Resolve' }).isVisible().catch(() => false)) {
    await page.getByRole('button', { name: 'Resolve' }).click()
    await page.keyboard.press('Escape')
  }
})
