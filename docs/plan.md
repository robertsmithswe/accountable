# Plan: build the Accountable MVP

How to build what `docs/spec.md` describes, on the stack in `docs/TECH_STACK.md`. The spec decides what each part does; this plan decides where it goes, in what order, and how we prove it works.

## Files that change

Everything is new, except where it says "edit".

### Repo root

| File | Purpose |
|---|---|
| `package.json`, `package-lock.json` | npm workspace for `frontend/`, and the scripts below |
| `pyproject.toml`, `uv.lock`, `.python-version` | Backend dependencies, Python 3.12, pytest settings |
| `playwright.config.ts` | End-to-end tests: installed Chrome, test ports, test database |
| `docs/STATUS.md` (edit) | How to run, reset and test the app, and what's done |
| `AGENTS.md` (edit) | One line on `npm test` |

`README.md` stays as it is. `.gitignore` already covers `*.db`, `node_modules/`, `.venv/` and test output.

| Script | What it does |
|---|---|
| `npm run dev` | Installs anything missing, starts the backend on 8000, waits until it answers, starts the frontend on 5173 and opens the browser |
| `npm run seed` | Resets the database to the sample data |
| `npm test` | Type check, then pytest, Vitest and Playwright. Stops with an error at the first that fails |

A `predev` script runs `npm install`, and `uv run` installs the Python packages, so one command is enough on a fresh copy. Node and uv have to be installed first.

### Backend: `backend/`

| File | Purpose |
|---|---|
| `app/main.py` | Creates the app and database, adds sample data when the database is new, `/api/health` |
| `app/db.py` | Engine, transactions, foreign keys switched on. The database is `backend/data/accountable.db`, or the path in `ACCOUNTABLE_DB` |
| `app/tables.py` | The four tables, their constraints and indexes |
| `app/stages.py` | Stage order, usual probabilities, which stages are open |
| `app/schemas.py` | Request and response models, and validation |
| `app/services/deals.py` | Add, update, move and delete a deal. The only code that changes a stage |
| `app/services/records.py` | Organizations and contacts, with their deletes and delete previews |
| `app/services/activities.py` | Activities and timelines |
| `app/services/dashboard.py` | Every dashboard figure |
| `app/routes/` | One thin file each for organizations, contacts, deals, activities and dashboard |
| `app/seed.py` | Sample data, also run by `npm run seed` |
| `tests/` | pytest tests, with a temporary database for each test |

### Frontend: `frontend/`

| File | Purpose |
|---|---|
| `index.html`, `vite.config.ts`, `tsconfig.json`, `package.json` | Setup. Vite passes `/api` to the backend |
| `src/main.tsx`, `src/App.tsx` | Start-up, fonts and routes |
| `src/theme.css` | Brand colors, type, panels and buttons, taken from mockup 1 |
| `src/api/` | Typed API calls and the data hooks |
| `src/lib/` | Money, dates, lateness, stages, and board totals and ordering |
| `src/components/` | Sidebar, data table, form dialog, delete confirmation, timeline, activity form, stage label, loading, empty and error states |
| `src/pages/Dashboard/` | Page, follow-ups, key figures, two charts, funnel, recent activity |
| `src/pages/Pipeline/` | Page, column, card |
| `src/pages/` | List and record pages for organizations, contacts and deals |
| `src/**/*.test.ts(x)` | Vitest tests, beside the code they test |

End-to-end tests go in `e2e/`, one file per area, plus a helper that resets the test data.

### Libraries

| Need | Library |
|---|---|
| Pages and links | React Router |
| Loading, saving and refreshing data | TanStack Query |
| Tables | TanStack Table |
| Line and bar charts | Recharts |
| Drag and drop | dnd-kit (`@dnd-kit/core` and `@dnd-kit/sortable`) |
| Dialogs and menus | Radix UI |
| Forms | React Hook Form |
| Icons | Lucide |
| Fonts | Fontsource packages, so nothing loads from the internet |
| Component tests | React Testing Library |
| Running both servers | concurrently and wait-on |

Use current versions, fixed by the lock files. Check each library's own documentation before using it, because some have had recent major releases (TanStack Table 9, React Router 8, TypeScript 7).

## Order of work

Each phase ends with its tests passing and the app running. Update `docs/STATUS.md` after each one.

### Phase 1: Foundations

1. Set up the root scripts, backend and frontend, with a page that shows the backend's health.
2. Set up pytest, Vitest and Playwright with one small test each, and run them all with `npm test`.
3. Build the theme, fonts, sidebar and routes, with empty pages.

**Done when** `npm run dev` opens the app shell from a fresh copy, and `npm test` passes.

### Phase 2: Data and rules

