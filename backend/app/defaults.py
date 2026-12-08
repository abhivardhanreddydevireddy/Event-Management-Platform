from typing import Any


def build_default_landing_page(
    title: str,
    description: str,
    venue: str,
    mode: str,
    event_date: str,
    start_time: str,
    end_time: str,
    contact_email: str | None = None,
    contact_phone: str | None = None,
    organizer_details: str | None = None,
) -> dict[str, Any]:
    return {
        "template": "classic",
        "theme": {
            "primaryColor": "#2563eb",
            "backgroundColor": "#ffffff",
            "textColor": "#0f172a",
            "fontFamily": "sans",
        },
        "heroHeading": title,
        "heroSubheading": description[:180] if description else "Join us for an unforgettable experience.",
        "highlights": [
            f"Mode: {mode.capitalize()}",
            f"Date: {event_date} ({start_time} - {end_time})",
            "Free registration",
        ],
        "sections": [
            {
                "id": "sec-about",
                "type": "about",
                "title": "About the Event",
                "enabled": True,
                "content": {
                    "body": description,
                    "imageUrl": "",
                    "organizerNote": organizer_details or "",
                },
            },
            {
                "id": "sec-schedule",
                "type": "schedule",
                "title": "Event Schedule",
                "enabled": True,
                "content": {
                    "items": [
                        {
                            "time": f"{start_time} - {end_time}",
                            "title": "Main Program",
                            "speaker": "",
                            "description": "Doors open 15 minutes prior to start.",
                        }
                    ]
                },
            },
            {
                "id": "sec-speakers",
                "type": "speakers",
                "title": "Speakers & Guests",
                "enabled": True,
                "content": {
                    "items": []
                },
            },
            {
                "id": "sec-sponsors",
                "type": "sponsors",
                "title": "Sponsors",
                "enabled": False,
                "content": {
                    "items": []
                },
            },
            {
                "id": "sec-venue",
                "type": "venue",
                "title": "Venue Details",
                "enabled": True,
                "content": {
                    "venueName": venue,
                    "address": venue,
                    "instructions": "Online joining link or check-in instructions will also be emailed after registration."
                    if mode == "online"
                    else "Please carry your registration ID for smooth entry.",
                    "mapUrl": "",
                },
            },
            {
                "id": "sec-faqs",
                "type": "faqs",
                "title": "Frequently Asked Questions",
                "enabled": True,
                "content": {
                    "items": [
                        {
                            "question": "Is registration free?",
                            "answer": "Yes, all ticket categories for this event are completely free.",
                        }
                    ]
                },
            },
            {
                "id": "sec-contact",
                "type": "contact",
                "title": "Contact Information",
                "enabled": True,
                "content": {
                    "email": contact_email or "",
                    "phone": contact_phone or "",
                    "note": "Reach out to the organizer team for any questions.",
                },
            },
        ],
    }


DEFAULT_FORM_SCHEMA: list[dict[str, Any]] = [
    {
        "id": "full_name",
        "label": "Full Name",
        "type": "short_text",
        "required": True,
        "placeholder": "Enter your full name",
        "options": [],
        "rules": {"minLength": 2, "maxLength": 120},
    },
    {
        "id": "email",
        "label": "Email Address",
        "type": "email",
        "required": True,
        "placeholder": "you@example.com",
        "options": [],
        "rules": {},
    },
    {
        "id": "phone",
        "label": "Phone Number",
        "type": "phone",
        "required": True,
        "placeholder": "+91 98765 43210",
        "options": [],
        "rules": {},
    },
]
