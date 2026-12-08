import os
import tempfile
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

# Configure an isolated database for pytest (supports TEST_DATABASE_URL for PostgreSQL CI,
# or defaults to an isolated temporary file DB when running locally without a test DB server).
_TMP_DIR = tempfile.TemporaryDirectory()
TEST_DB_URL = os.environ.get(
    "TEST_DATABASE_URL",
    f"sqlite:///{Path(_TMP_DIR.name) / 'test_suite.db'}",
)
os.environ["DATABASE_URL"] = TEST_DB_URL

from app.config import settings
from app.database import Base, engine as app_engine, get_db
from app.main import app
from app.models import AdminUser
from app.security import hash_password


connect_args = {"check_same_thread": False} if TEST_DB_URL.startswith("sqlite") else {}
test_engine = create_engine(TEST_DB_URL, connect_args=connect_args)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)


@pytest.fixture(scope="session", autouse=True)
def cleanup_test_engine():
    yield
    app_engine.dispose()
    test_engine.dispose()
    _TMP_DIR.cleanup()


@pytest.fixture(autouse=True)
def reset_database():
    Base.metadata.drop_all(bind=test_engine)
    Base.metadata.create_all(bind=test_engine)
    db = TestingSessionLocal()
    try:
        db.add(
            AdminUser(
                email=settings.ADMIN_EMAIL.lower().strip(),
                name="Platform Admin",
                password_hash=hash_password(settings.ADMIN_PASSWORD),
            )
        )
        db.commit()
    finally:
        db.close()
    yield


@pytest.fixture()
def db_session():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


@pytest.fixture()
def client(db_session):
    def override_get_db():
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


def signup_org(client: TestClient, name: str, email: str, password: str = "Secret@123"):
    res = client.post(
        "/api/auth/signup",
        json={
            "name": name,
            "email": email,
            "phone": "+91 9876543210",
            "password": password,
            "description": f"{name} description",
        },
    )
    assert res.status_code == 201, res.text
    data = res.json()
    return data["access_token"], data["organization"]


def create_sample_event(client: TestClient, token: str, title: str = "TechFest 2027"):
    res = client.post(
        "/api/events",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "title": title,
            "description": "A full-day community engineering summit.",
            "category": "Conference",
            "event_date": "2027-04-15",
            "start_time": "09:30",
            "end_time": "17:00",
            "mode": "offline",
            "venue": "Main Auditorium",
            "max_capacity": 50,
        },
    )
    assert res.status_code == 201, res.text
    return res.json()
