from fastapi import APIRouter

from app.routes.shared import Db
from app.schemas import DeletePreview, Organization, OrganizationCreate, OrganizationUpdate
from app.services import records

router = APIRouter(prefix="/organizations", tags=["organizations"])


@router.get("")
def list_organizations(db: Db) -> list[Organization]:
    with db.read() as conn:
        return records.list_organizations(conn)


@router.post("", status_code=201)
def add_organization(data: OrganizationCreate, db: Db) -> Organization:
    with db.write() as conn:
        return records.add_organization(conn, data)


@router.get("/{organization_id}")
def get_organization(organization_id: int, db: Db) -> Organization:
    with db.read() as conn:
        return records.get_organization(conn, organization_id)


@router.patch("/{organization_id}")
def update_organization(organization_id: int, data: OrganizationUpdate, db: Db) -> Organization:
    with db.write() as conn:
        return records.update_organization(conn, organization_id, data)


@router.get("/{organization_id}/delete-preview")
def preview_organization_delete(organization_id: int, db: Db) -> DeletePreview:
    with db.read() as conn:
        return records.preview_organization_delete(conn, organization_id)


@router.delete("/{organization_id}", status_code=204)
def delete_organization(organization_id: int, db: Db) -> None:
    with db.write() as conn:
        records.delete_organization(conn, organization_id)
