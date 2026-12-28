"""Sample data. Every date is worked out from today, so there is always something late.

Run `npm run seed` to replace everything in the database with this data.
"""

import argparse
import sys
from datetime import date, datetime, time, timedelta

from sqlalchemy import Connection, delete, insert, inspect

from app import clock
from app.db import DEFAULT_PATH, Database, database_path
from app.stages import PROBABILITY, furthest, is_open, label
from app.tables import STAGE_CHANGE, activities, contacts, deals, metadata, organizations

# Name, industry, website, notes, then two contacts: name, job title.
ORGANIZATIONS = [
    ("Haldane Freight", "Logistics", "haldanefreight.example", "14 depots. Budget year starts in April.", ("Dana Whitlock", "Operations Director"), ("Peter Osei", "Depot Manager")),
    ("Brightwater Pools", "Leisure", "brightwaterpools.example", "Busiest from May to September.", ("Owen Achebe", "Owner"), ("Lucy Hartman", "Office Manager")),
    ("Fennimore Foods", "Food and drink", "fennimorefoods.example", "Supplies three supermarket chains.", ("Marcus Bell", "Supply Chain Manager"), ("Ines Duarte", "Finance Director")),
    ("Larkspur Dental", "Healthcare", "larkspurdental.example", "Four clinics, with a fifth opening soon.", ("Elena Voss", "Practice Manager"), ("Dr. Ravi Menon", "Partner")),
    ("Copper Kettle Cafes", "Hospitality", "copperkettle.example", "Prefers short calls before 10 AM.", ("Joel Tran", "Head of Operations"), ("Maya Lindqvist", "Area Manager")),
    ("Osprey Outdoor", "Retail", "ospreyoutdoor.example", "Nine stores and an online shop.", ("Nadia Karim", "Commercial Director"), ("Callum Reid", "Store Systems Lead")),
    ("Juniper Home", "Retail", "juniperhome.example", None, ("Tom Ferrall", "Property Manager"), ("Aisha Conway", "Buyer")),
    ("Tolland & Price", "Accounting", "tollandprice.example", "Both partners sign off anything over $25,000.", ("Grace Liu", "Managing Partner"), ("Henry Tolland", "Partner")),
    ("Meridian Physio", "Healthcare", "meridianphysio.example", None, ("Sam Okafor", "Clinic Director"), ("Beth Summers", "Reception Lead")),
    ("Ridgeway Builders", "Construction", "ridgewaybuilders.example", "Runs six to eight sites at a time.", ("Priya Raman", "Project Director"), ("Luke Garrity", "Site Manager")),
    ("Harbor Lane Hotels", "Hospitality", "harborlane.example", "Three hotels on the coast.", ("Sofia Marchetti", "General Manager"), ("Ben Ashworth", "IT Manager")),
    ("Northfield Schools Trust", "Education", "northfieldtrust.example", "Buys through an annual tender.", ("Karen Ellison", "Business Manager"), ("David Mensah", "Facilities Lead")),
    ("Calder Print Works", "Manufacturing", "calderprint.example", None, ("Rosa Jimenez", "Production Manager"), ("Neil Calder", "Owner")),
    ("Verity Legal", "Legal", "veritylegal.example", "Wants everything in writing.", ("Amelia Stone", "Practice Director"), ("Jonah Weiss", "Associate")),
    ("Greenacre Farms", "Agriculture", "greenacrefarms.example", None, ("Will Thackeray", "Farm Manager"), ("Hannah Boyd", "Accounts")),
    ("Pinnacle Fitness", "Leisure", "pinnaclefitness.example", "Opening two gyms next year.", ("Tyrone Banks", "Founder"), ("Chloe Martin", "Marketing Manager")),
    ("Solis Energy", "Energy", "solisenergy.example", None, ("Mei Tanaka", "Head of Procurement"), ("Andre Costa", "Engineer")),
    ("Whitby Marine", "Manufacturing", "whitbymarine.example", None, ("Fergus Dunn", "Operations Manager"), ("Kate Lowry", "Purchasing")),
    ("Maple Street Vets", "Healthcare", "maplestreetvets.example", None, ("Dr. Orla Byrne", "Lead Vet"), ("Simon Pratt", "Practice Manager")),
    ("Atlas Couriers", "Logistics", "atlascouriers.example", "Met at the spring trade fair.", ("Zara Hussain", "Fleet Manager"), ("Paul Nowak", "Dispatcher")),
]  # fmt: skip

