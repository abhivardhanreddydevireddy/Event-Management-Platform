from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.defaults import DEFAULT_FORM_SCHEMA, build_default_landing_page
from app.models import Event, Organization, TicketCategory
from app.schemas import (
    EventCreate,
    EventOut,
    EventUpdate,
    FormSchemaUpdate,
    LandingPageUpdate,
    TicketCategoryOut,
    TicketConfigUpdate,
)
from app.security import get_current_organization
from app.utils.slugify import generate_unique_slug


router = APIRouter(prefix="/api/events", tags=["Events & Builders"])


def _get_owned_event(db: Session, event_id: int, org_id: int) -> Event:
    event = (
        db.query(Event)
        .options(joinedload(Event.ticket_categories))
        .filter(Event.id == event_id)
        .first()
    )
    if not event:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Event not found.")
    if event.organization_id != org_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to access or modify this event.",
        )
    return event


def serialize_event(event: Event) -> EventOut:
    cats = []
    total_regs = 0
    total_cat_qty = 0
    for tc in event.ticket_categories:
        total_regs += tc.registered_count
        total_cat_qty += tc.quantity
        cats.append(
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
        )

    effective_cap = event.max_capacity if event.max_capacity is not None else total_cat_qty
    remaining_seats = max(effective_cap - total_regs, 0) if effective_cap is not None else None

    return EventOut(
        id=event.id,
        organization_id=event.organization_id,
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
        takedown_reason=event.takedown_reason,
        registration_start=event.registration_start,
        registration_end=event.registration_end,
        max_capacity=event.max_capacity,
        landing_page_config=event.landing_page_config or {},
        form_schema=event.form_schema or [],
        ticket_categories=cats,
        total_registrations=total_regs,
        remaining_seats=remaining_seats,
        created_at=event.created_at,
        updated_at=event.updated_at,
    )


@router.get("", response_model=list[EventOut])
def list_my_events(
    current_org: Organization = Depends(get_current_organization),
    db: Session = Depends(get_db),
):
    events = (
        db.query(Event)
        .options(joinedload(Event.ticket_categories))
        .filter(Event.organization_id == current_org.id)
        .order_by(Event.created_at.desc())
        .all()
    )
    return [serialize_event(ev) for ev in events]


@router.post("", response_model=EventOut, status_code=status.HTTP_201_CREATED)
def create_event(
    payload: EventCreate,
    current_org: Organization = Depends(get_current_organization),
    db: Session = Depends(get_db),
):
    slug_source = payload.slug.strip() if payload.slug else payload.title
    unique_slug = generate_unique_slug(db, slug_source)

    default_landing = build_default_landing_page(
        title=payload.title.strip(),
        description=payload.description.strip(),
        venue=payload.venue.strip(),
        mode=payload.mode,
        event_date=payload.event_date.isoformat(),
        start_time=payload.start_time.strip(),
        end_time=payload.end_time.strip(),
        contact_email=payload.contact_email or current_org.email,
        contact_phone=payload.contact_phone or current_org.phone,
        organizer_details=payload.organizer_details or current_org.name,
    )

    event = Event(
        organization_id=current_org.id,
        slug=unique_slug,
        title=payload.title.strip(),
        description=payload.description.strip(),
        category=payload.category.strip(),
        event_date=payload.event_date,
        start_time=payload.start_time.strip(),
        end_time=payload.end_time.strip(),
        mode=payload.mode,
        venue=payload.venue.strip(),
        organizer_details=payload.organizer_details or current_org.name,
        contact_email=payload.contact_email or current_org.email,
        contact_phone=payload.contact_phone or current_org.phone,
        banner_url=payload.banner_url,
        logo_url=payload.logo_url or current_org.logo_url,
        gallery_urls=payload.gallery_urls,
        promo_video_url=payload.promo_video_url,
        status="draft",
        registration_start=payload.registration_start,
        registration_end=payload.registration_end,
        max_capacity=payload.max_capacity or 100,
        landing_page_config=default_landing,
        form_schema=DEFAULT_FORM_SCHEMA,
    )
    db.add(event)
    db.flush()

    default_ticket = TicketCategory(
        event_id=event.id,
        name="General Admission",
        description="Standard free entry pass",
        quantity=payload.max_capacity or 100,
        registered_count=0,
        sort_order=0,
    )
    db.add(default_ticket)
    db.commit()

    created = _get_owned_event(db, event.id, current_org.id)
    return serialize_event(created)


@router.get("/{event_id}", response_model=EventOut)
def get_event(
    event_id: int,
    current_org: Organization = Depends(get_current_organization),
    db: Session = Depends(get_db),
):
    event = _get_owned_event(db, event_id, current_org.id)
    return serialize_event(event)


@router.put("/{event_id}", response_model=EventOut)
def update_event_details(
    event_id: int,
    payload: EventUpdate,
    current_org: Organization = Depends(get_current_organization),
    db: Session = Depends(get_db),
):
    event = _get_owned_event(db, event_id, current_org.id)

    update_data = payload.model_dump(exclude_unset=True)
    if "slug" in update_data and update_data["slug"]:
        update_data["slug"] = generate_unique_slug(
            db, update_data["slug"], exclude_event_id=event.id
        )

    for key, value in update_data.items():
        if isinstance(value, str):
            value = value.strip()
        setattr(event, key, value)

    db.commit()
    db.refresh(event)
    return serialize_event(_get_owned_event(db, event.id, current_org.id))


