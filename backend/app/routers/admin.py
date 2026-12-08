from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models import AdminUser, Event, Organization, Registration
from app.schemas import AdminLogin, AdminTakedownIn, AdminTokenOut
from app.security import create_access_token, get_current_admin, verify_password


router = APIRouter(prefix="/api/admin", tags=["Admin Panel (Bonus)"])


@router.post("/login", response_model=AdminTokenOut)
def admin_login(payload: AdminLogin, db: Session = Depends(get_db)):
    email = payload.email.lower().strip()
    admin = db.query(AdminUser).filter(AdminUser.email == email).first()
    if not admin or not verify_password(payload.password, admin.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid admin credentials.",
        )

    token = create_access_token(str(admin.id), role="admin", extra={"email": admin.email})
    return AdminTokenOut(
        access_token=token,
        admin={"id": admin.id, "email": admin.email, "name": admin.name},
    )


@router.get("/stats")
def get_platform_stats(
    _admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    total_orgs = db.query(func.count(Organization.id)).scalar() or 0
    active_orgs = (
        db.query(func.count(Organization.id))
        .filter(Organization.is_active.is_(True))
        .scalar()
        or 0
    )
    total_events = db.query(func.count(Event.id)).scalar() or 0
    published_events = (
        db.query(func.count(Event.id)).filter(Event.status == "published").scalar() or 0
    )
    total_registrations = db.query(func.count(Registration.id)).scalar() or 0

    return {
        "total_organizations": total_orgs,
        "active_organizations": active_orgs,
        "total_events": total_events,
        "published_events": published_events,
        "total_registrations": total_registrations,
    }


@router.get("/organizations")
def list_all_organizations(
    _admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    orgs = db.query(Organization).order_by(Organization.created_at.desc()).all()

    event_counts = dict(
        db.query(Event.organization_id, func.count(Event.id))
        .group_by(Event.organization_id)
        .all()
    )
    reg_counts = dict(
        db.query(Event.organization_id, func.count(Registration.id))
        .join(Registration, Registration.event_id == Event.id)
        .group_by(Event.organization_id)
        .all()
    )

    return [
        {
            "id": org.id,
            "name": org.name,
            "email": org.email,
            "phone": org.phone,
            "logo_url": org.logo_url,
            "is_active": org.is_active,
            "event_count": event_counts.get(org.id, 0),
            "registration_count": reg_counts.get(org.id, 0),
            "created_at": org.created_at.isoformat(),
        }
        for org in orgs
    ]


@router.patch("/organizations/{org_id}/toggle-active")
def toggle_organization_active(
    org_id: int,
    _admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    org = db.query(Organization).filter(Organization.id == org_id).first()
    if not org:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Organization not found.",
        )
    org.is_active = not org.is_active
    db.commit()
    db.refresh(org)
    return {"id": org.id, "is_active": org.is_active}


@router.get("/events")
def list_all_events(
    _admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    events = (
        db.query(Event)
        .options(joinedload(Event.organization))
        .order_by(Event.created_at.desc())
        .all()
    )
    reg_counts = dict(
        db.query(Registration.event_id, func.count(Registration.id))
        .group_by(Registration.event_id)
        .all()
    )

    return [
        {
            "id": ev.id,
            "title": ev.title,
            "slug": ev.slug,
            "category": ev.category,
            "event_date": ev.event_date.isoformat(),
            "status": ev.status,
            "takedown_reason": ev.takedown_reason,
            "organization_id": ev.organization_id,
            "organization_name": ev.organization.name if ev.organization else "",
            "registration_count": reg_counts.get(ev.id, 0),
            "created_at": ev.created_at.isoformat(),
        }
        for ev in events
    ]


@router.post("/events/{event_id}/takedown")
def takedown_event(
    event_id: int,
    payload: AdminTakedownIn,
    _admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    event = db.query(Event).filter(Event.id == event_id).first()
    if not event:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Event not found.")
    event.status = "taken_down"
    event.takedown_reason = payload.reason.strip()
    db.commit()
    return {"id": event.id, "status": event.status, "takedown_reason": event.takedown_reason}


@router.post("/events/{event_id}/restore")
def restore_event(
    event_id: int,
    _admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    event = db.query(Event).filter(Event.id == event_id).first()
    if not event:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Event not found.")
    event.status = "draft"
    event.takedown_reason = None
    db.commit()
    return {"id": event.id, "status": event.status}
