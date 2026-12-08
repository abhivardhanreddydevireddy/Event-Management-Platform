from datetime import date, timezone
from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models import Event, Organization, Registration, TicketCategory
from app.security import get_current_organization


router = APIRouter(prefix="/api/dashboard", tags=["Organization Dashboard"])


@router.get("")
def get_organization_dashboard(
    current_org: Organization = Depends(get_current_organization),
    db: Session = Depends(get_db),
):
    today = date.today()

    events = (
        db.query(Event)
        .options(joinedload(Event.ticket_categories))
        .filter(Event.organization_id == current_org.id)
        .order_by(Event.event_date.asc(), Event.created_at.desc())
        .all()
    )

    event_ids = [ev.id for ev in events]

    reg_counts_by_event: dict[int, int] = {}
    if event_ids:
        rows = (
            db.query(Registration.event_id, func.count(Registration.id))
            .filter(Registration.event_id.in_(event_ids))
            .group_by(Registration.event_id)
            .all()
        )
        reg_counts_by_event = {ev_id: count for ev_id, count in rows}

    total_events = len(events)
    active_events = sum(
        1 for ev in events if ev.status == "published" and ev.event_date >= today
    )
    total_registrations = sum(reg_counts_by_event.values())

    def serialize_event_summary(ev: Event) -> dict:
        cat_total = sum(tc.quantity for tc in ev.ticket_categories)
        capacity = ev.max_capacity if ev.max_capacity is not None else cat_total
        reg_count = reg_counts_by_event.get(ev.id, 0)
        return {
            "id": ev.id,
            "title": ev.title,
            "slug": ev.slug,
            "category": ev.category,
            "event_date": ev.event_date.isoformat(),
            "start_time": ev.start_time,
            "end_time": ev.end_time,
            "mode": ev.mode,
            "venue": ev.venue,
            "status": ev.status,
            "banner_url": ev.banner_url,
            "total_registrations": reg_count,
            "capacity": capacity,
            "remaining_seats": max(capacity - reg_count, 0) if capacity else 0,
        }

    upcoming_events = [
        serialize_event_summary(ev) for ev in events if ev.event_date >= today
    ]
    past_events = [
        serialize_event_summary(ev)
        for ev in sorted(events, key=lambda e: e.event_date, reverse=True)
        if ev.event_date < today
    ]

    recent_registrations = []
    if event_ids:
        recent_rows = (
            db.query(Registration, Event.title, TicketCategory.name)
            .join(Event, Registration.event_id == Event.id)
            .join(TicketCategory, Registration.ticket_category_id == TicketCategory.id)
            .filter(Event.organization_id == current_org.id)
            .order_by(Registration.created_at.desc())
            .limit(10)
            .all()
        )
        for reg, event_title, ticket_name in recent_rows:
            created = reg.created_at
            if created.tzinfo is None:
                created = created.replace(tzinfo=timezone.utc)
            recent_registrations.append(
                {
                    "id": reg.id,
                    "registration_code": reg.registration_code,
                    "event_id": reg.event_id,
                    "event_title": event_title,
                    "ticket_category_name": ticket_name,
                    "participant_name": reg.participant_name or "Participant",
                    "participant_email": reg.participant_email or "",
                    "created_at": created.isoformat(),
                }
            )

    return {
        "stats": {
            "total_events": total_events,
            "active_events": active_events,
            "total_registrations": total_registrations,
        },
        "upcoming_events": upcoming_events,
        "past_events": past_events,
        "recent_registrations": recent_registrations,
    }
