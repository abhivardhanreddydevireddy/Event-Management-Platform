from datetime import date, datetime
from typing import Any, Literal
from pydantic import BaseModel, EmailStr, Field, field_validator


# --- Auth & Organization ---


class OrganizationSignup(BaseModel):
    name: str = Field(min_length=2, max_length=150)
    email: EmailStr
    phone: str = Field(min_length=7, max_length=40)
    password: str = Field(min_length=6, max_length=128)
    logo_url: str | None = None
    description: str | None = Field(default=None, max_length=2000)


class OrganizationLogin(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1)


class OrganizationUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=150)
    phone: str | None = Field(default=None, min_length=7, max_length=40)
    logo_url: str | None = None
    description: str | None = Field(default=None, max_length=2000)


class OrganizationOut(BaseModel):
    id: int
    name: str
    email: EmailStr
    phone: str
    logo_url: str | None
    description: str | None
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class AuthTokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    organization: OrganizationOut


# --- Ticket Categories ---


class TicketCategoryIn(BaseModel):
    id: int | None = None
    name: str = Field(min_length=1, max_length=120)
    description: str | None = Field(default=None, max_length=300)
    quantity: int = Field(ge=1, le=1000000)
    sort_order: int = 0


class TicketCategoryOut(BaseModel):
    id: int
    event_id: int
    name: str
    description: str | None
    quantity: int
    registered_count: int
    remaining: int = 0
    sort_order: int

    model_config = {"from_attributes": True}


class TicketConfigUpdate(BaseModel):
    max_capacity: int | None = Field(default=None, ge=1)
    registration_start: datetime | None = None
    registration_end: datetime | None = None
    categories: list[TicketCategoryIn] = Field(min_length=1)


# --- Events ---


class EventCreate(BaseModel):
    title: str = Field(min_length=3, max_length=200)
    description: str = Field(min_length=10)
    category: str = Field(min_length=2, max_length=80)
    event_date: date
    start_time: str = Field(min_length=2, max_length=20)
    end_time: str = Field(min_length=2, max_length=20)
    mode: Literal["offline", "online", "hybrid"] = "offline"
    venue: str = Field(min_length=2, max_length=300)
    organizer_details: str | None = None
    contact_email: EmailStr | None = None
    contact_phone: str | None = Field(default=None, max_length=40)
    banner_url: str | None = None
    logo_url: str | None = None
    gallery_urls: list[str] = Field(default_factory=list)
    promo_video_url: str | None = None
    slug: str | None = Field(default=None, max_length=180)
    max_capacity: int | None = Field(default=None, ge=1)
    registration_start: datetime | None = None
    registration_end: datetime | None = None


class EventUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=3, max_length=200)
    description: str | None = Field(default=None, min_length=10)
    category: str | None = Field(default=None, min_length=2, max_length=80)
    event_date: date | None = None
    start_time: str | None = Field(default=None, min_length=2, max_length=20)
    end_time: str | None = Field(default=None, min_length=2, max_length=20)
    mode: Literal["offline", "online", "hybrid"] | None = None
    venue: str | None = Field(default=None, min_length=2, max_length=300)
    organizer_details: str | None = None
    contact_email: EmailStr | None = None
    contact_phone: str | None = Field(default=None, max_length=40)
    banner_url: str | None = None
    logo_url: str | None = None
    gallery_urls: list[str] | None = None
    promo_video_url: str | None = None
    slug: str | None = Field(default=None, max_length=180)


class LandingPageUpdate(BaseModel):
    landing_page_config: dict[str, Any]


class FormFieldSchema(BaseModel):
    id: str = Field(min_length=1, max_length=80)
    label: str = Field(min_length=1, max_length=150)
    type: Literal[
        "short_text",
        "long_text",
        "email",
        "phone",
        "number",
        "dropdown",
        "radio",
        "checkbox",
        "date",
        "file_upload",
    ]
    required: bool = False
    placeholder: str | None = ""
    options: list[str] = Field(default_factory=list)
    rules: dict[str, Any] = Field(default_factory=dict)

    @field_validator("options")
    @classmethod
    def clean_options(cls, value: list[str]) -> list[str]:
        return [item.strip() for item in value if item and item.strip()]


class FormSchemaUpdate(BaseModel):
    form_schema: list[FormFieldSchema]


class EventOut(BaseModel):
    id: int
    organization_id: int
    slug: str
    title: str
    description: str
    category: str
    event_date: date
    start_time: str
    end_time: str
    mode: str
    venue: str
    organizer_details: str | None
    contact_email: str | None
    contact_phone: str | None
    banner_url: str | None
    logo_url: str | None
    gallery_urls: list[str]
    promo_video_url: str | None
    status: str
    takedown_reason: str | None
    registration_start: datetime | None
    registration_end: datetime | None
    max_capacity: int | None
    landing_page_config: dict[str, Any]
    form_schema: list[dict[str, Any]]
    ticket_categories: list[TicketCategoryOut] = Field(default_factory=list)
    total_registrations: int = 0
    remaining_seats: int | None = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# --- Public Registration ---


class PublicRegistrationIn(BaseModel):
    ticket_category_id: int
    answers: dict[str, Any]


class RegistrationOut(BaseModel):
    id: int
    event_id: int
    ticket_category_id: int
    ticket_category_name: str = ""
    registration_code: str
    participant_name: str | None
    participant_email: str | None
    participant_phone: str | None
    answers: dict[str, Any]
    email_sent: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class PublicEventOut(BaseModel):
    id: int
    slug: str
    title: str
    description: str
    category: str
    event_date: date
    start_time: str
    end_time: str
    mode: str
    venue: str
    organizer_details: str | None
    contact_email: str | None
    contact_phone: str | None
    banner_url: str | None
    logo_url: str | None
    gallery_urls: list[str]
    promo_video_url: str | None
    status: str
    registration_start: datetime | None
    registration_end: datetime | None
    max_capacity: int | None
    landing_page_config: dict[str, Any]
    form_schema: list[dict[str, Any]]
    ticket_categories: list[TicketCategoryOut]
    organization: dict[str, Any]
    total_registrations: int
    remaining_seats: int | None
    registration_open: bool
    registration_closed_reason: str | None = None


# --- Admin ---


class AdminLogin(BaseModel):
    email: EmailStr
    password: str


class AdminTokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    admin: dict[str, Any]


class AdminTakedownIn(BaseModel):
    reason: str = Field(default="Policy violation or reported content", min_length=3, max_length=500)
