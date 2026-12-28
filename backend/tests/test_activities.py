import pytest


def test_an_activity_needs_exactly_one_contact_or_deal(api):
    contact, deal = api.contact(), api.deal()
    api.activity(status=422)
    api.activity(status=422, contact_id=contact["id"], deal_id=deal["id"])
    api.activity(status=422, contact_id=999)
    api.activity(status=422, deal_id=999)
    assert api.activity(contact_id=contact["id"])["happened_at"] == "2026-03-10T09:30:00"
    assert api.activity(deal_id=deal["id"])["deal_name"] == "Big sale"


@pytest.mark.parametrize("bad", [{"type": "stage_change"}, {"type": "fax"}, {"description": " "}])
def test_bad_activities_are_refused(api, bad):
    api.activity(status=422, **{"contact_id": api.contact()["id"]} | bad)


def test_timelines_are_newest_first_and_a_contacts_includes_their_deals(api):
    contact = api.contact()
    deal = api.deal(contact_id=contact["id"])
    api.deal(name="Someone else's")
    api.activity(contact_id=contact["id"], description="Middle", happened_at="2026-03-05T10:00:00")
    api.activity(deal_id=deal["id"], description="Oldest", happened_at="2026-03-01T10:00:00")
    api.move(deal, "qualified")

    def entries(path):
        return [(a["description"], a["deal_name"]) for a in api.get(path)]

    assert entries(f"contacts/{contact['id']}/timeline") == [
        ("Moved from New to Qualified", "Big sale"),
        ("Middle", None),
        ("Oldest", "Big sale"),
    ]
    assert entries(f"deals/{deal['id']}/timeline") == [
        ("Moved from New to Qualified", "Big sale"),
        ("Oldest", "Big sale"),
    ]
    api.get("contacts/999/timeline", status=404)
    api.get("deals/999/timeline", status=404)


def test_stage_changes_cant_be_edited_or_deleted(api):
    deal = api.deal()
    api.move(deal, "qualified")
    [entry] = api.get(f"deals/{deal['id']}/timeline")
    api.patch(f"activities/{entry['id']}", {"description": "Nope"}, status=422)
    api.delete(f"activities/{entry['id']}", status=422)
    assert api.get(f"deals/{deal['id']}/timeline") == [entry]


def test_activity_can_be_edited_and_marked_done(api):
    activity = api.activity(contact_id=api.contact()["id"], follow_up_on="2026-03-12")
    path = f"activities/{activity['id']}"
    assert api.patch(path, {"done": True})["done"] is True
    saved = api.patch(path, {"type": "call", "description": "Changed"})
    assert (saved["type"], saved["description"], saved["done"]) == ("call", "Changed", True)
    # Without a follow-up date there is nothing to be done.
    assert api.patch(path, {"follow_up_on": None})["done"] is False
    api.patch(path, {"description": None}, status=422)
