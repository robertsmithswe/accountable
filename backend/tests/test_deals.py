import pytest

from tests.conftest import TODAY

TODAY_TEXT = TODAY.isoformat()
USUAL = {"new": 5, "qualified": 20, "proposal": 40, "negotiation": 75, "won": 100, "lost": 0}


def descriptions(api, deal):
    return [a["description"] for a in api.get(f"deals/{deal['id']}/timeline")]


def test_new_deal_starts_with_defaults(api):
    deal = api.deal()
    assert (deal["stage"], deal["probability"], deal["actual_close"]) == ("new", 5, None)


@pytest.mark.parametrize("stage", USUAL)
def test_new_deal_gets_its_stages_usual_probability(api, stage):
    assert api.deal(stage=stage)["probability"] == USUAL[stage]


def test_new_deal_keeps_a_typed_probability(api):
    assert api.deal(stage="proposal", probability=0)["probability"] == 0


@pytest.mark.parametrize("field", ["name", "organization_id", "value", "expected_close"])
def test_required_fields(api, field):
    body = {
        "name": "Big sale",
        "organization_id": api.organization()["id"],
        "value": 100,
        "expected_close": "2026-04-01",
    }
    del body[field]
    api.post("deals", body, status=422)
    assert api.get("deals") == []


@pytest.mark.parametrize(
    "bad",
    [
        {"name": "  "},
        {"value": -1},
        {"probability": -1},
        {"probability": 101},
        {"probability": 50.5},
        {"stage": "maybe"},
        {"organization_id": 999},
        {"contact_id": 999},
    ],
)
def test_bad_values_are_refused(api, bad):
    api.deal(status=422, **bad)
    deal = api.deal()
    api.patch(f"deals/{deal['id']}", bad, status=422)
    assert api.get(f"deals/{deal['id']}") == deal


@pytest.mark.parametrize("field", ["name", "organization_id", "value", "expected_close"])
def test_required_fields_cant_be_cleared(api, field):
    deal = api.deal()
    api.patch(f"deals/{deal['id']}", {field: None}, status=422)


def test_each_move_sets_the_usual_probability(api):
    deal = api.deal()
    for stage in ["qualified", "proposal", "negotiation", "won", "lost", "new"]:
        assert api.move(deal, stage)["probability"] == USUAL[stage]


def test_typed_probability_lasts_until_the_next_stage(api):
    deal = api.deal()
    api.patch(f"deals/{deal['id']}", {"probability": 33})
    assert api.move(deal, "new")["probability"] == 33
    assert api.move(deal, "qualified")["probability"] == 20


def test_typed_probability_wins_when_the_stage_changes_too(api):
    deal = api.deal()
    saved = api.patch(f"deals/{deal['id']}", {"stage": "proposal", "probability": 55})
    assert (saved["stage"], saved["probability"]) == ("proposal", 55)


def test_changing_stage_adds_one_entry_and_reordering_adds_none(api):
    deal = api.deal()
    api.deal(name="Other")
    api.move(deal, "new")
    assert descriptions(api, deal) == []
    api.move(deal, "qualified")
    assert descriptions(api, deal) == ["Moved from New to Qualified"]


@pytest.mark.parametrize("stage", ["won", "lost"])
def test_closing_sets_todays_date_which_can_be_edited(api, stage):
    deal = api.deal()
    closed = api.move(deal, stage)
    assert (closed["actual_close"], closed["expected_close"]) == (TODAY_TEXT, "2026-04-01")
    edited = api.patch(f"deals/{deal['id']}", {"actual_close": "2026-03-02"})
    assert edited["actual_close"] == "2026-03-02"
    api.patch(f"deals/{deal['id']}", {"actual_close": "2026-03-11"}, status=422)
    api.patch(f"deals/{deal['id']}", {"actual_close": None}, status=422)


def test_closing_in_the_form_can_set_the_date(api):
    deal = api.deal()
    saved = api.patch(f"deals/{deal['id']}", {"stage": "won", "actual_close": "2026-03-02"})
    assert saved["actual_close"] == "2026-03-02"


def test_open_deal_has_no_actual_close_date(api):
    deal = api.deal()
    api.patch(f"deals/{deal['id']}", {"actual_close": "2026-03-02"}, status=422)


