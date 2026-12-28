"""Deals. This is the only code that changes a deal's stage or place."""

from datetime import date

from sqlalchemy import Connection, insert, select, update

from app import clock
from app.errors import NotFound, Refused
from app.schemas import DealCreate, DealMove, DealUpdate, DeletePreview
from app.services import activities as activity_service
from app.services import records
from app.stages import PROBABILITY, furthest, is_open
from app.tables import activities, contacts, deals, organizations


def _deals():
    return (
        select(
            deals,
            organizations.c.name.label("organization_name"),
            contacts.c.name.label("contact_name"),
        )
        .outerjoin(organizations, organizations.c.id == deals.c.organization_id)
        .outerjoin(contacts, contacts.c.id == deals.c.contact_id)
    )


def list_all(conn: Connection):
    query = _deals().order_by(deals.c.created_at.desc(), deals.c.id.desc())
    return conn.execute(query).mappings().all()


def get(conn: Connection, deal_id: int):
    row = conn.execute(_deals().where(deals.c.id == deal_id)).mappings().first()
    if row is None:
        raise NotFound
    return row


def add(conn: Connection, data: DealCreate):
    """Add a deal at the top of its stage's column."""
    records.require_link(conn, organizations, data.organization_id, "organization")
    records.require_link(conn, contacts, data.contact_id, "contact")
    values = data.model_dump()
    if data.probability is None:
        values["probability"] = PROBABILITY[data.stage]
    _open_gap(conn, data.stage, 0)
    result = conn.execute(
        insert(deals).values(
            **values,
            furthest_stage=furthest(data.stage),
            actual_close=None if is_open(data.stage) else clock.today(),
            position=0,
            created_at=clock.now(),
        )
    )
    if data.stage == "won":
        records.make_customer(conn, data.contact_id)
    return get(conn, result.inserted_primary_key[0])


def edit(conn: Connection, deal_id: int, data: DealUpdate):
    """Save the edit form. A changed stage follows the same rules as the board."""
    deal = get(conn, deal_id)
    changes = data.changes()
    if deal["organization_id"] and changes.get("organization_id", True) is None:
        raise Refused("A deal needs an organization.")
    records.require_link(conn, organizations, data.organization_id, "organization")
    records.require_link(conn, contacts, data.contact_id, "contact")

    stage = changes.pop("stage", deal["stage"])
    if "actual_close" in changes:
        _check_actual_close(stage, changes["actual_close"])

    # The main contact is saved first, so winning a deal makes the new one a customer.
    # The rest is saved last, so a typed probability or close date beats the stage's own.
    if "contact_id" in changes:
        records.update_record(conn, deals, deal_id, {"contact_id": changes.pop("contact_id")})
    if stage != deal["stage"]:
        _change_stage(conn, deal_id, stage, position=0)
    records.update_record(conn, deals, deal_id, changes)
    return get(conn, deal_id)


def move(conn: Connection, deal_id: int, data: DealMove):
    """Put a card in a column, just above `before_id` or at the end."""
    deal = get(conn, deal_id)
    if data.before_id == deal_id:
        raise Refused("A card can't be placed above itself.")
    if data.before_id is None:
        position = records.count(conn, deals, deals.c.stage == data.stage, deals.c.id != deal_id)
    else:
        query = select(deals.c.position).where(
            deals.c.id == data.before_id, deals.c.stage == data.stage
        )
        position = conn.scalar(query)
        if position is None:
            raise Refused("The board has changed since you opened it. Try the move again.")
        # Taking the card out of its own column moves the ones below it up.
        if deal["stage"] == data.stage and deal["position"] < position:
            position -= 1

    if deal["stage"] == data.stage:
        _place(conn, deal_id, data.stage, position)
    else:
        _change_stage(conn, deal_id, data.stage, position)
    return get(conn, deal_id)


def preview_delete(conn: Connection, deal_id: int) -> DeletePreview:
    get(conn, deal_id)
    return DeletePreview(**records.count_activities(conn, activities.c.deal_id == deal_id))


def delete(conn: Connection, deal_id: int) -> None:
    deal = get(conn, deal_id)
    records.delete_record(conn, deals, deal_id)
    _close_gap(conn, deal["stage"], deal["position"])


def _check_actual_close(stage: str, actual_close: date) -> None:
    if is_open(stage):
        raise Refused("Only a won or lost deal has an actual close date.")
    if actual_close > clock.today():
        raise Refused("The actual close date can't be in the future.")


def _change_stage(conn: Connection, deal_id: int, stage: str, position: int) -> None:
    """Every rule that applies when a deal's stage changes, however it was changed."""
    deal = get(conn, deal_id)
    _place(conn, deal_id, stage, position)
    records.update_record(
        conn,
        deals,
        deal_id,
        {
            "probability": PROBABILITY[stage],
            "furthest_stage": furthest(stage, deal["furthest_stage"]),
            "actual_close": None if is_open(stage) else clock.today(),
            "stage": stage,
        },
    )
    activity_service.add_stage_change(conn, deal_id, deal["stage"], stage)
    if stage == "won":
        records.make_customer(conn, deal["contact_id"])


# Positions in a column run from 0 with no gaps.


def _place(conn: Connection, deal_id: int, stage: str, position: int) -> None:
    """Take a card out of its place and make room for it at `position` in `stage`."""
    old = conn.execute(select(deals.c.stage, deals.c.position).where(deals.c.id == deal_id)).one()
    if (old.stage, old.position) == (stage, position):
        return
    _close_gap(conn, old.stage, old.position)
    _open_gap(conn, stage, position)
    records.update_record(conn, deals, deal_id, {"position": position})


def _close_gap(conn: Connection, stage: str, position: int) -> None:
    conn.execute(
        update(deals)
        .where(deals.c.stage == stage, deals.c.position > position)
        .values(position=deals.c.position - 1)
    )


def _open_gap(conn: Connection, stage: str, position: int) -> None:
    conn.execute(
        update(deals)
        .where(deals.c.stage == stage, deals.c.position >= position)
        .values(position=deals.c.position + 1)
    )
