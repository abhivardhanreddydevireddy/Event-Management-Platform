"""
Seed script to populate a demo organization, a realistic published event (TechFest 2027),
sample registrations across multiple days, and the platform admin account.

Usage:
    python seed.py
"""
from datetime import date, datetime, timedelta, timezone

from app.config import settings
from app.database import Base, SessionLocal, engine
from app.models import AdminUser, Event, Organization, Registration, TicketCategory
from app.security import hash_password


def run_seed():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        # 1. Admin account
        admin_email = settings.ADMIN_EMAIL.lower().strip()
        admin = db.query(AdminUser).filter(AdminUser.email == admin_email).first()
        if not admin:
            admin = AdminUser(
                email=admin_email,
                name="Platform Admin",
                password_hash=hash_password(settings.ADMIN_PASSWORD),
            )
            db.add(admin)

        # 2. Demo Organization
        org_email = "team@apextech.org"
        org = db.query(Organization).filter(Organization.email == org_email).first()
        if not org:
            org = Organization(
                name="Apex Tech Community",
                email=org_email,
                phone="+91 98765 43210",
                password_hash=hash_password("DemoPass@123"),
                description="A student and developer community hosting annual tech fests, workshops, and hackathons.",
                is_active=True,
            )
            db.add(org)
            db.flush()

        # 3. Sample Published Event
        existing_event = db.query(Event).filter(Event.slug == "techfest-2027").first()
        if not existing_event:
            event_day = date.today() + timedelta(days=25)
            now = datetime.now(timezone.utc)
            event = Event(
                organization_id=org.id,
                slug="techfest-2027",
                title="TechFest 2027",
                description="An annual full-day engineering summit featuring hands-on workshops, lightning talks, and live product demos.",
                category="Conference",
                event_date=event_day,
                start_time="09:30",
                end_time="17:30",
                mode="offline",
                venue="Main Auditorium, Innovation Block, Bengaluru",
                organizer_details="Organized by Apex Tech Community & Student Chapter.",
                contact_email="events@apextech.org",
                contact_phone="+91 98765 43210",
                status="published",
                registration_start=now - timedelta(days=5),
                registration_end=now + timedelta(days=20),
                max_capacity=250,
                landing_page_config={
                    "template": "classic",
                    "theme": {
                        "primaryColor": "#2563eb",
                        "backgroundColor": "#ffffff",
                        "textColor": "#0f172a",
                        "fontFamily": "sans",
                    },
                    "heroHeading": "TechFest 2027",
                    "heroSubheading": "One day of practical engineering talks, workshops, and community demos.",
                    "highlights": [
                        "8+ Industry Speakers",
                        "Hands-on FastAPI & React Workshop",
                        "Free Entry + Lunch Included",
                    ],
                    "sections": [
                        {
                            "id": "sec-about",
                            "type": "about",
                            "title": "About the Event",
                            "enabled": True,
                            "content": {
                                "body": "TechFest 2027 brings together students, builders, and engineers for practical sessions on backend architecture, product engineering, and developer tooling.",
                                "imageUrl": "",
                                "organizerNote": "Hosted by Apex Tech Community",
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
                                        "time": "09:30 - 10:15",
                                        "title": "Registration & Morning Coffee",
                                        "speaker": "Organizing Team",
                                        "description": "Badge pickup at the main foyer.",
                                    },
                                    {
                                        "time": "10:15 - 11:30",
                                        "title": "Opening Keynote: Designing Reliable APIs",
                                        "speaker": "Ananya Rao",
                                        "description": "Lessons from scaling PostgreSQL and Python backends.",
                                    },
                                    {
                                        "time": "14:00 - 16:00",
                                        "title": "Live Workshop: Building Full-Stack Products",
                                        "speaker": "Karthik Nair",
                                        "description": "Bring your laptop for the guided build session.",
                                    },
                                ]
                            },
                        },
                        {
                            "id": "sec-speakers",
                            "type": "speakers",
                            "title": "Speakers & Guests",
                            "enabled": True,
                            "content": {
                                "items": [
                                    {
                                        "name": "Ananya Rao",
                                        "role": "Staff Backend Engineer, CloudScale",
                                        "bio": "Works on distributed PostgreSQL systems and developer platforms.",
                                        "photoUrl": "",
                                    },
                                    {
                                        "name": "Karthik Nair",
                                        "role": "Frontend Lead, CraftLabs",
                                        "bio": "Focuses on accessible React architectures and design systems.",
                                        "photoUrl": "",
                                    },
                                ]
                            },
                        },
                        {
                            "id": "sec-sponsors",
                            "type": "sponsors",
                            "title": "Sponsors",
                            "enabled": True,
                            "content": {
                                "items": [
                                    {
                                        "name": "CloudScale",
                                        "tier": "Gold Sponsor",
                                        "website": "https://example.com",
                                        "logoUrl": "",
                                    }
                                ]
                            },
                        },
                        {
                            "id": "sec-venue",
                            "type": "venue",
                            "title": "Venue Details",
                            "enabled": True,
                            "content": {
                                "venueName": "Main Auditorium, Innovation Block",
                                "address": "MG Road, Bengaluru 560001",
                                "instructions": "Entry starts at 9:00 AM. Carry your QR ticket or registration ID.",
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
                                        "question": "Is there any registration fee?",
                                        "answer": "No, all passes are 100% free.",
                                    },
                                    {
                                        "question": "Should I bring my laptop?",
                                        "answer": "Yes, if you plan to join the afternoon hands-on workshop.",
                                    },
                                ]
                            },
                        },
                        {
                            "id": "sec-contact",
                            "type": "contact",
                            "title": "Contact Information",
                            "enabled": True,
                            "content": {
                                "email": "events@apextech.org",
                                "phone": "+91 98765 43210",
                                "note": "Write to us anytime for group passes or accessibility requests.",
                            },
                        },
                    ],
                },
                form_schema=[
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
                    {
                        "id": "college_or_company",
                        "label": "College / Company",
                        "type": "short_text",
                        "required": True,
                        "placeholder": "Your college or workplace",
                        "options": [],
                        "rules": {},
                    },
                    {
                        "id": "track",
                        "label": "Preferred Track",
                        "type": "dropdown",
                        "required": True,
                        "placeholder": "Select a track",
                        "options": ["Backend & Databases", "Frontend & UI", "AI & Systems"],
                        "rules": {},
                    },
                ],
            )
            db.add(event)
            db.flush()

            student_pass = TicketCategory(
                event_id=event.id,
                name="Student Pass",
                description="Free pass for college students",
                quantity=150,
                registered_count=2,
                sort_order=0,
            )
            general_pass = TicketCategory(
                event_id=event.id,
                name="General Admission",
                description="Standard free pass for professionals & community members",
                quantity=80,
                registered_count=1,
                sort_order=1,
            )
            vip_pass = TicketCategory(
                event_id=event.id,
                name="VIP / Speaker Guest",
                description="Reserved front-row seating",
                quantity=20,
                registered_count=0,
                sort_order=2,
            )
            db.add_all([student_pass, general_pass, vip_pass])
            db.flush()

            sample_regs = [
                Registration(
                    event_id=event.id,
                    ticket_category_id=student_pass.id,
                    registration_code="EVT-2027-101A",
                    participant_name="Rohan Mehta",
                    participant_email="rohan.mehta@example.com",
                    participant_phone="+91 98111 22334",
                    answers={
                        "full_name": "Rohan Mehta",
                        "email": "rohan.mehta@example.com",
                        "phone": "+91 98111 22334",
                        "college_or_company": "RV College of Engineering",
                        "track": "Backend & Databases",
                    },
                    created_at=now - timedelta(days=2),
                ),
                Registration(
                    event_id=event.id,
                    ticket_category_id=student_pass.id,
                    registration_code="EVT-2027-102B",
                    participant_name="Priya Sharma",
                    participant_email="priya.sharma@example.com",
                    participant_phone="+91 98222 33445",
                    answers={
                        "full_name": "Priya Sharma",
                        "email": "priya.sharma@example.com",
                        "phone": "+91 98222 33445",
                        "college_or_company": "BMS Institute of Technology",
                        "track": "Frontend & UI",
                    },
                    created_at=now - timedelta(days=1),
                ),
                Registration(
                    event_id=event.id,
                    ticket_category_id=general_pass.id,
                    registration_code="EVT-2027-103C",
                    participant_name="Vikram Desai",
                    participant_email="vikram.desai@example.com",
                    participant_phone="+91 98333 44556",
                    answers={
                        "full_name": "Vikram Desai",
                        "email": "vikram.desai@example.com",
                        "phone": "+91 98333 44556",
                        "college_or_company": "FinStack Pvt Ltd",
                        "track": "AI & Systems",
                    },
                    created_at=now,
                ),
            ]
            db.add_all(sample_regs)

        db.commit()
        print("Seed completed successfully.")
        print(f"Organization login: {org_email} / DemoPass@123")
        print(f"Admin login:        {admin_email} / {settings.ADMIN_PASSWORD}")
        print("Sample public event slug: /event/techfest-2027")
    finally:
        db.close()


if __name__ == "__main__":
    run_seed()
