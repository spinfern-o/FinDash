# Remove Stock From Every Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** No page of FinDash shows, links to, or serves the stock workspace, whether or not `FINDASH_APP_OPEN=1`, and a second (red-team) agent confirms it cannot be reached.

**Architecture:** Keep the stock source files, API and database untouched (smallest change, reversible). Remove every visible stock entry point from the page sources and `tools/build-pages.py`, then regenerate. Make `/stock` permanently closed in `backend/lib/app-gate.js`, so the existing middleware 307s it to `/waitlist` even when the app is open. A separate red-team agent attacks the closure.

**Tech Stack:** Node (`node:test`), Vercel Routing Middleware, static HTML in `frontend/`, `tools/build-pages.py`.

**Spec:** The user's request in this conversation ("remove the stock from every page currently. deploy second agent to try to get into the stock page. review all code"). No separate spec file.

## Global Constraints

- Never hand-edit generated blocks (`page-head`, `site-nav`, `site-footer`, `glossary` markers, `backend/lib/markdown-pages.js`, `frontend/.well-known/agent-skills/`, `frontend/schema-feed.jsonl`): change the source, run `python3 tools/build-pages.py`. (AGENTS.md)
- Describe FinDash only as what it does; no accounting, bookkeeping, invoicing, payments, payroll, tax or cash-flow wording. (AGENTS.md)
- Code is plain named `function`s, a comment saying what each is for, whole-word names, small files. (AGENTS.md)
- Don't skip, disable or weaken a test to get it passing: tests about stock are deleted or rewritten only where this plan says the behavior is intentionally removed. (AGENTS.md)
- Run `npm test` before pushing. Do not push or deploy without the user's go-ahead.

## Open Decision (confirm before Task 3)

"Remove the stock" is read as **remove it from the pages and close `/stock`**, not delete the code, API (`/api/inventory`) or migrations. Deleting those is a larger, harder-to-undo change. If you want the files gone, say so and add a Task 6.

## Review Focus

- `/stock` written other ways (`/stock.html`, `/stock/`, `/Stock`, `//stock`, `/stock%2F`, `/stock?x=1`, `/stock;a`) must still redirect to `/waitlist`.
- `FINDASH_APP_OPEN=1` must not reopen `/stock`, and must still open `/dashboard`.
- Static assets (`/js/stock/*.js`, `/css/stock.css`) are served by Vercel, not the middleware matcher (`config.matcher` skips `js/` and `css/`): they stay fetchable but must not be loaded by any page.
- `/stock.md` and `Accept: text/markdown` on `/stock` must not leak the stock page via the Markdown path in `backend/lib/markdown-negotiation.js`.
- `/api/inventory` (and `/api/v1/*` stock tools, MCP) still answer: that is an API, not a page. State this to the user rather than hide it.

---

### Task 1: Close `/stock` permanently in the gate

**Files:**
- Modify: `backend/lib/app-gate.js`
- Test: `tests/unit/app-gate.test.mjs`, `tests/api/app-gate.test.mjs`

**Interfaces:**
- Produces: `isClosedAppPage(pathname, environment) -> boolean` now returns `true` for `/stock` always, and for `/dashboard` only while the app is closed. `APP_PAGES` stays exported for any importer (grep first).

- [ ] **Step 1: Write failing tests** in `tests/unit/app-gate.test.mjs`: `"/stock stays closed even when FINDASH_APP_OPEN=1"` asserting `isClosedAppPage(address, { FINDASH_APP_OPEN: "1" }) === true` for `/stock`, `/stock.html`, `/stock/`; and `"/dashboard opens with FINDASH_APP_OPEN=1"` asserting `false`. Add the same open-variable case to `tests/api/app-gate.test.mjs` expecting a 307 with `Location: /waitlist` for `/stock`.
- [ ] **Step 2: Run** `node --test tests/unit/app-gate.test.mjs` — expect FAIL on the new stock test.
- [ ] **Step 3: Implement** in `isClosedAppPage`: split `APP_PAGES` into `ALWAYS_CLOSED_PAGES = ["/stock"]` and the existing gated list; check the always-closed list before the `appIsOpen` early return. Update the header comment to say the stock workspace is closed regardless of the switch.
- [ ] **Step 4: Run** `node --test tests/unit/app-gate.test.mjs tests/api/app-gate.test.mjs` — expect PASS.
- [ ] **Step 5: Commit** `git commit -m "feat: keep /stock closed even when the app is open"`

### Task 2: Make address matching strict

**Files:**
- Modify: `backend/lib/app-gate.js` (`pageAddress`)
- Test: `tests/unit/app-gate.test.mjs`

**Interfaces:**
- Consumes: `pageAddress(pathname: string) -> string` (private).
- Produces: same signature; also lower-cases, collapses repeated `/`, and decodes percent-escapes in a `try` (an undecodable path counts as closed for `/stock` lookalikes: return the raw string lower-cased).

- [ ] **Step 1: Write failing test** `"/Stock, //stock, /stock%2Ehtml and /STOCK.HTML are closed"`, one assertion per spelling, with `{}` as the environment.
- [ ] **Step 2: Run** `node --test tests/unit/app-gate.test.mjs` — expect FAIL.
- [ ] **Step 3: Implement** the normalisation in `pageAddress` (decode, lower-case, collapse slashes, then the existing trailing-slash and `.html` strips). Comment why: Vercel's static routing and the gate must agree on what `/stock` means.
- [ ] **Step 4: Run** the same command — expect PASS.
- [ ] **Step 5: Commit** `git commit -m "fix: the gate recognises every spelling of an app address"`

