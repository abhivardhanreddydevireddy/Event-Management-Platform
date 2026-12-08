import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.config import settings
from app.database import Base, SessionLocal, engine
from app.models import AdminUser
from app.routers import admin, auth, dashboard, events, public, registrations, uploads
from app.security import hash_password


logging.basicConfig(level=logging.INFO)


def ensure_default_admin() -> None:
    db = SessionLocal()
    try:
        admin_email = settings.ADMIN_EMAIL.lower().strip()
        existing = db.query(AdminUser).filter(AdminUser.email == admin_email).first()
        if not existing:
            db.add(
                AdminUser(
                    email=admin_email,
                    name="Platform Admin",
                    password_hash=hash_password(settings.ADMIN_PASSWORD),
                )
            )
            db.commit()
    finally:
        db.close()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(bind=engine)
    ensure_default_admin()
    yield


app = FastAPI(
    title="EventCraft — Event Management & Registration Platform",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_URL, "http://localhost:5173", "http://127.0.0.1:5173"],
    allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/uploads", StaticFiles(directory=str(settings.UPLOAD_DIR)), name="uploads")

app.include_router(auth.router)
app.include_router(dashboard.router)
app.include_router(events.router)
app.include_router(registrations.router)
app.include_router(public.router)
app.include_router(uploads.router)
app.include_router(admin.router)


@app.get("/api/health")
def health_check():
    return {"status": "ok"}