# Name, organization, value in dollars, days until the expected close date, stage.
# A probability at the end was set by hand.
OPEN_DEALS = [
    ("Fleet tracking pilot", "Haldane Freight", 32000, 33, "new"),
    ("Annual support plan", "Brightwater Pools", 9600, -10, "new"),
    ("Warehouse sensors", "Fennimore Foods", 24000, 60, "new"),
    ("Website refresh", "Larkspur Dental", 12500, 46, "new", 10),
    ("Staff scheduling", "Copper Kettle Cafes", 18000, 67, "new"),
    ("Inventory system", "Osprey Outdoor", 46000, 54, "qualified"),
    ("Store lighting upgrade", "Juniper Home", 27500, -6, "qualified"),
    ("Payroll migration", "Tolland & Price", 38000, 40, "qualified", 30),
    ("Booking portal", "Meridian Physio", 21000, 31, "qualified"),
    ("Guest Wi-Fi", "Harbor Lane Hotels", 34500, 48, "qualified"),
    ("Dispatch software", "Haldane Freight", 72000, 33, "proposal"),
    ("Clinic records upgrade", "Larkspur Dental", 54000, 26, "proposal"),
    ("Point of sale", "Copper Kettle Cafes", 41000, 12, "proposal"),
    ("Client portal", "Tolland & Price", 33000, 19, "proposal", 50),
    ("Cold chain monitoring", "Fennimore Foods", 86000, 11, "negotiation"),
    ("Site safety program", "Ridgeway Builders", 48000, -9, "negotiation"),
    ("Loyalty app", "Osprey Outdoor", 39500, 17, "negotiation", 80),
    ("Solar site monitoring", "Solis Energy", 62000, 24, "negotiation"),
]

# Months ago, day of the month, name, organization, value in dollars. Newest first.
WON_DEALS = [
    (0, 21, "Route planning", "Haldane Freight", 64000),
    (0, 15, "Pump maintenance", "Brightwater Pools", 38000),
    (0, 4, "Project tracker", "Ridgeway Builders", 29000),
    (1, 26, "Showroom displays", "Juniper Home", 42000),
    (1, 18, "Document storage", "Verity Legal", 27000),
    (1, 9, "Label printing", "Calder Print Works", 35000),
    (1, 3, "Till replacement", "Copper Kettle Cafes", 16000),
    (2, 22, "Depot access control", "Haldane Freight", 58000),
    (2, 14, "Membership system", "Pinnacle Fitness", 36000),
    (2, 6, "Stock audit", "Osprey Outdoor", 19000),
    (3, 24, "Room booking", "Harbor Lane Hotels", 47000),
    (3, 11, "Classroom tablets", "Northfield Schools Trust", 56000),
    (4, 17, "Patient reminders", "Meridian Physio", 38000),
    (5, 25, "Parcel lockers", "Atlas Couriers", 33000),
    (5, 8, "Workshop planner", "Whitby Marine", 41000),
    (6, 20, "Crop records", "Greenacre Farms", 52000),
    (6, 10, "X-ray archive", "Larkspur Dental", 21000),
    (7, 23, "Expense tracking", "Tolland & Price", 44000),
    (7, 12, "Pool chemistry alerts", "Brightwater Pools", 43000),
    (8, 19, "Practice phones", "Maple Street Vets", 28000),
    (8, 7, "Press scheduling", "Calder Print Works", 19000),
    (9, 21, "Site cameras", "Ridgeway Builders", 36000),
    (9, 13, "Gift cards", "Osprey Outdoor", 22000),
    (9, 5, "Meter dashboards", "Solis Energy", 14000),
    (10, 16, "Case intake forms", "Verity Legal", 31000),
    (11, 24, "Driver rosters", "Atlas Couriers", 24000),
    (11, 14, "Food safety records", "Fennimore Foods", 18000),
]

# Days ago, name, organization, value in dollars, the furthest stage it reached.
LOST_DEALS = [
    (18, "Kiosk rollout", "Meridian Physio", 26000, "proposal"),
    (40, "Data backup", "Tolland & Price", 14000, "qualified"),
    (59, "Trade portal", "Juniper Home", 57000, "negotiation"),
    (87, "Menu boards", "Copper Kettle Cafes", 19500, "new"),
    (112, "Boat tracking", "Whitby Marine", 31000, "qualified"),
    (136, "Energy audit", "Harbor Lane Hotels", 44000, "proposal"),
    (171, "Library system", "Northfield Schools Trust", 42000, "qualified"),
    (202, "Gym screens", "Pinnacle Fitness", 62000, "qualified"),
    (238, "Vet supplies portal", "Maple Street Vets", 35000, "new"),
    (290, "Irrigation control", "Greenacre Farms", 48000, "negotiation"),
]

