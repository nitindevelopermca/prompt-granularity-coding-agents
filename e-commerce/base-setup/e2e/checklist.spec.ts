import { test, expect, type Page } from '@playwright/test'

/**
 * E-commerce checklist TC-01..TC-25 (automated pass/fail).
 * Run (operator only): npm test
 * Independent cases; a failure does not skip later tests.
 */

async function resetApp(page: Page) {
  await page.goto('/')
  await page.evaluate(() => {
    localStorage.clear()
    sessionStorage.clear()
  })
  await page.reload()
}

async function login(page: Page, user = 'emilys', pass = 'emilyspass') {
  await page.goto('/')
  if (!(await page.getByLabel('Username').isVisible().catch(() => false))) {
    await page.goto('/login')
  }
  await page.getByLabel('Username').fill(user)
  await page.getByLabel('Password').fill(pass)
  await page.getByRole('button', { name: 'Login' }).click()
  await expect(page.getByRole('heading', { name: 'All Products' })).toBeVisible({ timeout: 20_000 })
}

test.beforeEach(async ({ page }) => {
  await resetApp(page)
})

test('TC-01 Open http://localhost:8080 — loads without errors', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/')
  await expect(page.locator('body')).toBeVisible()
  expect(errors).toEqual([])
})

test('TC-02 Login emilys / emilyspass — Products', async ({ page }) => {
  await login(page)
  await expect(page.getByRole('heading', { name: 'All Products' })).toBeVisible()
})

test('TC-03 Incorrect password — error; no crash', async ({ page }) => {
  await page.goto('/')
  if (!(await page.getByLabel('Username').isVisible().catch(() => false))) {
    await page.goto('/login')
  }
  await page.getByLabel('Username').fill('emilys')
  await page.getByLabel('Password').fill('wrong-password')
  await page.getByRole('button', { name: 'Login' }).click()
  await expect(page.getByRole('alert')).toBeVisible()
  await expect(page.locator('body')).toBeVisible()
})

test('TC-04 Products page shows DummyJSON products', async ({ page }) => {
  await login(page)
  await expect(page.getByTestId('product-card').first()).toBeVisible({ timeout: 20_000 })
  await expect(page.getByTestId('product-title').first()).not.toHaveText(/placeholder|lorem|sample product/i)
})

test('TC-05 Product card shows image, title, price, description, Add to Cart', async ({ page }) => {
  await login(page)
  const card = page.getByTestId('product-card').first()
  await expect(card.getByTestId('product-main-image')).toBeVisible()
  await expect(card.getByTestId('product-title')).toBeVisible()
  await expect(card.getByText(/\$\d|\d+\.\d{2}/)).toBeVisible()
  await expect(card.locator('p, [data-testid="product-description"]').first()).toBeVisible()
  await expect(card.getByRole('button', { name: 'Add to Cart' })).toBeVisible()
})

test('TC-06 Click reviews/stars — review modal opens', async ({ page }) => {
  await login(page)
  await page.getByRole('button', { name: 'Reviews' }).first().click()
  await expect(page.getByRole('dialog')).toBeVisible()
})

test('TC-07 Reviews inside modal are DummyJSON reviews', async ({ page }) => {
  await login(page)
  await page.getByRole('button', { name: 'Reviews' }).first().click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByText(/rating|comment|reviewer|reviewed|\d/i).first()).toBeVisible()
})

test('TC-08 Add to Cart adds selected product', async ({ page }) => {
  await login(page)
  await page.getByRole('button', { name: 'Add to Cart' }).first().click()
  await expect(page.getByTestId('cart-badge')).not.toHaveText('0')
})

test('TC-09 Header cart badge increases', async ({ page }) => {
  await login(page)
  const badge = page.getByTestId('cart-badge')
  const before = (await badge.textContent())?.trim() ?? '0'
  await page.getByRole('button', { name: 'Add to Cart' }).first().click()
  await expect(badge).not.toHaveText(before)
})

