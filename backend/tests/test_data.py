from datetime import date

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.exc import IntegrityError

from app import seed
from app.main import create_app
from app.tables import activities, deals

ROUTES = ["organizations", "contacts", "deals"]


def test_health(seeded):
    assert seeded.get("/api/health").json() == {"status": "ok"}


def test_every_route_returns_sample_data(seeded):
    counts = [len(seeded.get(f"/api/{route}").json()) for route in ROUTES]
    assert counts == [20, 40, 55]
    deal = seeded.get("/api/deals").json()[0]
    assert seeded.get(f"/api/deals/{deal['id']}/timeline").json()
    assert seeded.get(f"/api/contacts/{deal['contact_id']}/timeline").json()
    with seeded.app.state.db.read() as conn:
        assert 130 <= len(conn.execute(activities.select()).all()) <= 170


@pytest.mark.parametrize(
    "day", [date(2026, 3, 10), date(2026, 3, 1), date(2028, 2, 29), date(2027, 1, 1), date(2026, 12, 31)]
)
def test_sample_data_shows_everything_on_any_day(tmp_path, today, day):
    today(day)
    with TestClient(create_app(tmp_path / "day.db")) as client:
        deals = client.get("/api/deals").json()
        assert {d["stage"] for d in deals} == {
            "new", "qualified", "proposal", "negotiation", "won", "lost",
        }  # fmt: skip
        statuses = {c["status"] for c in client.get("/api/contacts").json()}
        assert statuses == {"lead", "qualified", "customer"}
        assert any(not d["actual_close"] and d["expected_close"] < day.isoformat() for d in deals)
        assert all(d["actual_close"] <= day.isoformat() for d in deals if d["actual_close"])
        data = client.get("/api/dashboard").json()
        assert all(data["follow_ups"].values())
        assert all(m["revenue"] > 0 for m in data["months"])
        assert len(data["recent"]) == 5


def test_restart_keeps_changes_and_doesnt_add_the_sample_data_again(tmp_path):
    path = tmp_path / "keep.db"
    with TestClient(create_app(path)) as client:
        for organization in client.get("/api/organizations").json()[1:]:
            client.delete(f"/api/organizations/{organization['id']}")
        [kept] = client.get("/api/organizations").json()
        client.patch(f"/api/organizations/{kept['id']}", json={"name": "Renamed"})
    with TestClient(create_app(path)) as client:
        assert [o["name"] for o in client.get("/api/organizations").json()] == ["Renamed"]


def test_seeding_restores_the_sample_data_while_the_app_runs(tmp_path, monkeypatch, capsys):
    path = tmp_path / "live.db"
    monkeypatch.setenv("ACCOUNTABLE_DB", str(path))
    monkeypatch.setattr("sys.argv", ["seed"])
    with TestClient(create_app()) as client:

        def snapshot():
            return [[r["name"] for r in client.get(f"/api/{route}").json()] for route in ROUTES]

        before = snapshot()
        for route in ROUTES:
            first = client.get(f"/api/{route}").json()[0]
            client.delete(f"/api/{route}/{first['id']}")
        assert snapshot() != before
        seed.main()
        assert snapshot() == before
    assert "sample data" in capsys.readouterr().out


def test_the_test_reset_refuses_the_real_database(monkeypatch):
    monkeypatch.delenv("ACCOUNTABLE_DB", raising=False)
    monkeypatch.setattr("sys.argv", ["seed", "--test"])
    monkeypatch.setattr(seed, "Database", lambda _path: pytest.fail("opened the real database"))
    with pytest.raises(SystemExit, match="Refusing"):
        seed.main()


def test_the_database_itself_enforces_the_rules(api):
    deal = api.deal()
    db = api.client.app.state.db
    for bad in ({"value": -1}, {"probability": 101}, {"stage": "won"}, {"organization_id": 999}):
        with pytest.raises(IntegrityError), db.write() as conn:
            conn.execute(deals.update().where(deals.c.id == deal["id"]).values(bad))
