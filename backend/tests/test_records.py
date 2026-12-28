import pytest


def test_blank_optional_fields_are_empty_and_names_are_trimmed(api):
    organization = api.organization(name="  Acme  ", website=" ", notes="Hi ")
    assert (organization["name"], organization["website"]) == ("Acme", None)
    assert organization["notes"] == "Hi"


def test_organization_can_be_edited_and_counts_its_records(api):
    organization = api.organization()
    api.contact(organization_id=organization["id"])
    api.deal(organization_id=organization["id"], value=500)
    api.deal(organization_id=organization["id"], value=900, stage="won")
    saved = api.patch(f"organizations/{organization['id']}", {"industry": "Retail"})
    assert (saved["name"], saved["industry"]) == ("Acme", "Retail")
    assert (saved["contact_count"], saved["deal_count"], saved["open_value"]) == (1, 2, 500)
    assert api.get("organizations") == [saved]


def test_contact_can_be_edited_and_unlinked(api):
    organization = api.organization()
    contact = api.contact(organization_id=organization["id"])
    assert (contact["status"], contact["organization_name"]) == ("lead", "Acme")
    saved = api.patch(f"contacts/{contact['id']}", {"status": "qualified", "organization_id": None})
    assert (saved["status"], saved["organization_name"]) == ("qualified", None)


@pytest.mark.parametrize("body", [{"name": ""}, {"status": "friend"}, {"organization_id": 999}])
def test_bad_contacts_are_refused(api, body):
    api.post("contacts", {"name": "Ada"} | body, status=422)


def test_missing_records(api):
    for path in ("organizations/9", "contacts/9", "deals/9"):
        api.get(path, status=404)
        api.get(f"{path}/delete-preview", status=404)
        api.patch(path, {"name": "X"}, status=404)
        api.delete(path, status=404)
    api.delete("activities/9", status=404)


def test_deleting_an_organization_keeps_its_contacts_and_deals(api):
    organization = api.organization()
    contact = api.contact(organization_id=organization["id"])
    deal = api.deal(organization_id=organization["id"], contact_id=contact["id"])
    api.activity(deal_id=deal["id"], follow_up_on="2026-03-12")
    preview = api.get(f"organizations/{organization['id']}/delete-preview")
    assert preview == {
        "contacts": 1, "deals": 1, "activities": 0, "stage_changes": 0, "open_follow_ups": 0,
    }  # fmt: skip
    api.delete(f"organizations/{organization['id']}")
    api.get(f"organizations/{organization['id']}", status=404)
    assert api.get(f"contacts/{contact['id']}")["organization_id"] is None
    kept = api.get(f"deals/{deal['id']}")
    assert (kept["organization_id"], kept["contact_id"]) == (None, contact["id"])
    assert len(api.get(f"deals/{deal['id']}/timeline")) == 1
    # A deal that has lost its organization can still be edited.
    api.patch(f"deals/{deal['id']}", {"organization_id": None, "value": 5})


def test_deleting_a_contact_keeps_deals_and_deletes_its_own_activities(api):
    contact = api.contact()
    deal = api.deal(contact_id=contact["id"])
    api.activity(contact_id=contact["id"])
    api.activity(contact_id=contact["id"], follow_up_on="2026-03-12")
    api.activity(contact_id=contact["id"], follow_up_on="2026-03-12", done=True)
    api.activity(deal_id=deal["id"], follow_up_on="2026-03-12")
    preview = api.get(f"contacts/{contact['id']}/delete-preview")
    assert preview == {
        "contacts": 0, "deals": 1, "activities": 3, "stage_changes": 0, "open_follow_ups": 1,
    }  # fmt: skip
    api.delete(f"contacts/{contact['id']}")
    assert api.get(f"deals/{deal['id']}")["contact_id"] is None
    assert len(api.get(f"deals/{deal['id']}/timeline")) == 1
    assert len(api.get("dashboard")["follow_ups"]["upcoming"]) == 1
    assert len(api.get("dashboard")["recent"]) == 1


def test_deleting_a_deal_deletes_its_timeline_and_keeps_the_rest(api):
    contact = api.contact()
    deal = api.deal(contact_id=contact["id"])
    api.activity(contact_id=contact["id"])
    api.activity(deal_id=deal["id"])
    api.activity(deal_id=deal["id"], follow_up_on="2026-03-12")
    api.move(deal, "qualified")
    preview = api.get(f"deals/{deal['id']}/delete-preview")
    assert preview == {
        "contacts": 0, "deals": 0, "activities": 2, "stage_changes": 1, "open_follow_ups": 1,
    }  # fmt: skip
    api.delete(f"deals/{deal['id']}")
    assert api.get(f"organizations/{deal['organization_id']}")["deal_count"] == 0
    assert len(api.get(f"contacts/{contact['id']}/timeline")) == 1
    assert len(api.get("dashboard")["recent"]) == 1


def test_deleting_an_activity_keeps_everything_else(api):
    contact = api.contact()
    first, second = (api.activity(contact_id=contact["id"], description=d) for d in "AB")
    api.delete(f"activities/{first['id']}")
    assert [a["id"] for a in api.get(f"contacts/{contact['id']}/timeline")] == [second["id"]]