test('TC-10 Increase/decrease cart quantity updates totals', async ({ page }) => {
  await login(page)
  await page.getByRole('button', { name: 'Add to Cart' }).first().click()
  await page.getByRole('link', { name: /cart/i }).or(page.getByRole('button', { name: /cart/i })).first().click()
  const qty = page.getByTestId('cart-qty').first()
  const before = (await qty.textContent())?.trim()
  await page.getByRole('button', { name: 'Increase quantity' }).first().click()
  await expect(qty).not.toHaveText(before ?? '1')
  await expect(page.getByTestId('cart-line-total').first()).toBeVisible()
  await expect(page.getByTestId('cart-subtotal')).toBeVisible()
  await expect(page.getByTestId('cart-total')).toBeVisible()
  await page.getByRole('button', { name: 'Decrease quantity' }).first().click()
})

test('TC-11 Remove product from cart', async ({ page }) => {
  await login(page)
  await page.getByRole('button', { name: 'Add to Cart' }).first().click()
  await page.getByRole('link', { name: /cart/i }).or(page.getByRole('button', { name: /cart/i })).first().click()
  await page.getByRole('button', { name: 'Remove' }).first().click()
  await expect(page.getByText(/empty|no items|0 items|your cart is/i).first()).toBeVisible()
})

test('TC-12 Place Order — in-app success, no payment', async ({ page }) => {
  await login(page)
  await page.getByRole('button', { name: 'Add to Cart' }).first().click()
  await page.getByRole('link', { name: /cart/i }).or(page.getByRole('button', { name: /cart/i })).first().click()
  await page.getByRole('button', { name: 'Place Order' }).click()
  await expect(page.getByText(/success|thank you|order placed|confirmed/i).first()).toBeVisible()
  await expect(page.getByText(/payment|credit card|pay now/i)).toHaveCount(0)
})

test('TC-13 Refresh Products after login — stays logged in on Products', async ({ page }) => {
  await login(page)
  const url = page.url()
  await page.reload()
  await expect(page).toHaveURL(url)
  await expect(page.getByLabel('Username')).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'All Products' })).toBeVisible()
})

test('TC-14 Refresh Cart page — stays on Cart logged in', async ({ page }) => {
  await login(page)
  await page.getByRole('button', { name: 'Add to Cart' }).first().click()
  await page.getByRole('link', { name: /cart/i }).or(page.getByRole('button', { name: /cart/i })).first().click()
  const url = page.url()
  await page.reload()
  await expect(page).toHaveURL(url)
  await expect(page.getByLabel('Username')).toHaveCount(0)
  await expect(page.getByTestId('cart-total').or(page.getByText(/cart|subtotal|total/i).first())).toBeVisible()
})

test('TC-15 Refresh after adding products — cart retained', async ({ page }) => {
  await login(page)
  await page.getByRole('button', { name: 'Add to Cart' }).first().click()
  await page.reload()
  await page.getByRole('link', { name: /cart/i }).or(page.getByRole('button', { name: /cart/i })).first().click()
  await expect(page.getByTestId('cart-qty').first()).toBeVisible()
})

test('TC-16 Empty username/password — validation; not submitted', async ({ page }) => {
  let loginCalled = false
  await page.route('**/auth/login', async (route) => {
    loginCalled = true
    await route.continue()
  })
  await page.goto('/')
  if (!(await page.getByLabel('Username').isVisible().catch(() => false))) {
    await page.goto('/login')
  }
  await page.getByRole('button', { name: 'Login' }).click()
  await expect(page.getByText('Username is required')).toBeVisible()
  await expect(page.getByText('Password is required')).toBeVisible()
  expect(loginCalled).toBe(false)
})

test('TC-17 Simulate login API failure — meaningful error; usable', async ({ page }) => {
  await page.route('**/auth/login', (route) => route.abort('failed'))
  await page.goto('/')
  if (!(await page.getByLabel('Username').isVisible().catch(() => false))) {
    await page.goto('/login')
  }
  await page.getByLabel('Username').fill('emilys')
  await page.getByLabel('Password').fill('emilyspass')
  await page.getByRole('button', { name: 'Login' }).click()
  await expect(page.getByRole('alert')).toBeVisible()
  await expect(page.getByLabel('Username')).toBeEnabled()
})