@router.put("/{event_id}/landing-page", response_model=EventOut)
def update_landing_page(
    event_id: int,
    payload: LandingPageUpdate,
    current_org: Organization = Depends(get_current_organization),
    db: Session = Depends(get_db),
):
    event = _get_owned_event(db, event_id, current_org.id)
    event.landing_page_config = payload.landing_page_config
    db.commit()
    return serialize_event(_get_owned_event(db, event.id, current_org.id))


@router.put("/{event_id}/form-schema", response_model=EventOut)
def update_form_schema(
    event_id: int,
    payload: FormSchemaUpdate,
    current_org: Organization = Depends(get_current_organization),
    db: Session = Depends(get_db),
):
    event = _get_owned_event(db, event_id, current_org.id)

    seen_ids: set[str] = set()
    cleaned_fields: list[dict] = []
    for field in payload.form_schema:
        if field.id in seen_ids:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Duplicate field id '{field.id}'.",
            )
        seen_ids.add(field.id)

        if field.type in ("dropdown", "radio") and len(field.options) == 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Field '{field.label}' ({field.type}) requires at least one option.",
            )
        cleaned_fields.append(field.model_dump())

    event.form_schema = cleaned_fields
    db.commit()
    return serialize_event(_get_owned_event(db, event.id, current_org.id))


@router.put("/{event_id}/tickets", response_model=EventOut)
def update_ticket_config(
    event_id: int,
    payload: TicketConfigUpdate,
    current_org: Organization = Depends(get_current_organization),
    db: Session = Depends(get_db),
):
    event = _get_owned_event(db, event_id, current_org.id)

    if (
        payload.registration_start
        and payload.registration_end
        and payload.registration_end <= payload.registration_start
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Registration end date must be after the start date.",
        )

    total_registered = sum(tc.registered_count for tc in event.ticket_categories)
    if payload.max_capacity is not None and payload.max_capacity < total_registered:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Maximum capacity ({payload.max_capacity}) cannot be less than current registrations ({total_registered}).",
        )

    existing_map = {tc.id: tc for tc in event.ticket_categories}
    incoming_ids = {cat.id for cat in payload.categories if cat.id is not None}

    # Verify removed categories have zero registrations
    for tc_id, tc in existing_map.items():
        if tc_id not in incoming_ids:
            if tc.registered_count > 0:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Cannot delete ticket category '{tc.name}' because {tc.registered_count} participant(s) have already registered with it.",
                )
            db.delete(tc)

    for idx, cat in enumerate(payload.categories):
        if cat.id is not None and cat.id in existing_map:
            tc = existing_map[cat.id]
            if cat.quantity < tc.registered_count:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Ticket '{cat.name}' quantity ({cat.quantity}) cannot be less than existing registrations ({tc.registered_count}).",
                )
            tc.name = cat.name.strip()
            tc.description = cat.description.strip() if cat.description else None
            tc.quantity = cat.quantity
            tc.sort_order = idx
        else:
            db.add(
                TicketCategory(
                    event_id=event.id,
                    name=cat.name.strip(),
                    description=cat.description.strip() if cat.description else None,
                    quantity=cat.quantity,
                    registered_count=0,
                    sort_order=idx,
                )
            )

    event.max_capacity = payload.max_capacity
    event.registration_start = payload.registration_start
    event.registration_end = payload.registration_end

    db.commit()
    return serialize_event(_get_owned_event(db, event.id, current_org.id))


@router.post("/{event_id}/publish", response_model=EventOut)
def publish_event(
    event_id: int,
    current_org: Organization = Depends(get_current_organization),
    db: Session = Depends(get_db),
):
    event = _get_owned_event(db, event_id, current_org.id)
    if event.status == "taken_down":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This event was taken down by the platform admin and cannot be published.",
        )
    if not event.ticket_categories:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Add at least one ticket category before publishing.",
        )
    event.status = "published"
    db.commit()
    return serialize_event(_get_owned_event(db, event.id, current_org.id))


@router.post("/{event_id}/unpublish", response_model=EventOut)
def unpublish_event(
    event_id: int,
    current_org: Organization = Depends(get_current_organization),
    db: Session = Depends(get_db),
):
    event = _get_owned_event(db, event_id, current_org.id)
    if event.status == "taken_down":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This event was taken down by the platform admin.",
        )
    event.status = "draft"
    db.commit()
    return serialize_event(_get_owned_event(db, event.id, current_org.id))


@router.post("/{event_id}/close", response_model=EventOut)
def close_event_registrations(
    event_id: int,
    current_org: Organization = Depends(get_current_organization),
    db: Session = Depends(get_db),
):
    event = _get_owned_event(db, event_id, current_org.id)
    if event.status == "taken_down":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This event was taken down by the platform admin.",
        )
    event.status = "closed"
    db.commit()
    return serialize_event(_get_owned_event(db, event.id, current_org.id))


@router.post("/{event_id}/cancel", response_model=EventOut)
def cancel_event(
    event_id: int,
    current_org: Organization = Depends(get_current_organization),
    db: Session = Depends(get_db),
):
    event = _get_owned_event(db, event_id, current_org.id)
    event.status = "cancelled"
    db.commit()
    return serialize_event(_get_owned_event(db, event.id, current_org.id))


@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_event(
    event_id: int,
    current_org: Organization = Depends(get_current_organization),
    db: Session = Depends(get_db),
):
    event = _get_owned_event(db, event_id, current_org.id)
    db.delete(event)
    db.commit()
