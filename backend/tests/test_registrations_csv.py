from tests.conftest import create_sample_event, signup_org


def test_dynamic_form_validation_search_and_csv_export(client):
    token, _ = signup_org(client, "Form Org", "form@example.com")
    headers = {"Authorization": f"Bearer {token}"}
    ev = create_sample_event(client, token, "Workshop 2027")

    # Configure custom dynamic form with multiple field types and custom rules
    form_res = client.put(
        f"/api/events/{ev['id']}/form-schema",
        headers=headers,
        json={
            "form_schema": [
                {
                    "id": "full_name",
                    "label": "Full Name",
                    "type": "short_text",
                    "required": True,
                    "rules": {"minLength": 3},
                },
                {
                    "id": "email",
                    "label": "Email",
                    "type": "email",
                    "required": True,
                },
                {
                    "id": "phone",
                    "label": "Phone",
                    "type": "phone",
                    "required": True,
                },
                {
                    "id": "age",
                    "label": "Age",
                    "type": "number",
                    "required": True,
                    "rules": {"minValue": 16, "maxValue": 99},
                },
                {
                    "id": "track",
                    "label": "Track",
                    "type": "dropdown",
                    "required": True,
                    "options": ["Backend", "Frontend"],
                },
            ]
        },
    )
    assert form_res.status_code == 200
    assert client.post(f"/api/events/{ev['id']}/publish", headers=headers).status_code == 200
    cat_id = ev["ticket_categories"][0]["id"]

    # Invalid submission returns 422 with per-field errors
    bad_reg = client.post(
        f"/api/public/events/{ev['slug']}/register",
        json={
            "ticket_category_id": cat_id,
            "answers": {
                "full_name": "A",
                "email": "not-an-email",
                "phone": "123",
                "age": 12,
                "track": "InvalidOption",
            },
        },
    )
    assert bad_reg.status_code == 422
    errs = bad_reg.json()["detail"]["errors"]
    assert set(errs.keys()) == {"full_name", "email", "phone", "age", "track"}

    # Valid registration succeeds
    good_reg = client.post(
        f"/api/public/events/{ev['slug']}/register",
        json={
            "ticket_category_id": cat_id,
            "answers": {
                "full_name": "Neha Kapoor",
                "email": "neha@example.com",
                "phone": "+91 9876543210",
                "age": 22,
                "track": "Backend",
            },
        },
    )
    assert good_reg.status_code == 201
    reg_data = good_reg.json()
    assert reg_data["registration_code"].startswith("EVT-")

    # Dashboard & search
    dash = client.get("/api/dashboard", headers=headers)
    assert dash.status_code == 200
    assert dash.json()["stats"]["total_registrations"] == 1

    search_hit = client.get(
        f"/api/events/{ev['id']}/registrations",
        headers=headers,
        params={"search": "Neha"},
    )
    assert search_hit.status_code == 200
    assert len(search_hit.json()["registrations"]) == 1

    search_miss = client.get(
        f"/api/events/{ev['id']}/registrations",
        headers=headers,
        params={"search": "NonExistentPerson"},
    )
    assert len(search_miss.json()["registrations"]) == 0

    # CSV export includes headers & row
    csv_res = client.get(f"/api/events/{ev['id']}/registrations/export", headers=headers)
    assert csv_res.status_code == 200
    assert "text/csv" in csv_res.headers["content-type"]
    csv_text = csv_res.text
    assert "Registration ID,Ticket Category,Registered At,Full Name,Email,Phone,Age,Track" in csv_text
    assert "Neha Kapoor" in csv_text
    assert "Backend" in csv_text


def test_resend_confirmation_email_delivery(client, monkeypatch):
    from app.config import settings
    from app.utils import email as email_utils

    captured = {}

    class DummyResponse:
        status_code = 200
        text = '{"id": "email_123"}'

    def fake_post(url, headers=None, json=None, timeout=None):
        captured["url"] = url
        captured["headers"] = headers
        captured["json"] = json
        return DummyResponse()

    monkeypatch.setattr(settings, "RESEND_API_KEY", "re_test_key")
    monkeypatch.setattr(settings, "RESEND_FROM_EMAIL", "onboarding@resend.dev")
    monkeypatch.setattr(email_utils.httpx, "post", fake_post)

    token, _ = signup_org(client, "Email Org", "emailorg@example.com")
    headers = {"Authorization": f"Bearer {token}"}
    ev = create_sample_event(client, token, "Mail Summit")
    assert client.post(f"/api/events/{ev['id']}/publish", headers=headers).status_code == 200

    res = client.post(
        f"/api/public/events/{ev['slug']}/register",
        json={
            "ticket_category_id": ev["ticket_categories"][0]["id"],
            "answers": {
                "full_name": "Aarav Mehta",
                "email": "aarav@example.com",
                "phone": "+91 9876543210",
            },
        },
    )
    assert res.status_code == 201
    assert res.json()["email_sent"] is True
    assert captured["url"] == "https://api.resend.com/emails"
    assert captured["json"]["to"] == ["aarav@example.com"]
    assert "Mail Summit" in captured["json"]["subject"]
