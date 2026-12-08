from app.config import settings
from tests.conftest import create_sample_event, signup_org


def test_admin_org_toggle_and_event_takedown(client):
    token_org, org = signup_org(client, "Community Org", "comm@example.com", "Pass@123")
    org_headers = {"Authorization": f"Bearer {token_org}"}
    ev = create_sample_event(client, token_org, "Community Meetup")
    client.post(f"/api/events/{ev['id']}/publish", headers=org_headers)

    # Admin login
    admin_res = client.post(
        "/api/admin/login",
        json={"email": settings.ADMIN_EMAIL, "password": settings.ADMIN_PASSWORD},
    )
    assert admin_res.status_code == 200
    admin_headers = {"Authorization": f"Bearer {admin_res.json()['access_token']}"}

    stats = client.get("/api/admin/stats", headers=admin_headers).json()
    assert stats["total_organizations"] == 1
    assert stats["published_events"] == 1

    # Take down event -> returns 410 publicly and org cannot republish
    td = client.post(
        f"/api/admin/events/{ev['id']}/takedown",
        headers=admin_headers,
        json={"reason": "Spam event"},
    )
    assert td.status_code == 200
    assert client.get(f"/api/public/events/{ev['slug']}").status_code == 410
    assert client.post(f"/api/events/{ev['id']}/publish", headers=org_headers).status_code == 403

    # Deactivate org -> org login is blocked
    toggle = client.patch(
        f"/api/admin/organizations/{org['id']}/toggle-active",
        headers=admin_headers,
    )
    assert toggle.status_code == 200
    assert toggle.json()["is_active"] is False

    blocked_login = client.post(
        "/api/auth/login",
        json={"email": "comm@example.com", "password": "Pass@123"},
    )
    assert blocked_login.status_code == 403
