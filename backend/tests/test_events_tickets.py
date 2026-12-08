from datetime import datetime, timedelta, timezone
from tests.conftest import create_sample_event, signup_org


def test_slug_uniqueness_and_publish_lifecycle(client):
    token, _ = signup_org(client, "Summit Org", "summit@example.com")
    headers = {"Authorization": f"Bearer {token}"}

    ev1 = create_sample_event(client, token, "TechFest 2027")
    ev2 = create_sample_event(client, token, "TechFest 2027")
    assert ev1["slug"] == "techfest-2027"
    assert ev2["slug"] == "techfest-2027-2"

    # Draft event is not publicly accessible
    assert client.get(f"/api/public/events/{ev1['slug']}").status_code == 404

    # Publish event -> public endpoint accessible without auth
    pub = client.post(f"/api/events/{ev1['id']}/publish", headers=headers)
    assert pub.status_code == 200
    assert pub.json()["status"] == "published"

    public_res = client.get(f"/api/public/events/{ev1['slug']}")
    assert public_res.status_code == 200
    assert public_res.json()["registration_open"] is True

    # Close registrations -> public page loads but registration_open is False
    close_res = client.post(f"/api/events/{ev1['id']}/close", headers=headers)
    assert close_res.status_code == 200
    closed_public = client.get(f"/api/public/events/{ev1['slug']}")
    assert closed_public.json()["registration_open"] is False


def test_ticket_capacity_and_deadline_enforcement(client):
    token, _ = signup_org(client, "Cap Org", "cap@example.com")
    headers = {"Authorization": f"Bearer {token}"}
    ev = create_sample_event(client, token, "Limited Seats Event")

    # Configure 2 ticket categories with event max_capacity = 2
    now = datetime.now(timezone.utc)
    t_res = client.put(
        f"/api/events/{ev['id']}/tickets",
        headers=headers,
        json={
            "max_capacity": 2,
            "registration_start": (now - timedelta(hours=1)).isoformat(),
            "registration_end": (now + timedelta(hours=2)).isoformat(),
            "categories": [
                {"name": "Student", "quantity": 1, "sort_order": 0},
                {"name": "General", "quantity": 5, "sort_order": 1},
            ],
        },
    )
    assert t_res.status_code == 200, t_res.text
    cats = t_res.json()["ticket_categories"]
    student_id = cats[0]["id"]
    general_id = cats[1]["id"]

    assert client.post(f"/api/events/{ev['id']}/publish", headers=headers).status_code == 200

    # 1st Student registration succeeds
    r1 = client.post(
        f"/api/public/events/{ev['slug']}/register",
        json={
            "ticket_category_id": student_id,
            "answers": {
                "full_name": "Alice One",
                "email": "alice@test.com",
                "phone": "9876543210",
            },
        },
    )
    assert r1.status_code == 201, r1.text

    # 2nd Student registration fails because Student category quantity=1
    r2 = client.post(
        f"/api/public/events/{ev['slug']}/register",
        json={
            "ticket_category_id": student_id,
            "answers": {
                "full_name": "Bob Two",
                "email": "bob@test.com",
                "phone": "9876543211",
            },
        },
    )
    assert r2.status_code == 400

    # 1st General registration succeeds (total becomes 2 == max_capacity)
    r3 = client.post(
        f"/api/public/events/{ev['slug']}/register",
        json={
            "ticket_category_id": general_id,
            "answers": {
                "full_name": "Charlie Three",
                "email": "charlie@test.com",
                "phone": "9876543212",
            },
        },
    )
    assert r3.status_code == 201

    # Further General registration blocked because overall max_capacity=2 reached
    r4 = client.post(
        f"/api/public/events/{ev['slug']}/register",
        json={
            "ticket_category_id": general_id,
            "answers": {
                "full_name": "Dana Four",
                "email": "dana@test.com",
                "phone": "9876543213",
            },
        },
    )
    assert r4.status_code == 400
    assert client.get(f"/api/public/events/{ev['slug']}").json()["registration_open"] is False

    # Past deadline closes registrations automatically
    past_res = client.put(
        f"/api/events/{ev['id']}/tickets",
        headers=headers,
        json={
            "max_capacity": 10,
            "registration_start": (now - timedelta(days=2)).isoformat(),
            "registration_end": (now - timedelta(minutes=5)).isoformat(),
            "categories": [
                {"id": student_id, "name": "Student", "quantity": 5, "sort_order": 0},
                {"id": general_id, "name": "General", "quantity": 5, "sort_order": 1},
            ],
        },
    )
    assert past_res.status_code == 200
    assert client.get(f"/api/public/events/{ev['slug']}").json()["registration_open"] is False