### Task 3: Remove stock from page sources and generated chrome

**Files:**
- Modify: `tools/build-pages.py` (the `stock.html` entry at line 63, `nav_html` lines ~354-369 "Stock" link and "Stock — Work in progress" button), `frontend/dashboard.html` (card at line 241-252, `modulepreload` lines 54, 85-111, `css/stock.css` line 115, `Stock` list item line 147), `frontend/index.html:399` (`Daily stock` caption), `frontend/waitlist.html:88-92,132` (stock copy and the `/stock` link), `frontend/privacy.html` stock sections only if the stock workspace is no longer reachable (leave the data-handling statements while `/api/inventory` still stores data), `docs/skills/findash/SKILL.md`.
- Modify: `frontend/js/dashboard/main.js`, `account-figures.js`, `items.js`, `price-comparison.js`, `cards/item-log.js`, `photos/*` — remove only the imports and calls that draw the dashboard stock card (`renderDashboardStock`), nothing else.
- Test: `tests/browser/stock.test.mjs`, `items.test.mjs`, `receiving.test.mjs`, `shelf.test.mjs`, `stock-sync.test.mjs`, `site-basics.test.mjs`, `launch-switch.test.mjs`

**Interfaces:**
- Consumes: `isClosedAppPage` from Task 1.
- Produces: no page in `frontend/*.html` contains a link to `/stock` or the words "Daily stock"/"Stock on shelves".

- [ ] **Step 1: Write failing test** `"no page links to the stock workspace"` in `tests/browser/site-basics.test.mjs`: for each `frontend/*.html` except `stock.html`, assert the file does not match `/href="\/stock/` and does not contain `id="dashboard-stock"`.
- [ ] **Step 2: Run** `node --test tests/browser/site-basics.test.mjs` — expect FAIL listing the pages.
- [ ] **Step 3: Remove** the nav link, the dashboard button, the dashboard card and preloads, the waitlist `/stock` link and the home caption by editing `tools/build-pages.py` and the hand-written page parts; drop the `stock.html` row from `PAGES` so it leaves the sitemap, `llms.txt`, schema feed and Markdown pages. Run `python3 tools/build-pages.py`.
- [ ] **Step 4: Rewrite or delete** the browser/unit tests whose only subject is the removed UI (`tests/browser/stock.test.mjs`, `receiving.test.mjs`, `shelf.test.mjs`, `items.test.mjs`, `stock-sync.test.mjs`). Record each deleted file in the commit message. Keep unit tests of shared modules still imported by the server (`ledger.js`, `matching.js`, `buying.js`).
- [ ] **Step 5: Run** `python3 tools/build-pages.py --check && npm test` — expect all PASS.
- [ ] **Step 6: Commit** `git commit -m "feat: remove the stock workspace from every page"`

### Task 4: Red-team agent tries to reach `/stock` (second agent)

**Files:**
- Create: `docs/superpowers/plans/2026-12-03-stock-redteam-report.md` (the agent's findings)

**Interfaces:**
- Consumes: tasks 1-3 merged in the working tree; `tests/support/site.mjs` `startSite({ appClosed: boolean })`.
- Produces: a list of every request that returned the stock page (HTTP 200 with stock markup), or the statement that none did.

- [ ] **Step 1: Dispatch** one fresh agent (a different one from the implementer) with this brief: "Start the site with `startSite({ appClosed: false })` and `FINDASH_APP_OPEN=1`. Try to read the stock workspace. Attempts to cover: every Review Focus path spelling, HEAD/POST/OPTIONS, `Accept: text/markdown`, `?mode=agent`, `/stock.md`, `/app-state.js` cached state, `x-forwarded-*` and `x-middleware-*` headers, direct static files `/stock.html`, `/js/stock/main.js`, `/css/stock.css`, `/sitemap.xml`, `/llms.txt`, `/schema-feed.jsonl`, and links on every page. Report each URL, status and whether stock markup came back. Change no files."
- [ ] **Step 2: Triage** the report: for each hit, add a failing test to `tests/api/app-gate.test.mjs`, fix in `backend/lib/app-gate.js` or `middleware.js`, re-run the agent's failing request.
- [ ] **Step 3: Run** `node --test tests/api/app-gate.test.mjs` — expect PASS with zero stock-page hits.
- [ ] **Step 4: Commit** `git commit -m "test: pin the red-team findings for /stock"`

### Task 5: Review all code with ponytail

**Files:**
- Create: `docs/superpowers/plans/2026-12-03-ponytail-review.md`

- [ ] **Step 1: Run** `/ponytail:ponytail-audit` over the repo for the full audit (bugs, security, load, untested risk, deletable code), and `/ponytail:ponytail-review` on the branch diff.
- [ ] **Step 2: Save** the ranked findings to the file above; note which are caused by this change versus already there.
- [ ] **Step 3: Fix** only findings from this change; list the rest for the user to choose from.
- [ ] **Step 4: Run** `npm test` — expect PASS. Do not push.

---

## Self-Review

- Spec coverage: remove stock from pages (T3), keep it unreachable (T1, T2), second agent (T4), review all code via ponytail (T5).
- Types: `isClosedAppPage(pathname, environment)` and `pageAddress(pathname)` are the same in every task.
- Proportion: five tasks, tests as named assertions, one brief for the agent.
