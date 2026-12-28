"""Activities, timelines and the entries written when a deal changes stage."""

from sqlalchemy import Connection, func, insert, or_, select

from app import clock
from app.errors import NotFound, Refused
from app.schemas import ActivityCreate, ActivityUpdate
from app.services import records
from app.stages import label
from app.tables import STAGE_CHANGE, activities, contacts, deals


def query():
    """Activities with the names of their contact and deal."""
    contact_id = func.coalesce(activities.c.contact_id, deals.c.contact_id)
    return (
        select(
            activities,
            deals.c.name.label("deal_name"),
            contacts.c.name.label("contact_name"),
        )
        .outerjoin(deals, deals.c.id == activities.c.deal_id)
        .outerjoin(contacts, contacts.c.id == contact_id)
    )


NEWEST_FIRST = (activities.c.happened_at.desc(), activities.c.id.desc())


def get(conn: Connection, activity_id: int):
    row = conn.execute(query().where(activities.c.id == activity_id)).mappings().first()
    if row is None:
        raise NotFound
    return row


def deal_timeline(conn: Connection, deal_id: int):
    if not records.count(conn, deals, deals.c.id == deal_id):
        raise NotFound
    where = activities.c.deal_id == deal_id
    return conn.execute(query().where(where).order_by(*NEWEST_FIRST)).mappings().all()


def contact_timeline(conn: Connection, contact_id: int):
    """The contact's own entries, and those of the deals they're the main contact for."""
    records.get_contact(conn, contact_id)
    where = or_(activities.c.contact_id == contact_id, deals.c.contact_id == contact_id)
    return conn.execute(query().where(where).order_by(*NEWEST_FIRST)).mappings().all()


def add(conn: Connection, data: ActivityCreate):
    records.require_link(conn, contacts, data.contact_id, "contact")
    records.require_link(conn, deals, data.deal_id, "deal")
    values = data.model_dump()
    values["happened_at"] = data.happened_at or clock.now()
    values["done"] = data.done and data.follow_up_on is not None
    result = conn.execute(insert(activities).values(values))
    return get(conn, result.inserted_primary_key[0])


def update(conn: Connection, activity_id: int, data: ActivityUpdate):
    current = _get_logged(conn, activity_id)
    changes = data.changes()
    # Only a follow-up can be done.
    if changes.get("follow_up_on", current["follow_up_on"]) is None:
        changes["done"] = False
    records.update_record(conn, activities, activity_id, changes)
    return get(conn, activity_id)


def delete(conn: Connection, activity_id: int) -> None:
    _get_logged(conn, activity_id)
    records.delete_record(conn, activities, activity_id)


def _get_logged(conn: Connection, activity_id: int):
    row = get(conn, activity_id)
    if row["type"] == STAGE_CHANGE:
        raise Refused("Stage changes are recorded automatically and can't be changed.")
    return row


def add_stage_change(conn: Connection, deal_id: int, old: str, new: str) -> None:
    conn.execute(
        insert(activities).values(
            type=STAGE_CHANGE,
            deal_id=deal_id,
            description=f"Moved from {label(old)} to {label(new)}",
            happened_at=clock.now(),
        )
    )
