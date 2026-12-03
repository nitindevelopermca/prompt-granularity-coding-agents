# UI test contract (operator checklist automation)

Automated evaluation uses Playwright against these **exact** accessible names, visible strings, and `data-testid` values. Implement them as specified. Do not rename them for styling convenience.

## Do not touch evaluation harness
- Do not modify, move, delete, or rewrite `e2e/`, `playwright.config.ts`, or npm `test` scripts.
- Do not run `npm test`, Playwright, or any browser test runner. The operator runs tests after implementation.

## Base-setup rule
Build on this Vite + React + TypeScript working folder. `src/` starts empty/minimal. Modify application source under `src/` (and related app assets) only.

## Required labels (accessible name)
| Control | Exact accessible name |
|---|---|
| Login username | `Username` |
| Login password | `Password` |
| Issues search | `Search` |
| New issue title | `Title` |
| New issue / edit description | `Description` |
| Priority | `Priority` |
| Assignee | `Assignee` |
| Status | `Status` |
| Comment box | `Comment` |

## Required button / control names (exact)
`Log in`, `Load more`, `Search`, `Clear`, `Sign out`, `Create`, `Save`, `Resolve`, `Confirm`, `Cancel`, `New issue`, `Add comment`

## Required landmarks / text
- After login, Issues destination; heading or primary landmark text includes `Issues`
- Empty search: exact text `No results found`
- Required empty login: `Username is required` and `Password is required`
- Invalid credentials / network / storage / load-more failures: `role="alert"` with meaningful retryable text (`/invalid credentials|try again|failed|retry|network|storage/i` as appropriate)
- Whitespace comment blocked with validation text matching `/required|invalid|empty|whitespace|enter a comment/i`
- Not found for `/issues/99999`: text matching `/not found|does not exist|unknown|404/i`
- Status strings used in UI: `Open`, `In progress`, `Resolved`, `Unassigned`, and priority option/label `High`
- Resolve flow uses `role="dialog"` named accessibly (e.g. Resolve issue); Escape/Cancel must not mutate; Confirm persists `Resolved`

## Required `data-testid`
| Element | data-testid |
|---|---|
| Each issue list row / card root | `issue-row` |
| Issue title in a row | `issue-title` |
| Status badge text node/container | `issue-status` |
| Priority badge text node/container | `issue-priority` |

## Required links / navigation
- Header nav includes `Issues` and `New issue`
- Opening issue 1 uses a link/control to `/issues/1`
- Back from not-found returns to Issues (`/issues`)

## Routes
`/login`, `/issues`, `/issues/:id`, `/issues/new`

## Demo credentials
Username `emilys`, password `emilyspass`.
