"""Organizations and contacts, with their deletes and delete previews."""

from sqlalchemy import Connection, Table, delete, func, insert, select, update

from app import clock
from app.errors import NotFound, Refused
from app.schemas import (
    ContactCreate,
    ContactUpdate,
    DeletePreview,
    OrganizationCreate,
    OrganizationUpdate,
)
from app.stages import OPEN_STAGES
from app.tables import STAGE_CHANGE, activities, contacts, deals, organizations


def count(conn: Connection, table: Table, *where) -> int:
    return conn.scalar(select(func.count()).select_from(table).where(*where))


def count_activities(conn: Connection, *where) -> dict[str, int]:
    """The activity counts shown before a delete."""
    logged = activities.c.type != STAGE_CHANGE
    return {
        "activities": count(conn, activities, logged, *where),
        "stage_changes": count(conn, activities, ~logged, *where),
        "open_follow_ups": count(
            conn, activities, activities.c.follow_up_on.is_not(None), ~activities.c.done, *where
        ),
    }


def require_link(conn: Connection, table: Table, record_id: int | None, name: str) -> None:
    """Refuse a link to a record that isn't there."""
    if record_id is not None and not count(conn, table, table.c.id == record_id):
        raise Refused(f"That {name} no longer exists.")


def delete_record(conn: Connection, table: Table, record_id: int) -> None:
    """Delete one record. The foreign keys unlink or delete what's linked to it."""
    if conn.execute(delete(table).where(table.c.id == record_id)).rowcount == 0:
        raise NotFound


def update_record(conn: Connection, table: Table, record_id: int, changes: dict) -> None:
    if changes:
        conn.execute(update(table).where(table.c.id == record_id).values(changes))


# Organizations


def _organizations():
    contact_counts = (
        select(contacts.c.organization_id, func.count().label("n"))
        .group_by(contacts.c.organization_id)
        .subquery()
    )
    deal_counts = (
        select(
            deals.c.organization_id,
            func.count().label("n"),
            func.sum(deals.c.value).filter(deals.c.stage.in_(OPEN_STAGES)).label("open_value"),
        )
        .group_by(deals.c.organization_id)
        .subquery()
    )
    return (
        select(
            organizations,
            func.coalesce(contact_counts.c.n, 0).label("contact_count"),
            func.coalesce(deal_counts.c.n, 0).label("deal_count"),
            func.coalesce(deal_counts.c.open_value, 0).label("open_value"),
        )
        .outerjoin(contact_counts, contact_counts.c.organization_id == organizations.c.id)
        .outerjoin(deal_counts, deal_counts.c.organization_id == organizations.c.id)
    )


def list_organizations(conn: Connection):
    query = _organizations().order_by(func.lower(organizations.c.name), organizations.c.id)
    return conn.execute(query).mappings().all()


def get_organization(conn: Connection, organization_id: int):
    query = _organizations().where(organizations.c.id == organization_id)
    row = conn.execute(query).mappings().first()
    if row is None:
        raise NotFound
    return row


def add_organization(conn: Connection, data: OrganizationCreate):
    values = data.model_dump() | {"created_at": clock.now()}
    result = conn.execute(insert(organizations).values(values))
    return get_organization(conn, result.inserted_primary_key[0])


def update_organization(conn: Connection, organization_id: int, data: OrganizationUpdate):
    get_organization(conn, organization_id)
    update_record(conn, organizations, organization_id, data.changes())
    return get_organization(conn, organization_id)


def preview_organization_delete(conn: Connection, organization_id: int) -> DeletePreview:
    get_organization(conn, organization_id)
    return DeletePreview(
        contacts=count(conn, contacts, contacts.c.organization_id == organization_id),
        deals=count(conn, deals, deals.c.organization_id == organization_id),
    )


def delete_organization(conn: Connection, organization_id: int) -> None:
    delete_record(conn, organizations, organization_id)


# Contacts


def _contacts():
    return select(contacts, organizations.c.name.label("organization_name")).outerjoin(
        organizations, organizations.c.id == contacts.c.organization_id
    )


def list_contacts(conn: Connection):
    query = _contacts().order_by(func.lower(contacts.c.name), contacts.c.id)
    return conn.execute(query).mappings().all()


def get_contact(conn: Connection, contact_id: int):
    row = conn.execute(_contacts().where(contacts.c.id == contact_id)).mappings().first()
    if row is None:
        raise NotFound
    return row


def add_contact(conn: Connection, data: ContactCreate):
    require_link(conn, organizations, data.organization_id, "organization")
    values = data.model_dump() | {"created_at": clock.now()}
    result = conn.execute(insert(contacts).values(values))
    return get_contact(conn, result.inserted_primary_key[0])


def update_contact(conn: Connection, contact_id: int, data: ContactUpdate):
    get_contact(conn, contact_id)
    require_link(conn, organizations, data.organization_id, "organization")
    update_record(conn, contacts, contact_id, data.changes())
    return get_contact(conn, contact_id)


def make_customer(conn: Connection, contact_id: int | None) -> None:
    update_record(conn, contacts, contact_id, {"status": "customer"})


def preview_contact_delete(conn: Connection, contact_id: int) -> DeletePreview:
    get_contact(conn, contact_id)
    return DeletePreview(
        deals=count(conn, deals, deals.c.contact_id == contact_id),
        **count_activities(conn, activities.c.contact_id == contact_id),
    )


def delete_contact(conn: Connection, contact_id: int) -> None:
    delete_record(conn, contacts, contact_id)
