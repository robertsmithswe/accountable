from datetime import date, datetime

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import delete

from app import clock
from app.main import create_app
from app.tables import activities, contacts, deals, organizations

TODAY = date(2026, 3, 10)


@pytest.fixture(autouse=True)
def today(monkeypatch):
    """Freeze the clock. Call the result with another date to move it."""

    def travel(day: date) -> None:
        monkeypatch.setattr(clock, "now", lambda: datetime(day.year, day.month, day.day, 9, 30))

    travel(TODAY)
    return travel


@pytest.fixture
def seeded(tmp_path):
    """The API on a new database, which starts with the sample data."""
    with TestClient(create_app(tmp_path / "test.db")) as client:
        yield client


@pytest.fixture
def api(seeded):
    """The API on an empty database, with short ways to add records."""
    with seeded.app.state.db.write() as conn:
        for table in (activities, deals, contacts, organizations):
            conn.execute(delete(table))
    return Api(seeded)


class Api:
    def __init__(self, client: TestClient):
        self.client = client

    def _call(self, method: str, path: str, status: int, body=None):
        response = self.client.request(method, f"/api/{path}", json=body)
        assert response.status_code == status, response.text
        return response.json() if response.content else None

    def get(self, path, status=200):
        return self._call("GET", path, status)

    def post(self, path, body, status=201):
        return self._call("POST", path, status, body)

    def patch(self, path, body, status=200):
        return self._call("PATCH", path, status, body)

    def delete(self, path, status=204):
        return self._call("DELETE", path, status)

    def organization(self, **more):
        return self.post("organizations", {"name": "Acme"} | more)

    def contact(self, **more):
        return self.post("contacts", {"name": "Ada Park"} | more)

    def deal(self, status=201, **more):
        if "organization_id" not in more:
            more["organization_id"] = self.organization()["id"]
        body = {"name": "Big sale", "value": 100_000, "expected_close": "2026-04-01"} | more
        return self.post("deals", body, status)

    def activity(self, status=201, **more):
        return self.post("activities", {"type": "note", "description": "Hello"} | more, status)

    def move(self, deal, stage, before=None, status=200):
        body = {"stage": stage, "before_id": before and before["id"]}
        return self.post(f"deals/{deal['id']}/move", body, status)

    def column(self, stage) -> list[str]:
        """The names in a column from top to bottom, checking positions have no gaps."""
        cards = [d for d in self.get("deals") if d["stage"] == stage]
        cards.sort(key=lambda d: d["position"])
        assert [d["position"] for d in cards] == list(range(len(cards)))
        return [d["name"] for d in cards]