# Days from today it's due, type, description, deal. These are the open follow-ups.
FOLLOW_UPS = [
    (-5, "call", "Go over the revised quote", "Site safety program"),
    (-4, "email", "Ask for a new start date", "Store lighting upgrade"),
    (0, "call", "Agree the contract terms", "Cold chain monitoring"),
    (0, "email", "Send the updated proposal", "Clinic records upgrade"),
    (1, "call", "Confirm the pilot depots", "Dispatch software"),
    (2, "email", "Share two references", "Client portal"),
    (7, "call", "Check the budget is approved", "Loyalty app"),
    (8, "email", "Send the hardware list", "Point of sale"),
    (12, "call", "Book a site visit", "Solar site monitoring"),
]

# Days ago, type, description, deal.
DEAL_NOTES = [
    (0, "call", "Talked through delivery dates", "Cold chain monitoring"),
    (4, "email", "Sent pricing for 14 depots", "Dispatch software"),
    (5, "note", "Needs sign-off from both partners", "Client portal"),
    (7, "call", "First call. They want online booking before the spring", "Booking portal"),
    (8, "email", "Sent the safety audit checklist", "Site safety program"),
    (9, "note", "Comparing us with one other supplier", "Loyalty app"),
    (10, "call", "Walked through the demo with the clinic leads", "Clinic records upgrade"),
    (11, "email", "Shared the installation plan", "Solar site monitoring"),
    (12, "call", "Agreed to start with two cafes", "Point of sale"),
    (13, "note", "Landlord has to approve the wiring", "Store lighting upgrade"),
    (14, "email", "Sent a summary of the discovery call", "Inventory system"),
    (15, "call", "Discussed moving over in the new tax year", "Payroll migration"),
    (16, "note", "Wants a trial at the Dover depot first", "Fleet tracking pilot"),
    (17, "email", "Asked for floor plans of all three hotels", "Guest Wi-Fi"),
    (18, "call", "Budget is tight until the summer", "Annual support plan"),
    (20, "note", "Interested after seeing the cold chain demo", "Warehouse sensors"),
    (22, "email", "Sent three example websites", "Website refresh"),
    (23, "call", "Rotas are still on paper", "Staff scheduling"),
]

# Used in turn, on contacts and on deals that have closed.
CONTACT_NOTES = [
    ("call", "Introductory call. Asked us to keep in touch"),
    ("email", "Sent our brochure and price list"),
    ("note", "Met at a trade fair"),
    ("call", "Left a voicemail"),
    ("email", "Replied to a question about support hours"),
    ("note", "Prefers email to phone"),
]
CLOSED_NOTES = [
    ("email", "Sent the final quote"),
    ("call", "Went through the contract together"),
    ("note", "Decision expected at their next board meeting"),
]


def fill(conn: Connection) -> None:
    """Replace everything in the database with the sample data."""
    for table in (activities, deals, contacts, organizations):
        conn.execute(delete(table))
    today = clock.today()
    rows = _deal_rows(today)
    won = {d["organization"] for d in rows if d["stage"] == "won"}
    talking = {d["organization"] for d in rows if is_open(d["stage"]) and d["stage"] != "new"}

    organization_ids: dict[str, int] = {}
    contact_ids: dict[str, list[int]] = {}
    created = datetime.combine(today - timedelta(days=420), time(9))
    for index, (name, industry, website, notes, *people) in enumerate(ORGANIZATIONS):
        organization_ids[name] = _insert(
            conn, organizations, name=name, industry=industry, website=website, notes=notes,
            created_at=created + timedelta(days=index),
        )  # fmt: skip
        main_status = "customer" if name in won else "qualified" if name in talking else "lead"
        contact_ids[name] = [
            _insert(
                conn, contacts, name=person, job_title=job_title,
                email=f"{person.removeprefix('Dr. ').split()[0].lower()}@{website}",
                phone=f"(555) 555-01{index * 2 + number + 10}",
                status=main_status if number == 0 else ("qualified" if index % 3 == 0 else "lead"),
                organization_id=organization_ids[name],
                created_at=created + timedelta(days=index),
            )
            for number, (person, job_title) in enumerate(people)
        ]  # fmt: skip

    deal_ids: dict[str, int] = {}
    positions = dict.fromkeys(PROBABILITY, 0)
    entries: list[dict] = []
    for index, row in enumerate(rows):
        organization, stage = row.pop("organization"), row["stage"]
        deal_id = deal_ids[row["name"]] = _insert(
            conn, deals, **row, organization_id=organization_ids[organization],
            contact_id=contact_ids[organization][0], position=positions[stage],
        )  # fmt: skip
        positions[stage] += 1
        entries += _stage_changes(deal_id, index, row, today)
        if row["actual_close"]:
            kind, text = CLOSED_NOTES[index % len(CLOSED_NOTES)]
            on = row["actual_close"] - timedelta(days=6)
            entries.append(_entry(kind, text, on, 11, 20, deal_id=deal_id))

    for due, kind, text, deal in FOLLOW_UPS:
        logged = today - timedelta(days=3 if due >= 0 else 3 - due)
        follow_up_on = today + timedelta(days=due)
        entries.append(
            _entry(kind, text, logged, 14, 5, deal_id=deal_ids[deal], follow_up_on=follow_up_on)
        )
    for days_ago, kind, text, deal in DEAL_NOTES:
        entries.append(
            _entry(kind, text, today - timedelta(days=days_ago), 9, 15, deal_id=deal_ids[deal])
        )
    for index, people in enumerate(contact_ids.values()):
        kind, text = CONTACT_NOTES[index % len(CONTACT_NOTES)]
        on = today - timedelta(days=30 + index * 9)
        done = {"follow_up_on": on + timedelta(days=7), "done": True} if index % 4 == 0 else {}
        entries.append(_entry(kind, text, on, 15, 40, contact_id=people[index % 2], **done))

    now = clock.now()
    for entry in entries:
        # Seeding early in the morning mustn't put today's entries in the future.
        entry["happened_at"] = min(entry["happened_at"], now)
    entries.sort(key=lambda e: e["happened_at"])
    conn.execute(insert(activities), entries)


