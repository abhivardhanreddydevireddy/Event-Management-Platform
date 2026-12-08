from tests.conftest import create_sample_event, signup_org


def test_org_signup_login_and_duplicate_email(client):
    token, org = signup_org(client, "Alpha Org", "alpha@org.com", "StrongPass@1")
    assert org["email"] == "alpha@org.com"
    assert token

    # Duplicate email rejected
    dup = client.post(
        "/api/auth/signup",
        json={
            "name": "Alpha Clone",
            "email": "alpha@org.com",
            "phone": "9999999999",
            "password": "Password123",
        },
    )
    assert dup.status_code == 409

    # Wrong password rejected
    bad_login = client.post(
        "/api/auth/login",
        json={"email": "alpha@org.com", "password": "WrongPassword"},
    )
    assert bad_login.status_code == 401

    # Valid login succeeds
    good_login = client.post(
        "/api/auth/login",
        json={"email": "alpha@org.com", "password": "StrongPass@1"},
    )
    assert good_login.status_code == 200
    assert good_login.json()["organization"]["name"] == "Alpha Org"


def test_server_side_multi_tenant_isolation(client):
    token_a, _ = signup_org(client, "Org A", "orga@example.com")
    token_b, _ = signup_org(client, "Org B", "orgb@example.com")

    event_a = create_sample_event(client, token_a, "Org A Private Conf")
    eid = event_a["id"]
    headers_b = {"Authorization": f"Bearer {token_b}"}

    # Org B cannot list, view, edit, publish, inspect registrations, export, or delete Org A's event
    list_b = client.get("/api/events", headers=headers_b)
    assert list_b.status_code == 200
    assert list_b.json() == []

    assert client.get(f"/api/events/{eid}", headers=headers_b).status_code == 403
    assert (
        client.put(f"/api/events/{eid}", headers=headers_b, json={"title": "Hacked"}).status_code
        == 403
    )
    assert (
        client.put(
            f"/api/events/{eid}/landing-page",
            headers=headers_b,
            json={"landing_page_config": {}},
        ).status_code
        == 403
    )
    assert (
        client.put(
            f"/api/events/{eid}/form-schema",
            headers=headers_b,
            json={"form_schema": []},
        ).status_code
        == 403
    )
    assert client.post(f"/api/events/{eid}/publish", headers=headers_b).status_code == 403
    assert client.get(f"/api/events/{eid}/registrations", headers=headers_b).status_code == 403
    assert (
        client.get(f"/api/events/{eid}/registrations/export", headers=headers_b).status_code
        == 403
    )
    assert client.delete(f"/api/events/{eid}", headers=headers_b).status_code == 403
