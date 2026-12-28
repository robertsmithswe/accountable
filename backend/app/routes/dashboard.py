from fastapi import APIRouter

from app.routes.shared import Db
from app.schemas import Dashboard
from app.services import dashboard

router = APIRouter(tags=["dashboard"])


@router.get("/dashboard")
def get_dashboard(db: Db) -> Dashboard:
    with db.read() as conn:
        return dashboard.get(conn)
