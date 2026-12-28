from datetime import date


def close(api, deal, stage, on):
    api.move(deal, stage)
    api.patch(f"deals/{deal['id']}", {"actual_close": on})


def funnel(api):
    return [step["value"] for step in api.get("dashboard")["funnel"]]


def test_empty_database(api):
    data = api.get("dashboard")
    assert (data["revenue_won"], data["deals_won"], data["win_rate"]) == (0, 0, None)
    assert (data["open_pipeline"], data["expected_revenue"], data["open_deals"]) == (0, 0, 0)
    assert len(data["months"]) == 12
    assert all(m["revenue"] == 0 and m["deals"] == 0 for m in data["months"])
    assert funnel(api) == [0, 0, 0, 0, 0]
    assert data["follow_ups"] == {"overdue": [], "today": [], "upcoming": []}
    assert data["recent"] == []


def test_figures_match_a_set_worked_out_by_hand(api):
    api.deal(value=1000)  # 5% is 50
    api.deal(value=333, stage="proposal")  # 40% is 133.2
    close(api, api.deal(value=2000), "won", "2026-03-10")
    close(api, api.deal(value=3000), "won", "2026-03-01")
    close(api, api.deal(value=4000), "won", "2025-04-01")  # the first day counted
    close(api, api.deal(value=9000), "won", "2025-03-31")  # the day before it
    close(api, api.deal(value=5000), "lost", "2026-01-20")
    close(api, api.deal(value=7000), "lost", "2025-03-31")

    data = api.get("dashboard")
    assert data["today"] == "2026-03-10"
    assert (data["revenue_won"], data["deals_won"], data["win_rate"]) == (9000, 3, 75)
    assert (data["open_pipeline"], data["open_deals"]) == (1333, 2)
    assert data["expected_revenue"] == 183
    months = {m["month"]: (m["revenue"], m["deals"]) for m in data["months"]}
    assert list(months)[0] == "2025-04-01"
    assert list(months)[-1] == "2026-03-01"
    assert months.pop("2026-03-01") == (5000, 2)
    assert months.pop("2025-04-01") == (4000, 1)
    assert set(months.values()) == {(0, 0)}
    # New: everything open or closed in the period. Won equals revenue won.
    assert funnel(api) == [15333, 9333, 9333, 9000, 9000]


def test_the_period_crosses_a_new_year(api, today):
    today(date(2027, 1, 1))
    months = [m["month"] for m in api.get("dashboard")["months"]]
    assert (months[0], months[-2], months[-1]) == ("2026-02-01", "2026-12-01", "2027-01-01")


def test_lost_deals_count_to_their_furthest_stage(api):
    deal = api.deal(value=100)
    api.move(deal, "proposal")
    assert funnel(api) == [100, 100, 100, 0, 0]
    api.move(deal, "new")  # moving back doesn't reduce it
    assert funnel(api) == [100, 100, 100, 0, 0]
    api.move(deal, "lost")
    assert funnel(api) == [100, 100, 100, 0, 0]
    api.move(deal, "won")
    assert funnel(api) == [100, 100, 100, 100, 100]
    api.move(deal, "negotiation")
    assert funnel(api) == [100, 100, 100, 100, 0]


def test_follow_ups_are_grouped_and_done_ones_left_out(api):
    contact = api.contact()["id"]
    for description, on, done in [
        ("Late", "2026-03-09", False),
        ("Later", "2026-03-01", False),
        ("Now", "2026-03-10", False),
        ("Next", "2026-03-11", False),
        ("Finished", "2026-03-09", True),
        ("No date", None, False),
    ]:
        api.activity(contact_id=contact, description=description, follow_up_on=on, done=done)
    groups = api.get("dashboard")["follow_ups"]
    names = {group: [a["description"] for a in rows] for group, rows in groups.items()}
    assert names == {"overdue": ["Later", "Late"], "today": ["Now"], "upcoming": ["Next"]}
    assert groups["today"][0]["contact_name"] == "Ada Park"


def test_recent_activity_is_the_latest_five_that_have_happened(api):
    deal = api.deal()
    for day in range(1, 8):
        api.activity(deal_id=deal["id"], description=f"Day {day}", happened_at=f"2026-03-0{day}T10:00")
    api.activity(deal_id=deal["id"], description="Planned", happened_at="2026-03-11T10:00")
    api.move(deal, "qualified")
    recent = [a["description"] for a in api.get("dashboard")["recent"]]
    assert recent == ["Moved from New to Qualified", "Day 7", "Day 6", "Day 5", "Day 4"]