def test_winning_makes_the_main_contact_a_customer_who_stays_one(api):
    contact = api.contact()
    deal = api.deal(contact_id=contact["id"])
    api.move(deal, "lost")
    assert api.get(f"contacts/{contact['id']}")["status"] == "lead"
    api.move(deal, "won")
    assert api.get(f"contacts/{contact['id']}")["status"] == "customer"
    api.move(deal, "proposal")
    assert api.get(f"contacts/{contact['id']}")["status"] == "customer"


def test_winning_in_the_form_uses_the_contact_being_saved(api):
    old, new = api.contact(name="Old"), api.contact(name="New")
    deal = api.deal(contact_id=old["id"])
    api.patch(f"deals/{deal['id']}", {"stage": "won", "contact_id": new["id"]})
    assert api.get(f"contacts/{old['id']}")["status"] == "lead"
    assert api.get(f"contacts/{new['id']}")["status"] == "customer"


def test_winning_works_without_a_main_contact(api):
    assert api.move(api.deal(), "won")["stage"] == "won"


def test_reopening_brings_back_the_expected_date(api):
    deal = api.deal(expected_close="2026-03-01")
    api.move(deal, "won")
    reopened = api.move(deal, "negotiation")
    assert (reopened["actual_close"], reopened["expected_close"]) == (None, "2026-03-01")


@pytest.mark.parametrize(
    ("stage", "reached", "status"),
    [("won", "negotiation", "customer"), ("lost", "new", "lead")],
)
def test_deal_added_as_closed(api, stage, reached, status):
    contact = api.contact()
    deal = api.deal(stage=stage, contact_id=contact["id"])
    assert (deal["actual_close"], deal["furthest_stage"]) == (TODAY_TEXT, reached)
    assert descriptions(api, deal) == []
    assert api.get(f"contacts/{contact['id']}")["status"] == status


@pytest.mark.parametrize("target", ["qualified", "won", "lost"])
def test_form_and_board_give_the_same_result(api, target):
    results = []
    for change in ("form", "board"):
        contact = api.contact()
        deal = api.deal(contact_id=contact["id"], stage="proposal")
        api.deal(stage=target, name="Already there")
        top = next(d for d in api.get("deals") if d["stage"] == target and d["position"] == 0)
        if change == "form":
            saved = api.patch(f"deals/{deal['id']}", {"stage": target})
        else:
            saved = api.move(deal, target, before=top)
        same = {k: v for k, v in saved.items() if k not in ("id", "organization_id", "contact_id")}
        status = api.get(f"contacts/{contact['id']}")["status"]
        results.append((same, descriptions(api, deal), status))
    assert results[0] == results[1]


def test_cards_go_where_they_are_dropped(api):
    d, c, b, a = (api.deal(name=n) for n in "DCBA")  # each is added at the top
    assert api.column("new") == ["A", "B", "C", "D"]
    api.move(a, "new", before=c)
    assert api.column("new") == ["B", "A", "C", "D"]
    api.move(d, "new", before=b)
    assert api.column("new") == ["D", "B", "A", "C"]
    api.move(b, "new")
    assert api.column("new") == ["D", "A", "C", "B"]
    api.move(a, "new", before=c)  # already there
    assert api.column("new") == ["D", "A", "C", "B"]

    api.move(a, "won")  # an empty column
    assert (api.column("new"), api.column("won")) == (["D", "C", "B"], ["A"])
    api.move(b, "won", before=a)
    api.move(c, "won", before=a)
    api.move(d, "won")
    assert (api.column("new"), api.column("won")) == ([], ["B", "C", "A", "D"])


def test_form_puts_a_moved_card_on_top_and_deleting_leaves_no_gap(api):
    b, a = api.deal(name="B"), api.deal(name="A")
    api.deal(name="C", stage="lost")
    api.patch(f"deals/{b['id']}", {"stage": "lost"})
    assert (api.column("new"), api.column("lost")) == (["A"], ["B", "C"])
    api.delete(f"deals/{b['id']}")
    api.move(a, "lost")
    assert api.column("lost") == ["C", "A"]


def test_failed_moves_change_nothing(api, monkeypatch):
    b, a = api.deal(name="B"), api.deal(name="A")
    before = api.get("deals")
    api.move(a, "won", before=b, status=422)  # B isn't in Won
    api.move(a, "new", before=a, status=422)
    api.move(a, "won", before={"id": 999}, status=422)
    api.move({"id": 999}, "won", status=404)

    def fail(*_args):
        raise RuntimeError("stopped half way")

    monkeypatch.setattr("app.services.activities.add_stage_change", fail)
    with pytest.raises(RuntimeError):
        api.move(a, "won")
    assert api.get("deals") == before
