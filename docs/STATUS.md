# Status

The MVP in `docs/spec.md` is built, following `docs/plan.md`: the dashboard, organizations, contacts, deals and the pipeline.

## Run it

Install [Node.js](https://nodejs.org) 24 or later and [uv](https://docs.astral.sh/uv/) first. Then, in this folder:

| Command | What it does |
|---|---|
| `npm run dev` | Starts Accountable and opens it in your browser, at http://localhost:5173. Press Ctrl+C to stop it |
| `npm run seed` | Replaces **everything** in the database with the sample data. It works while the app is running: refresh the browser afterwards |
| `npm test` | Runs every test. It needs Google Chrome, and never touches your data |

- The first run needs the internet, to install what the app uses. After that it works offline.
- Ports 8000 and 5173 have to be free. If one is taken, `npm run dev` stops and says so.
- Your data is in `backend/data/accountable.db`. Copy that file while the app is stopped to back it up.

## Where things are

- `backend/app/services/`: the rules. `deals.py` is the only code that changes a deal's stage or place.
- `frontend/src/pages/` and `frontend/src/components/`: the screens. `frontend/src/lib/` has money, dates and board ordering.
- `e2e/`: tests of the whole app in Chrome, on ports 8001 and 5174 with a temporary database.

## Decisions made while building

- A deal's organization can be changed but not cleared. It's only empty if the organization was deleted.
- An actual close date can't be in the future.
- An activity dated in the future is left out of the dashboard's recent activity until then.
- Changing the main contact of a deal that's already won doesn't change either contact's status.
- "Show more" on Won and Lost adds 20 cards at a time.
- The dashboard and pipeline were compared with mockup 1 by measuring both in Chrome with the same data. These differences are deliberate:
  - The spec asks for the last 12 months, the button that shows the rest of the follow-ups, "Add deal" on Won and Lost, and five cards in those columns. Their totals cover every deal, so they say "All time".
  - Checkbox outlines are darker than the mockup's, so they are easier to see.
  - The sidebar stays in view when a page scrolls.
  - The revenue chart is shorter when there are few follow-ups beside it.

## Still to do

- The final check by hand in `docs/plan.md`: a person going through every action, and timing how long it takes to add a deal and log a call. So far the actions have been driven by automated tests in Chrome, with the main screens checked by eye from screenshots.

## Known limits

- Only tried on Windows. Mac and Linux should work, but nobody has checked.
- There's no way yet to change the database's layout and keep the data. The first change that alters a table needs one.
- With 500 open deals on the board, a dropped card's totals take about 0.3 seconds to change. React's development build, which `npm run dev` uses, causes most of that: its production build takes about 0.08 seconds.
