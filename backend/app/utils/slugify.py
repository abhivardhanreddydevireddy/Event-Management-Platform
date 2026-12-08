import re
from sqlalchemy.orm import Session

from app.models import Event


def slugify_text(text: str) -> str:
    slug = text.lower().strip()
    slug = re.sub(r"[^a-z0-9\s-]", "", slug)
    slug = re.sub(r"[\s_-]+", "-", slug).strip("-")
    return slug or "event"


def generate_unique_slug(
    db: Session, base_text: str, exclude_event_id: int | None = None
) -> str:
    base_slug = slugify_text(base_text)[:140]
    candidate = base_slug
    counter = 2

    while True:
        query = db.query(Event.id).filter(Event.slug == candidate)
        if exclude_event_id is not None:
            query = query.filter(Event.id != exclude_event_id)
        if query.first() is None:
            return candidate
        candidate = f"{base_slug}-{counter}"
        counter += 1
