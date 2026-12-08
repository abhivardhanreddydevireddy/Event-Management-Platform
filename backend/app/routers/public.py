import secrets
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models import Event, Organization, Registration, TicketCategory
from app.schemas import (
    PublicEventOut,
    PublicRegistrationIn,
    RegistrationOut,
    TicketCategoryOut,
)
from app.utils.email import send_registration_confirmation_email
from app.utils.form_validator import (
    extract_participant_summary,
    validate_dynamic_answers,
)


router = APIRouter(prefix="/api/public/events", tags=["Public Event & Registration"])


def _as_utc(dt: datetime | None) -> datetime | None:
    if dt is None:
        return None
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def _evaluate_registration_state(event: Event) -> tuple[bool, str | None, int | None]:
    if event.status == "closed":
        return False, "Registrations have been closed by the organizer.", 0
    if event.status == "cancelled":
        return False, "This event has been cancelled.", 0
    if event.status != "published":
        return False, "Registrations are not currently open for this event.", 0

    now = datetime.now(timezone.utc)
    reg_start = _as_utc(event.registration_start)
    reg_end = _as_utc(event.registration_end)

    if reg_start and now < reg_start:
        return False, f"Registrations open on {reg_start.strftime('%b %d, %Y %H:%M UTC')}.", None
    if reg_end and now > reg_end:
        return False, "The registration deadline has passed.", 0

    total_registered = sum(tc.registered_count for tc in event.ticket_categories)
    total_cat_qty = sum(tc.quantity for tc in event.ticket_categories)
    effective_cap = event.max_capacity if event.max_capacity is not None else total_cat_qty
    remaining_overall = max(effective_cap - total_registered, 0)

    cat_remaining = sum(max(tc.quantity - tc.registered_count, 0) for tc in event.ticket_categories)
    if remaining_overall <= 0 or cat_remaining <= 0:
        return False, "All seats for this event are sold out.", 0

    return True, None, min(remaining_overall, cat_remaining)


@router.get("/{slug}", response_model=PublicEventOut)
def get_public_event(slug: str, db: Session = Depends(get_db)):
    event = (
        db.query(Event)
        .options(joinedload(Event.ticket_categories), joinedload(Event.organization))
        .filter(Event.slug == slug)
        .first()
    )
    if not event or not event.organization.is_active:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found.",
        )

    if event.status == "draft":
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="This event has not been published yet.",
        )

    if event.status == "taken_down":
        raise HTTPException(
            status_code=status.HTTP_410_GONE,
            detail="This event is no longer available on the platform.",
        )

    reg_open, closed_reason, remaining_seats = _evaluate_registration_state(event)
    total_regs = sum(tc.registered_count for tc in event.ticket_categories)

    cats = [
        TicketCategoryOut(
            id=tc.id,
            event_id=tc.event_id,
            name=tc.name,
            description=tc.description,
            quantity=tc.quantity,
            registered_count=tc.registered_count,
            remaining=max(tc.quantity - tc.registered_count, 0),
            sort_order=tc.sort_order,
        )
        for tc in event.ticket_categories
    ]

    return PublicEventOut(
        id=event.id,
        slug=event.slug,
        title=event.title,
        description=event.description,
        category=event.category,
        event_date=event.event_date,
        start_time=event.start_time,
        end_time=event.end_time,
        mode=event.mode,
        venue=event.venue,
        organizer_details=event.organizer_details,
        contact_email=event.contact_email,
        contact_phone=event.contact_phone,
        banner_url=event.banner_url,
        logo_url=event.logo_url,
        gallery_urls=event.gallery_urls or [],
        promo_video_url=event.promo_video_url,
        status=event.status,
        registration_start=event.registration_start,
        registration_end=event.registration_end,
        max_capacity=event.max_capacity,
        landing_page_config=event.landing_page_config or {},
        form_schema=event.form_schema or [],
        ticket_categories=cats,
        organization={
            "name": event.organization.name,
            "logo_url": event.organization.logo_url,
            "description": event.organization.description,
        },
        total_registrations=total_regs,
        remaining_seats=remaining_seats,
        registration_open=reg_open,
        registration_closed_reason=closed_reason,
    )


@router.post("/{slug}/register", response_model=RegistrationOut, status_code=status.HTTP_201_CREATED)
def submit_public_registration(
    slug: str,
    payload: PublicRegistrationIn,
    db: Session = Depends(get_db),
):
    # Lock event row to serialize seat count checks safely under PostgreSQL concurrency
    event = (
        db.query(Event)
        .filter(Event.slug == slug)
        .with_for_update()
        .first()
    )
    if not event:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Event not found.")

    org = db.query(Organization).filter(Organization.id == event.organization_id).first()
    if not org or not org.is_active:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event organization is unavailable.",
        )

    ticket_categories = (
        db.query(TicketCategory)
        .filter(TicketCategory.event_id == event.id)
        .with_for_update()
        .all()
    )

    # Check status & registration window
    if event.status != "published":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Registrations are currently closed for this event.",
        )

    now = datetime.now(timezone.utc)
    reg_start = _as_utc(event.registration_start)
    reg_end = _as_utc(event.registration_end)
    if reg_start and now < reg_start:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Registrations have not opened yet.",
        )
    if reg_end and now > reg_end:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The registration deadline has passed.",
        )

    total_registered = sum(tc.registered_count for tc in ticket_categories)
    if event.max_capacity is not None and total_registered >= event.max_capacity:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This event has reached its maximum registration capacity.",
        )

    selected_cat = next(
        (tc for tc in ticket_categories if tc.id == payload.ticket_category_id), None
    )
    if not selected_cat:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Selected ticket category does not exist for this event.",
        )
    if selected_cat.registered_count >= selected_cat.quantity:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"'{selected_cat.name}' tickets are sold out.",
        )

    cleaned_answers, field_errors = validate_dynamic_answers(
        event.form_schema or [], payload.answers or {}
    )
    if field_errors:
        raise HTTPException(
            status_code=422,
            detail={"message": "Please correct the highlighted form errors.", "errors": field_errors},
        )

    p_name, p_email, p_phone = extract_participant_summary(
        event.form_schema or [], cleaned_answers
    )
    reg_code = f"EVT-{datetime.now(timezone.utc).year}-{secrets.token_hex(3).upper()}"

    selected_cat.registered_count += 1
    registration = Registration(
        event_id=event.id,
        ticket_category_id=selected_cat.id,
        registration_code=reg_code,
        participant_name=p_name,
        participant_email=p_email,
        participant_phone=p_phone,
        answers=cleaned_answers,
        email_sent=False,
    )
    db.add(registration)
    db.commit()
    db.refresh(registration)

    if p_email:
        sent = send_registration_confirmation_email(
            to_email=p_email,
            participant_name=p_name or "Participant",
            event_title=event.title,
            event_date=event.event_date.isoformat(),
            event_time=f"{event.start_time} - {event.end_time}",
            venue=event.venue,
            ticket_name=selected_cat.name,
            registration_code=registration.registration_code,
            organization_name=org.name,
        )
        if sent:
            registration.email_sent = True
            db.commit()
            db.refresh(registration)

    return RegistrationOut(
        id=registration.id,
        event_id=registration.event_id,
        ticket_category_id=registration.ticket_category_id,
        ticket_category_name=selected_cat.name,
        registration_code=registration.registration_code,
        participant_name=registration.participant_name,
        participant_email=registration.participant_email,
        participant_phone=registration.participant_phone,
        answers=registration.answers,
        email_sent=registration.email_sent,
        created_at=registration.created_at,
    )