1. Tables, stages and validation.
2. Adding and moving deals, with every rule in the spec's "Moving a deal".
3. Organizations, contacts and activities, with deletes, delete previews and timelines.
4. Dashboard figures.
5. Sample data and `npm run seed`.

**Done when** every rule in the spec has a passing backend test, and the API returns sample data on all routes.

### Phase 3: Tables and record pages

1. The shared table, form dialog and delete confirmation, proven on Organizations first.
2. Contacts, with the status filter, then Deals, with late deals marked.
3. Record pages, timelines and logging activities.

**Done when** all three kinds of record can be added, found, sorted, edited and deleted in the browser, and activities can be logged.

### Phase 4: Pipeline

1. Columns, cards and totals, without dragging.
2. Dragging between and within columns, by mouse and keyboard, with totals updating at once and undoing if the save fails.
3. "Add deal" in a column, and "show more" on Won and Lost.

**Done when** a dragged card is still in place after a refresh and a restart.

### Phase 5: Dashboard

1. Follow-ups with checkboxes, key figures and recent activity.
2. Line chart, bar chart and funnel.
3. Compare with mockup 1's screenshot and fix the differences.

**Done when** the figures match the data and change after a deal is won or a follow-up is added.

### Phase 6: Finish

1. Check loading, empty and error states on every screen, and the layout at 1280 and 1440 pixels wide.
2. Test speed with the largest data the intent names.
3. Use every feature in a real browser and fix what's wrong.
4. Finish `docs/STATUS.md` and `AGENTS.md`.

**Done when** everything in Proof is done.

### Details that are easy to get wrong

- **One way to change a stage.** The board and the edit form both call the same function in `services/deals.py`. If a save changes the stage and the user also typed a probability, the typed one wins. Otherwise the new stage's usual probability is used.
- **Moving a card.** The request is `{stage, before_id}`: the card that should come after it, or `null` for the end. The backend renumbers the columns affected in one transaction. The end of the visible cards isn't always the end of the column, so when some are hidden the browser sends the first hidden card.
- **Cards moved without a drag.** Changing the stage in a form puts the card at the top of its new column.
- **Deals added as closed.** A deal added at Won has reached Negotiation. One added at Lost has reached New.
- **Close dates.** The table, the board and sorting use the actual date for closed deals and the expected date for open ones. The form edits whichever is showing.
- **The 12 months** run from the first day of the month 11 months ago to today. Months with no sales show as zero.
- **The funnel** counts all open deals, plus deals closed in those 12 months. Its Won figure therefore equals revenue won.
- **Money** is whole cents in the database and the API. Only the screen formats it.
- **Seeding** clears and refills the tables in one transaction. It never deletes the database file, which Windows blocks while the app is running.
- **Foreign keys** are off by default in SQLite. Turn them on for each connection through the driver's `setconfig` (Python 3.12), which needs no raw SQL.
- **After any save,** refresh every list that could show the record, including the dashboard.

## Risks

| Risk | What could break | What we do |
|---|---|---|
| **Drag and drop (the riskiest step)** | Cards land in the wrong place, jump back or lose their order, most likely in empty columns and columns with hidden cards | Build the static board first. Keep ordering in plain functions with unit tests. Test with real mouse and keyboard drags |
| Stage rules applied differently in different places | Wrong probability, close date or customer status | One function, tested before any screen uses it |
| Totals that disagree | The board, dashboard and tables show different figures | Compare them in an end-to-end test |
| Starting on Windows, Mac and Linux | The one command fails on someone's computer | No shell-only syntax in scripts. We can only test Windows here, so Mac and Linux stay unproven until someone tries them |
| A port is already in use | The app doesn't start, or opens another program | Use fixed ports and stop with a clear message |
| First run needs the internet | Installing fails offline | Say so in `docs/STATUS.md`. Later runs work offline |
| Dates | "Today" is a day out, or tests fail on some dates | Plain dates with no time zone, and one function for today that backend tests can replace |
| Tests touch real data | The user's records are lost | Tests use ports 8001 and 5174 and a temporary database. The reset helper is a command that refuses to run on the real database, not an API route |
| New major versions | Examples online don't match the installed version | Read the current documentation and fix versions in the lock files |
| 1,000 deals on one board | Slow dragging | Won and Lost show five cards at first. Measure in phase 6 |
| No way to change the database layout later | An update after the MVP could need existing data converted | Accepted for the MVP, and noted in `docs/STATUS.md` for the first change that alters a table |

### Decided against

