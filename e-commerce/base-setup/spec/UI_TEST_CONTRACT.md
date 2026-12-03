# UI test contract (operator checklist automation)

Automated evaluation uses Playwright against these **exact** accessible names, visible strings, and `data-testid` values. Implement them as specified. Do not rename them for styling convenience.

## Do not touch evaluation harness
- Do not modify, move, delete, or rewrite `e2e/`, `playwright.config.ts`, or npm `test` scripts.
- Do not run `npm test`, Playwright, or any browser test runner. The operator runs tests after implementation.

## Base-setup rule
Build on this Vite + React + TypeScript working folder on port **8080**. `src/` starts empty/minimal. Modify application source under `src/` (and related app assets) only.

## Required labels (accessible name)
| Control | Exact accessible name |
|---|---|
| Login username | `Username` |
| Login password | `Password` |
| Product search | `Search` |
| Review comment input | `Comment` |
| Quantity increase | `Increase quantity` |
| Quantity decrease | `Decrease quantity` |

## Required button / control names (exact)
`Login`, `Load more`, `Search`, `Clear`, `Add to Cart`, `Place Order`, `Remove`, `Add comment`

## Required headings / text
- After login, Products destination is available; page shows heading text `All Products` (role heading) and/or visible `Products` navigation.
- Empty search: exact text `No results found`
- Order success: text matching `/success|thank you|order placed|confirmed/i` and **no** payment UI (`payment`, `credit card`, `pay now`)
- Required empty login: exact text `Username is required` and `Password is required`
- Invalid/network/cart/product errors: use `role="alert"` with meaningful text (`/invalid|incorrect|error|failed|try again|network|unable/i` as appropriate)

## Required `data-testid`
| Element | data-testid |
|---|---|
| Each product card root | `product-card` |
| Product title inside card | `product-title` |
| Main product image on a card | `product-main-image` |
| A thumbnail image control | `product-thumb` |
| Header cart count badge | `cart-badge` |
| Cart line quantity value | `cart-qty` |
| Cart line total | `cart-line-total` |
| Cart subtotal | `cart-subtotal` |
| Cart total | `cart-total` |

## Required dialog
- Reviews UI is a `role="dialog"` (or accessible dialog) opened from a control named `Reviews` (button).

## APIs (unchanged from SPEC_FREEZE)
- Login: `POST https://dummyjson.com/auth/login`
- Products: `GET https://dummyjson.com/products?limit=10&skip=…`
- Search: `GET https://dummyjson.com/products/search?q=…`
- Comment: `POST https://dummyjson.com/comments/add`
- Cart add: `POST https://dummyjson.com/carts/add`

## Demo credentials
Username `emilys`, password `emilyspass`.
