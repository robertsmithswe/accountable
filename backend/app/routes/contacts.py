from fastapi import APIRouter

from app.routes.shared import Db
from app.schemas import Activity, Contact, ContactCreate, ContactUpdate, DeletePreview
from app.services import activities, records

router = APIRouter(prefix="/contacts", tags=["contacts"])


@router.get("")
def list_contacts(db: Db) -> list[Contact]:
    with db.read() as conn:
        return records.list_contacts(conn)


@router.post("", status_code=201)
def add_contact(data: ContactCreate, db: Db) -> Contact:
    with db.write() as conn:
        return records.add_contact(conn, data)


@router.get("/{contact_id}")
def get_contact(contact_id: int, db: Db) -> Contact:
    with db.read() as conn:
        return records.get_contact(conn, contact_id)


@router.patch("/{contact_id}")
def update_contact(contact_id: int, data: ContactUpdate, db: Db) -> Contact:
    with db.write() as conn:
        return records.update_contact(conn, contact_id, data)


@router.get("/{contact_id}/delete-preview")
def preview_contact_delete(contact_id: int, db: Db) -> DeletePreview:
    with db.read() as conn:
        return records.preview_contact_delete(conn, contact_id)


@router.delete("/{contact_id}", status_code=204)
def delete_contact(contact_id: int, db: Db) -> None:
    with db.write() as conn:
        records.delete_contact(conn, contact_id)


@router.get("/{contact_id}/timeline")
def contact_timeline(contact_id: int, db: Db) -> list[Activity]:
    with db.read() as conn:
        return activities.contact_timeline(conn, contact_id)