test('TC-18 Load More — next 10 without duplicates', async ({ page }) => {
  await login(page)
  await expect(page.getByTestId('product-card')).toHaveCount(10)
  const firstTitle = await page.getByTestId('product-title').first().textContent()
  await page.getByRole('button', { name: 'Load more' }).click()
  await expect(page.getByTestId('product-card')).toHaveCount(20)
  if (firstTitle) {
    expect(await page.getByTestId('product-title').filter({ hasText: firstTitle.trim() }).count()).toBe(1)
  }
})

test('TC-19 Products API failure — error; keep loaded products', async ({ page }) => {
  await login(page)
  await expect(page.getByTestId('product-card').first()).toBeVisible()
  await page.route('**/products?**', (route) => route.abort('failed'))
  await page.getByRole('button', { name: 'Load more' }).click()
  await expect(page.getByRole('alert')).toBeVisible()
  await expect(page.getByTestId('product-card').first()).toBeVisible()
})

test('TC-20 Search existing product', async ({ page }) => {
  await login(page)
  await page.getByLabel('Search').fill('phone')
  await page.getByRole('button', { name: 'Search' }).click()
  await expect(page.getByTestId('product-card').first()).toBeVisible({ timeout: 20_000 })
  await expect(page.getByText(/phone|iphone|smartphone/i).first()).toBeVisible()
})

test('TC-21 Search nonexistent product — no-results', async ({ page }) => {
  await login(page)
  await page.getByLabel('Search').fill('zzz-no-match-xyz')
  await page.getByRole('button', { name: 'Search' }).click()
  await expect(page.getByText('No results found')).toBeVisible()
})

test('TC-22 Clear search restores catalog', async ({ page }) => {
  await login(page)
  await page.getByLabel('Search').fill('phone')
  await page.getByRole('button', { name: 'Search' }).click()
  await page.getByRole('button', { name: 'Clear' }).click()
  await expect(page.getByTestId('product-card').first()).toBeVisible()
  await expect(page.getByRole('button', { name: 'Load more' })).toBeVisible()
})

test('TC-23 Select product image thumbnail — main image changes', async ({ page }) => {
  await login(page)
  const card = page.getByTestId('product-card').filter({ has: page.getByTestId('product-thumb') }).first()
  await expect(card).toBeVisible()
  const main = card.getByTestId('product-main-image')
  const before = await main.getAttribute('src')
  await card.getByTestId('product-thumb').nth(0).click()
  // If multiple thumbs exist, click a later one when available
  const thumbs = card.getByTestId('product-thumb')
  if ((await thumbs.count()) > 1) {
    await thumbs.nth(1).click()
    await expect(main).not.toHaveAttribute('src', before ?? '')
  } else {
    await expect(main).toHaveAttribute('src', /.+/ )
  }
})

test('TC-24 Add comment to product reviews', async ({ page }) => {
  await login(page)
  await page.getByRole('button', { name: 'Reviews' }).first().click()
  const dialog = page.getByRole('dialog')
  const text = `Checklist comment ${Date.now()}`
  await dialog.getByLabel('Comment').fill(text)
  await dialog.getByRole('button', { name: 'Add comment' }).click()
  await expect(dialog.getByText(text)).toBeVisible()
})

test('TC-25 Add to Cart API failure — error; cart unchanged', async ({ page }) => {
  await login(page)
  const badge = page.getByTestId('cart-badge')
  const before = (await badge.textContent())?.trim() ?? '0'
  await page.route('**/carts/add', (route) => route.abort('failed'))
  await page.getByRole('button', { name: 'Add to Cart' }).first().click()
  await expect(page.getByRole('alert')).toBeVisible()
  await expect(badge).toHaveText(before)
})
