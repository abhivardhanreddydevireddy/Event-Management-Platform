from datetime import date, datetime, timezone
from sqlalchemy import (
    Boolean,
    Column,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import relationship

from app.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


# Uses native JSONB on PostgreSQL and standard JSON on SQLite for fast isolated tests.
JSONType = JSON().with_variant(JSONB, "postgresql")


class Organization(Base):
    __tablename__ = "organizations"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(150), nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    phone = Column(String(40), nullable=False)
    password_hash = Column(String(255), nullable=False)
    logo_url = Column(String(500), nullable=True)
    description = Column(Text, nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    events = relationship("Event", back_populates="organization", cascade="all, delete-orphan")


class Event(Base):
    __tablename__ = "events"

    id = Column(Integer, primary_key=True, index=True)
    organization_id = Column(
        Integer, ForeignKey("organizations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    slug = Column(String(180), unique=True, index=True, nullable=False)

    # Core event details (Module 3)
    title = Column(String(200), nullable=False)
    description = Column(Text, nullable=False)
    category = Column(String(80), nullable=False)
    event_date = Column(Date, nullable=False)
    start_time = Column(String(20), nullable=False)
    end_time = Column(String(20), nullable=False)
    mode = Column(String(20), nullable=False, default="offline")  # offline | online | hybrid
    venue = Column(String(300), nullable=False)
    organizer_details = Column(Text, nullable=True)
    contact_email = Column(String(255), nullable=True)
    contact_phone = Column(String(40), nullable=True)

    # Media (Module 3 + Bonus)
    banner_url = Column(String(500), nullable=True)
    logo_url = Column(String(500), nullable=True)
    gallery_urls = Column(JSONType, default=list, nullable=False)
    promo_video_url = Column(String(500), nullable=True)

    # Publishing & capacity (Modules 6, 7, 9, 10)
    status = Column(String(30), default="draft", nullable=False, index=True)
    takedown_reason = Column(String(500), nullable=True)
    registration_start = Column(DateTime(timezone=True), nullable=True)
    registration_end = Column(DateTime(timezone=True), nullable=True)
    max_capacity = Column(Integer, nullable=True)

    # Landing page & form builders (Modules 4 & 5)
    landing_page_config = Column(JSONType, default=dict, nullable=False)
    form_schema = Column(JSONType, default=list, nullable=False)

    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    organization = relationship("Organization", back_populates="events")
    ticket_categories = relationship(
        "TicketCategory",
        back_populates="event",
        cascade="all, delete-orphan",
        order_by="TicketCategory.sort_order",
    )
    registrations = relationship(
        "Registration", back_populates="event", cascade="all, delete-orphan"
    )


class TicketCategory(Base):
    __tablename__ = "ticket_categories"

    id = Column(Integer, primary_key=True, index=True)
    event_id = Column(
        Integer, ForeignKey("events.id", ondelete="CASCADE"), nullable=False, index=True
    )
    name = Column(String(120), nullable=False)
    description = Column(String(300), nullable=True)
    quantity = Column(Integer, nullable=False)
    registered_count = Column(Integer, default=0, nullable=False)
    sort_order = Column(Integer, default=0, nullable=False)

    event = relationship("Event", back_populates="ticket_categories")
    registrations = relationship("Registration", back_populates="ticket_category")


class Registration(Base):
    __tablename__ = "registrations"

    id = Column(Integer, primary_key=True, index=True)
    event_id = Column(
        Integer, ForeignKey("events.id", ondelete="CASCADE"), nullable=False, index=True
    )
    ticket_category_id = Column(
        Integer, ForeignKey("ticket_categories.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    registration_code = Column(String(40), unique=True, index=True, nullable=False)
    participant_name = Column(String(200), nullable=True, index=True)
    participant_email = Column(String(255), nullable=True, index=True)
    participant_phone = Column(String(60), nullable=True, index=True)
    answers = Column(JSONType, default=dict, nullable=False)
    email_sent = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False, index=True)

    event = relationship("Event", back_populates="registrations")
    ticket_category = relationship("TicketCategory", back_populates="registrations")


class AdminUser(Base):
    __tablename__ = "admin_users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    name = Column(String(120), default="Platform Admin", nullable=False)
    password_hash = Column(String(255), nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
