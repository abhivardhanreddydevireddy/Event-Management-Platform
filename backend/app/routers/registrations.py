import csv
import io
from collections import Counter
from datetime import date, datetime, time, timezone
from fastapi import APIRouter, Depends, Query
from fastapi.responses import StreamingResponse
from sqlalchemy import String, cast, or_
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models import Organization, Registration
from app.routers.events import _get_owned_event
from app.schemas import RegistrationOut
from app.security import get_current_organization


router = APIRouter(prefix="/api/events/{event_id}/registrations", tags=["Event Management"])


def _query_filtered_registrations(
    db: Session,
    event_id: int,
    search: str | None,
    ticket_category_id: int | None,
    date_from: date | None,
    date_to: date | None,
):
    query = (
        db.query(Registration)
        .options(joinedload(Registration.ticket_category))
        .filter(Registration.event_id == event_id)
    )

    if ticket_category_id is not None:
        query = query.filter(Registration.ticket_category_id == ticket_category_id)

    if date_from is not None:
        start_dt = datetime.combine(date_from, time.min, tzinfo=timezone.utc)
        query = query.filter(Registration.created_at >= start_dt)

    if date_to is not None:
        end_dt = datetime.combine(date_to, time.max, tzinfo=timezone.utc)
        query = query.filter(Registration.created_at <= end_dt)

    if search and search.strip():
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Registration.participant_name.ilike(term),
                Registration.participant_email.ilike(term),
                Registration.participant_phone.ilike(term),
                Registration.registration_code.ilike(term),
                cast(Registration.answers, String).ilike(term),
            )
        )

    return query.order_by(Registration.created_at.desc()).all()


@router.get("")
def list_event_registrations(
    event_id: int,
    search: str | None = Query(default=None),
    ticket_category_id: int | None = Query(default=None),
    date_from: date | None = Query(default=None),
    date_to: date | None = Query(default=None),
    current_org: Organization = Depends(get_current_organization),
    db: Session = Depends(get_db),
):
    event = _get_owned_event(db, event_id, current_org.id)

    all_regs = (
        db.query(Registration)
        .filter(Registration.event_id == event.id)
        .order_by(Registration.created_at.asc())
        .all()
    )
    filtered_regs = _query_filtered_registrations(
        db, event.id, search, ticket_category_id, date_from, date_to
    )

    total_registrations = len(all_regs)
    total_cat_qty = sum(tc.quantity for tc in event.ticket_categories)
    effective_capacity = event.max_capacity if event.max_capacity is not None else total_cat_qty
    remaining_seats = max(effective_capacity - total_registrations, 0)

    by_category = [
        {
            "id": tc.id,
            "name": tc.name,
            "quantity": tc.quantity,
            "registered_count": tc.registered_count,
            "remaining": max(tc.quantity - tc.registered_count, 0),
        }
        for tc in event.ticket_categories
    ]

    daily_counts = Counter()
    for reg in all_regs:
        day_key = reg.created_at.date().isoformat()
        daily_counts[day_key] += 1

    over_time = [
        {"date": day, "count": count} for day, count in sorted(daily_counts.items())
    ]

    items = [
        RegistrationOut(
            id=reg.id,
            event_id=reg.event_id,
            ticket_category_id=reg.ticket_category_id,
            ticket_category_name=reg.ticket_category.name if reg.ticket_category else "",
            registration_code=reg.registration_code,
            participant_name=reg.participant_name,
            participant_email=reg.participant_email,
            participant_phone=reg.participant_phone,
            answers=reg.answers or {},
            email_sent=reg.email_sent,
            created_at=reg.created_at,
        )
        for reg in filtered_regs
    ]

    return {
        "stats": {
            "total_registrations": total_registrations,
            "max_capacity": effective_capacity,
            "remaining_seats": remaining_seats,
            "by_category": by_category,
            "over_time": over_time,
        },
        "registrations": items,
    }


@router.get("/export")
def export_event_registrations_csv(
    event_id: int,
    search: str | None = Query(default=None),
    ticket_category_id: int | None = Query(default=None),
    date_from: date | None = Query(default=None),
    date_to: date | None = Query(default=None),
    current_org: Organization = Depends(get_current_organization),
    db: Session = Depends(get_db),
):
    event = _get_owned_event(db, event_id, current_org.id)
    registrations = _query_filtered_registrations(
        db, event.id, search, ticket_category_id, date_from, date_to
    )

    schema_fields = event.form_schema or []
    field_ids = [f.get("id") for f in schema_fields if f.get("id")]
    field_labels = [f.get("label") or f.get("id") for f in schema_fields if f.get("id")]

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["Registration ID", "Ticket Category", "Registered At", *field_labels])

    for reg in registrations:
        answers = reg.answers or {}
        dynamic_values = []
        for fid in field_ids:
            val = answers.get(fid, "")
            if isinstance(val, list):
                val = "; ".join(str(item) for item in val)
            elif isinstance(val, bool):
                val = "Yes" if val else "No"
            dynamic_values.append(val)

        writer.writerow(
            [
                reg.registration_code,
                reg.ticket_category.name if reg.ticket_category else "",
                reg.created_at.strftime("%Y-%m-%d %H:%M UTC"),
                *dynamic_values,
            ]
        )

    output.seek(0)
    filename = f"{event.slug}-participants.csv"
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