def _deal_rows(today: date) -> list[dict]:
    """Every deal, each stage in the order its column shows."""
    rows = []
    for index, (name, organization, dollars, due, stage, *typed) in enumerate(OPEN_DEALS):
        rows.append(
            {
                "name": name, "organization": organization, "value": dollars * 100, "stage": stage,
                "furthest_stage": stage, "probability": typed[0] if typed else PROBABILITY[stage],
                "expected_close": today + timedelta(days=due), "actual_close": None,
                "created_at": datetime.combine(today - timedelta(days=30 + index), time(10)),
            }
        )  # fmt: skip
    for months_ago, day, name, organization, dollars in WON_DEALS:
        month = today.year * 12 + today.month - 1 - months_ago
        # This month's sales can't be dated after today.
        closed = date(month // 12, month % 12 + 1, min(day, today.day) if months_ago == 0 else day)
        rows.append(_closed(name, organization, dollars, "won", furthest("won"), closed))
    for days_ago, name, organization, dollars, reached in LOST_DEALS:
        closed = today - timedelta(days=days_ago)
        rows.append(_closed(name, organization, dollars, "lost", reached, closed))
    return rows


def _closed(name, organization, dollars, stage, reached, closed: date) -> dict:
    return {
        "name": name, "organization": organization, "value": dollars * 100, "stage": stage,
        "furthest_stage": reached, "probability": PROBABILITY[stage],
        "expected_close": closed + timedelta(days=5), "actual_close": closed,
        "created_at": datetime.combine(closed - timedelta(days=60), time(10)),
    }  # fmt: skip


def _stage_changes(deal_id: int, index: int, row: dict, today: date) -> list[dict]:
    """How the deal got to its stage: straight to the furthest one, then won or lost."""
    path = ["new"]
    if row["furthest_stage"] != "new":
        path.append(row["furthest_stage"])
    if row["actual_close"]:
        path.append(row["stage"])
    last = row["actual_close"] or today - timedelta(days=2 + index % 9)
    steps = list(zip(path, path[1:], strict=False))
    return [
        _entry(
            STAGE_CHANGE, f"Moved from {label(old)} to {label(new)}",
            last - timedelta(days=14 * (len(steps) - 1 - n)), 16, 30, deal_id=deal_id,
        )
        for n, (old, new) in enumerate(steps)
    ]  # fmt: skip


def _entry(kind: str, text: str, on: date, hour: int, minute: int, **more) -> dict:
    blank = {"contact_id": None, "deal_id": None, "follow_up_on": None, "done": False}
    happened_at = datetime.combine(on, time(hour, minute))
    return blank | {"type": kind, "description": text, "happened_at": happened_at} | more


def _insert(conn: Connection, table, **values) -> int:
    return conn.execute(insert(table).values(**values)).inserted_primary_key[0]


def fill_if_new(db: Database) -> None:
    """Create the tables and sample data the first time the app starts."""
    with db.write() as conn:
        if not inspect(conn).has_table(organizations.name):
            metadata.create_all(conn)
            fill(conn)


def main() -> None:
    parser = argparse.ArgumentParser(description="Reset the database to the sample data.")
    parser.add_argument("--test", action="store_true", help="refuse to run on the real database")
    path = database_path()
    if parser.parse_args().test and path == DEFAULT_PATH.resolve():
        sys.exit("Refusing to reset the real database. Set ACCOUNTABLE_DB to a test database.")
    db = Database(path)
    with db.write() as conn:
        metadata.create_all(conn)
        fill(conn)
    db.close()
    print("The database now holds the sample data.")


if __name__ == "__main__":
    main()