- **A ready-made component kit** such as Material UI: restyling it to the brand would take more work than unstyled Radix parts.
- **Searching and sorting tables on the server:** more code, and the data is small enough for the browser.
- **A separate table for stage changes:** timelines would need two sources merged.
- **Decimal positions for cards**, which avoid renumbering: renumbering a small column is simpler and can't run out of precision.
- **Working out the dashboard in the browser:** it would load every deal, and repeat rules the backend already has.
- **`@dnd-kit/react`**, the newer dnd-kit package: it's still before version 1.
- **A charting library for the funnel:** it's five labelled bars, which plain HTML does well.

## Proof

`npm test` runs everything below except the final check by hand. The numbers in brackets are the success criteria in `docs/intent.md`.

### Backend unit tests (pytest)

**Deals** (4, 10)
- A new deal gets stage New and 5%, or its stage's usual probability.
- Missing name, organization, value or expected close date is refused, as are a negative value and a probability outside 0 to 100.
- Moving stage sets each stage's usual probability. A typed probability lasts until the next move.
- Moving stage adds one "Moved from" entry. Moving within a column adds none.
- Won and Lost set the actual close date to today, and it can be edited.
- Won makes the main contact a customer, works with no main contact, and reopening leaves them a customer.
- Reopening clears the actual date and brings back the expected one.
- A deal added at Won or Lost gets its close date and no "Moved from" entry.
- The edit form and the board give the same result for the same change.
- A card can be placed first, in the middle, last and in an empty column, and positions stay in order.
- A failed move changes nothing.

**Deleting** (2, 10)
- Each kind of delete keeps and removes what the spec's table says.
- Each preview's counts match what the delete then does.

**Activities and timelines** (5, 10)
- An activity needs exactly one contact or deal.
- Timelines are newest first. A contact's includes their deals' entries, labelled.
- Stage-change entries can't be edited or deleted on their own.

**Dashboard** (6)
- Each figure matches a small data set worked out by hand, including empty months and an empty database.
- Follow-ups fall into overdue, today and coming up. Done ones are left out.
- Lost deals count up to their furthest stage. Moving back doesn't reduce it.
- Deals closed before the 12 months are left out.

**Data** (1, 2)
- A new database gets sample data, and a restart doesn't add it again or undo changes.
- The sample data has every stage and status, late deals, overdue and upcoming follow-ups, and sales in each of the 12 months.
- Seeding restores the sample data while the app is running.

### Frontend unit tests (Vitest)

- Money and dates are formatted correctly, and lateness is right yesterday, today and tomorrow.
- Board totals and expected revenue are right before and after a move, and leave out closed deals.
- Card order is right for a drop first, in the middle, last, in an empty column and just above hidden cards.
- The table searches, sorts text, money and dates, handles blanks, and shows its empty state.
- The deal form shows what's missing, and changes the probability when the stage changes unless the user typed one.
- The delete confirmation shows its counts, and does nothing on cancel.

### End-to-end tests (Playwright, in Chrome)

Every test also fails if the browser's console shows an error.

1. **Start:** the app opens on the dashboard, and all five sections show sample data. No request leaves the computer. (1)
2. **Organizations, contacts and deals:** add, search, sort, edit, refresh and delete each one, cancelling the delete first. (2)
3. **Restart:** a change is still there after the backend restarts. (2)
4. **Contacts:** filter by status, and follow links between a contact, their organization and their deals. (3)
5. **Pipeline, between columns:** drag a card. Totals change at once, and the Deals table shows the new stage and probability. (4)
6. **Pipeline, within a column:** drag up and down, refresh, and the order is kept. Repeat with the keyboard. (4)
7. **Pipeline, adding:** add a deal in a column, see it at that stage, and see late deals marked. (4)
8. **Pipeline, failed save:** the card goes back and a message shows. This test expects its own console error.
9. **Activities:** log a call with a follow-up on a deal. It shows in the deal's timeline, the main contact's and the dashboard. Mark it done and it leaves the list. (5, 10)
10. **Winning a deal:** revenue won, deals won and recent activity change on the dashboard, the close date is today, and the contact is a customer. (6, 10)
11. **Totals agree:** the dashboard's open pipeline and expected revenue match the board's. (6)
12. **Deleting linked records:** the confirmation's counts are right, and an organization's contacts and deals are kept. (10)

### Speed (9)

With 500 organizations, 2,000 contacts, 1,000 deals and 10,000 activities in a test database, the dashboard, board and each table are ready within 2 seconds, and a dropped card's totals change without a visible delay.

### Final check by hand (7, 8, 9)

- Go through every section and action in a real browser, looking at each screen, with no console errors.
- Compare the dashboard and pipeline with mockup 1's screenshots, and every screen with the brand.
- Time it: see what needs doing within 10 seconds, and add a deal and log a call in under 30 seconds each.
- Run `npm run dev` from a fresh copy of the repo, then again with the internet off.
