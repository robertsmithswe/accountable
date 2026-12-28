"""Fill the test database with the most data Accountable is meant to handle."""

import sys
from datetime import timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "backend"))

from sqlalchemy import delete, insert

from app import clock
from app.db import DEFAULT_PATH, Database, database_path
from app.stages import PROBABILITY, furthest, is_open
from app.tables import activities, contacts, deals, organizations

if database_path() == DEFAULT_PATH.resolve():
    sys.exit("Refusing to fill the real database. Set ACCOUNTABLE_DB to a test database.")

now, today = clock.now(), clock.today()
# Half of the deals are open, which is far more than one person would have.
STAGES = ["new", "won", "qualified", "lost", "proposal", "won", "negotiation", "lost"]


def deal(n: int) -> dict:
    stage = STAGES[n % 8]
    return {
        "name": f"Deal {n}", "organization_id": n % 500 + 1, "contact_id": n * 2 % 2000 + 1,
        "stage": stage, "furthest_stage": furthest(stage), "value": (n % 90 + 1) * 100_000,
        "probability": PROBABILITY[stage], "expected_close": today + timedelta(days=n % 120 - 10),
        "actual_close": None if is_open(stage) else today - timedelta(days=n % 360),
        "position": n // 8 * STAGES.count(stage) + STAGES[: n % 8].count(stage), "created_at": now,
    }  # fmt: skip


def activity(n: int) -> dict:
    return {
        "type": ["note", "call", "email"][n % 3], "description": f"Activity {n}",
        "contact_id": None if n % 2 else n % 2000 + 1, "deal_id": n % 1000 + 1 if n % 2 else None,
        "happened_at": now - timedelta(hours=n), "done": n % 100 != 0,
        "follow_up_on": today + timedelta(days=n % 40 - 5) if n % 4 == 0 else None,
    }  # fmt: skip


db = Database(database_path())
with db.write() as conn:
    for table in (activities, deals, contacts, organizations):
        conn.execute(delete(table))
    conn.execute(
        insert(organizations),
        [{"name": f"Organization {n}", "industry": "Retail", "created_at": now} for n in range(500)],
    )
    conn.execute(
        insert(contacts),
        [
            {"name": f"Contact {n}", "email": f"c{n}@mail.example", "status": "lead",
             "organization_id": n % 500 + 1, "created_at": now}
            for n in range(2000)
        ],
    )  # fmt: skip
    conn.execute(insert(deals), [deal(n) for n in range(1000)])
    conn.execute(insert(activities), [activity(n) for n in range(10_000)])
db.close()
