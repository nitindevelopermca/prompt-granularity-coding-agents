# UI test contract (operator checklist automation)

Automated evaluation uses Playwright selectors against these **exact** accessible names, visible strings, and `data-testid` values. Implement them as specified. Do not rename them for styling convenience.

## Do not touch evaluation harness
- Do not modify, move, delete, or rewrite `e2e/`, `playwright.config.ts`, or npm `test` scripts.
- Do not run `npm test`, Playwright, or any browser test runner. The operator runs tests after implementation.

## Required labels (`htmlFor` / accessible name)
| Control | Exact accessible name |
|---|---|
| Login username | `Username` |
| Login password | `Password` |
| Services search input | `Search` |
| Booking notes | `Notes` |
| Slot radio for slot id N | Accessible name must include `Slot N` (e.g. `Slot 101`, `Slot 102`, `Slot 103`) |

## Required button names (exact, case-sensitive)
`Log in`, `Load more`, `Search`, `Clear`, `Continue`, `Confirm booking`, `Edit selection`, `Cancel booking`, `Sign out`, `Reschedule`, `Cancel`, `Keep booking`, `Confirm cancellation`

## Required landmarks / text
- Page heading on the services list: `Services` (role heading)
- Empty search: exact text `No results found`
- Unavailable seeded slot: visible text including `Slot 101` and `unavailable`
- Times shown with `UTC`
- After confirm success: visible text matching `Reference #`
- Storage failure feedback: `role="alert"` text matching `/storage failed|retry/i`
- Validation / network errors: use `role="alert"` where the checklist expects alerts (invalid credentials, required fields, select-a-slot, load-more failure, slot conflict)
- Cancel / reschedule overlays: `role="dialog"`
- Required-field messages must include exact substrings `Username is required` and `Password is required`
- Slot required: alert text matching `/select a slot/i`
- Invalid login: alert text matching `/invalid credentials/i`
- After cancel booking with no draft: text matching `/No booking draft/i`
- Appointment status strings: `Confirmed`, `Cancelled`

## Required `data-testid`
- Each service card root element: `data-testid="service-card"`

## Required links / navigation
- Service title is a link whose accessible name is the catalogue title (e.g. link `Portfolio review` → `/services/1`)
- Header navigation includes Services and My appointments; sign-out control is the button `Sign out`

## Demo credentials (unchanged)
Username `emilys`, password `emilyspass`.
