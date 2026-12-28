from fastapi import APIRouter

from app.routes.shared import Db
from app.schemas import Activity, ActivityCreate, ActivityUpdate
from app.services import activities

router = APIRouter(prefix="/activities", tags=["activities"])


@router.post("", status_code=201)
def add_activity(data: ActivityCreate, db: Db) -> Activity:
    with db.write() as conn:
        return activities.add(conn, data)


@router.patch("/{activity_id}")
def update_activity(activity_id: int, data: ActivityUpdate, db: Db) -> Activity:
    with db.write() as conn:
        return activities.update(conn, activity_id, data)


@router.delete("/{activity_id}", status_code=204)
def delete_activity(activity_id: int, db: Db) -> None:
    with db.write() as conn:
        activities.delete(conn, activity_id)
