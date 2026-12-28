# Spec: the Accountable MVP

The requirements and design for the MVP described in `docs/intent.md`. The stack is in `docs/TECH_STACK.md` and the brand is in the `brand` skill.

## Concerns, now settled

The intent left these open. These are the decisions, and the rest of the spec follows them.

1. **Usual probability for each stage.** New 5%, Qualified 20%, Proposal 40%, Negotiation 75%, Won 100%, Lost 0%.
2. **Reopening a won or lost deal.** Its close date would be in the past, so it would show as late straight away. Keep the expected and actual close dates separately. Reopening clears the actual date and brings back the expected one. If that has passed, the deal does show as late.
3. **Lost deals in the funnel.** A lost deal counts in every stage up to the furthest it reached, so the funnel shows where value drops out.
4. **The period the dashboard covers.** The mockup shows the calendar year, which would be almost empty every January. The dashboard covers the last 12 months instead, including this one.
5. **Long Won and Lost columns.** They grow for ever. Show the first five cards, with a button to show more. The column's totals always count every deal in it.
6. **White text on Raspberry.** The brand asks for it, but the contrast is 3.6 to 1, below the usual 4.5 to 1 for small text. Keep it for the bold "days late" labels only, and use a darker raspberry for other small text.

## Chosen look

**Mockup 1, Today first**: `docs/mockups/mockup-1-today-first.html`, with screenshots of its dashboard and pipeline beside it.

Reasons:

- Follow-ups come first, so a salesperson can see what needs doing today within 10 seconds (success criterion 9).
- The sales figures and charts are still in view beside them.
- The pipeline cards show value, close date, probability and lateness without opening the deal.
- The white sidebar has room for more sections as Accountable grows.

Where the mockup and this spec differ, the spec wins. The mockup's data is made up, its dates cover a calendar year, and its probabilities aren't the ones agreed here.

## Requirements

### Records

| Record | Required | Optional |
|---|---|---|
| Organization | Name | Website, industry, notes |
| Contact | Name, status (default Lead) | Email, phone, job title, organization |
| Deal | Name, organization, value, expected close date, stage (default New), probability (default from the stage) | Main contact |
| Activity | Type (note, call or email), description, when it happened (default now), and one contact or one deal | Follow-up date, done |

- Values are US dollars, zero or more. Probability is a whole number from 0 to 100.
- An organization is required when adding a deal. A deal can lose it later, if the organization is deleted.
- Expected revenue is value times probability, added up over open deals only.
- A deal is open in New, Qualified, Proposal and Negotiation. It's late when it's open and its expected close date is before today.
- "Today" is the date on the user's computer.

### Moving a deal

The same rules apply whether the stage changes on the board or in a form:

- The probability becomes the new stage's usual one. A probability set by hand is kept until the stage next changes.
- An entry such as "Moved from Proposal to Negotiation" is added to the timeline. These entries can't be edited or deleted on their own.
- Moving to Won or Lost sets the actual close date to today. It can be edited afterwards.
- Moving to Won makes the main contact a customer. They stay one if the deal is reopened.
- Moving back to an open stage clears the actual close date and brings back the expected one.
- Moving within a column changes only the card's place.
- A deal added directly at Won or Lost gets the same close date and customer changes, with no "Moved from" entry.

### Deleting

| Deleting | Keeps | Deletes |
|---|---|---|
| Organization | Its contacts and deals, with no organization | Nothing else |
| Contact | Their deals, with no main contact | Activities logged directly on the contact |
| Deal | Its organization and contact | Its activities and stage changes |
| Activity | Everything else | Nothing else |

Every delete asks first. The message gives the number of records that will be unlinked, and of activities and open follow-ups that will be deleted.

### Screens

**Dashboard**, the landing page, laid out as in mockup 1:

- **Follow-ups**: overdue, today, then the next three coming up, with a way to show the rest. Each has a checkbox to mark it done and opens its contact or deal.
- **Key figures**: revenue won, open pipeline, expected revenue, and deals won with the share of closed deals won.
- **Revenue won by month**: line chart, by actual close date.
- **Deals won by month**: bar chart, by actual close date.
- **Sales funnel**: value that reached each stage, counting open deals and those closed in the period.
- **Recent activity**: the latest five entries, including stage changes.

**Organizations, Contacts and Deals** each have:

- A table with a search box, sorting on every column, an add button, and edit and delete on each row. Contacts can also be filtered by status.
- A page for each record. An organization shows its contacts and deals. A contact shows their organization, deals and timeline. A deal shows its details, organization, main contact and timeline.
- A "Log activity" button on contact and deal pages.

Late deals stand out in the Deals table.

**Timelines** run newest first. A contact's timeline includes the entries from deals they are the main contact for, each labelled with its deal.

**Pipeline**, laid out as in mockup 1:

- Six columns. Each shows its count and total value, and open columns also show expected revenue. The top of the board shows the totals for open deals.
- Cards show name, organization, value, close date and probability, with a "days late" label when late. Selecting a card opens the deal.
- Cards can be dragged to any place in any column, by mouse or keyboard. Totals change at once. If saving fails, the card goes back and a message says so.
- "Add deal" in a column starts the deal at that stage and puts it at the top.

Every screen also has a loading state, a helpful empty state and a plain error message.

## Design

### How it fits together

The React app calls the FastAPI backend under `/api`, and the backend keeps everything in SQLite. The rules for moving and deleting live in the backend, each in one transaction, so every screen behaves the same.

### Data

| Table | Columns |
|---|---|
| `organizations` | id, name, website, industry, notes, created_at |
| `contacts` | id, name, email, phone, job_title, status, organization_id, created_at |
| `deals` | id, name, organization_id, contact_id, stage, furthest_stage, value, probability, expected_close, actual_close, position, created_at |
| `activities` | id, type, contact_id, deal_id, description, happened_at, follow_up_on, done |

- `value` is stored in whole cents, to avoid rounding errors.
- A stage change is an activity of type `stage_change`, so timelines and recent activity read from one table.
- `furthest_stage` is the furthest open stage a deal has reached. It feeds the funnel, and doesn't go down when a deal moves back. The Won step counts only deals that are won now.
- `position` is the card's place in its column.
- Linked columns and dates used for filtering are indexed.

### API

| Route | Purpose |
|---|---|
| `/api/organizations`, `/api/contacts`, `/api/deals` | List and add |
| `/api/{records}/{id}` | Read, update and delete one |
| `/api/{records}/{id}/delete-preview` | Counts for the delete confirmation |
| `POST /api/deals/{id}/move` | Change a deal's stage and place |
| `/api/contacts/{id}/timeline`, `/api/deals/{id}/timeline` | Timelines |
| `/api/activities`, `/api/activities/{id}` | Add, update and delete; mark done |
| `/api/dashboard` | Every dashboard figure in one response |

Tables search and sort in the browser, which is quick enough for 2,000 contacts. They show rows in pages.

### Look

- Page background `#F0F4F5`, white rounded panels with no outlines, Midnight text.
- Instrument Sans for text, JetBrains Mono for figures, Instrument Serif for the sidebar tagline only. The fonts are packaged with the app so it works offline.
- Sea Green is for the main button, the current section and the deals won chart. The revenue line is Cerulean.
- Stages keep one color everywhere: New is Sea Green, Qualified is Marigold, Proposal is Coral, Negotiation is Cerulean, Won is Midnight and Lost is gray. Marigold and Coral look alike in charts, so a stage's name always appears beside its color.
- Raspberry means late or overdue, and nothing else.
- Charts show exact values on hover.
- Designed for 1440 pixels wide, and usable from 1280.

### Sample data

About 20 organizations, 40 contacts, 55 deals and 150 activities. Dates are worked out from the day the data is created, so there are always late deals, overdue follow-ups and 12 months of sales. The database is filled when it's new, and `npm run seed` resets it.

## Not in the MVP

As listed under Constraints in `docs/intent.md`.
