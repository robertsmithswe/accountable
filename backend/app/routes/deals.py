from fastapi import APIRouter

from app.routes.shared import Db
from app.schemas import Activity, Deal, DealCreate, DealMove, DealUpdate, DeletePreview
from app.services import activities, deals

router = APIRouter(prefix="/deals", tags=["deals"])


@router.get("")
def list_deals(db: Db) -> list[Deal]:
    with db.read() as conn:
        return deals.list_all(conn)


@router.post("", status_code=201)
def add_deal(data: DealCreate, db: Db) -> Deal:
    with db.write() as conn:
        return deals.add(conn, data)


@router.get("/{deal_id}")
def get_deal(deal_id: int, db: Db) -> Deal:
    with db.read() as conn:
        return deals.get(conn, deal_id)


@router.patch("/{deal_id}")
def update_deal(deal_id: int, data: DealUpdate, db: Db) -> Deal:
    with db.write() as conn:
        return deals.edit(conn, deal_id, data)


@router.get("/{deal_id}/delete-preview")
def preview_deal_delete(deal_id: int, db: Db) -> DeletePreview:
    with db.read() as conn:
        return deals.preview_delete(conn, deal_id)


@router.delete("/{deal_id}", status_code=204)
def delete_deal(deal_id: int, db: Db) -> None:
    with db.write() as conn:
        deals.delete(conn, deal_id)


@router.post("/{deal_id}/move")
def move_deal(deal_id: int, data: DealMove, db: Db) -> Deal:
    with db.write() as conn:
        return deals.move(conn, deal_id, data)


@router.get("/{deal_id}/timeline")
def deal_timeline(deal_id: int, db: Db) -> list[Activity]:
    with db.read() as conn:
        return activities.deal_timeline(conn, deal_id)
