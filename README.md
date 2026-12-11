# EventCraft

EventCraft is a multi-tenant event management and free registration platform. Organizations can sign up, create events, put together a custom landing page without writing HTML, configure dynamic registration forms and ticket tiers, publish a public link, and track or export attendees from their dashboard.

---

## Tech Stack

- **Frontend:** React 18, Vite, React Router, Tailwind CSS, `lucide-react`, `recharts`, `qrcode.react`.
  Chose a standard React SPA with Vite over SSR because the dashboard and builders are heavily interactive client-side tools, and keeping the build static lets FastAPI serve it directly in production.
- **Backend:** Python, FastAPI, Pydantic v2, SQLAlchemy 2.0, `bcrypt`, `PyJWT`, `httpx`.
  FastAPI keeps request/response validation concise, gives Swagger docs at `/docs` out of the box, and makes server-side multi-tenant checks straightforward via route dependencies.
- **Database:** PostgreSQL (`psycopg` v3).
  Event ownership, unique slugs, and seat counts fit naturally in relational tables where `SELECT ... FOR UPDATE` prevents two visitors from grabbing the last ticket simultaneously. At the same time, `JSONB` columns hold each event's custom landing page layout, dynamic form schema, and submitted participant answers without requiring schema changes per event.
- **Email & File Storage:** Resend HTTPS API (with SMTP fallback and console logging in local dev) and local static file storage under `backend/uploads/`.
  Added Resend over HTTPS because free-tier cloud hosts (like Render) block outbound SMTP ports (`25`, `465`, `587`). Local file storage keeps setup zero-config while still validating file types and sizes.
- **Tests:** `pytest` with FastAPI `TestClient`.

---

## Database Schema

```mermaid
erDiagram
    organizations ||--o{ events : hosts
    events ||--o{ ticket_categories : defines
    events ||--o{ registrations : collects
    ticket_categories ||--o{ registrations : categorizes

    organizations {
        int id PK
        string name
        string email UK
        string phone
        string password_hash
        string logo_url
        text description
        boolean is_active
        datetime created_at
    }

    events {
        int id PK
        int organization_id FK
        string slug UK
        string title
        text description
        string category
        date event_date
        string start_time
        string end_time
        string mode
        string venue
        string status
        string takedown_reason
        datetime registration_start
        datetime registration_end
        int max_capacity
        jsonb landing_page_config
        jsonb form_schema
    }

    ticket_categories {
        int id PK
        int event_id FK
        string name
        string description
        int quantity
        int registered_count
        int sort_order
    }

    registrations {
        int id PK
        int event_id FK
        int ticket_category_id FK
        string registration_code UK
        string participant_name
        string participant_email
        string participant_phone
        jsonb answers
        boolean email_sent
        datetime created_at
    }

    admin_users {
        int id PK
        string email UK
        string name
        string password_hash
    }
```

---

## Running Locally

### Prerequisites
- Python 3.11+
- Node.js 18+ and npm
- PostgreSQL 14+ (or a hosted PostgreSQL URL from Neon / Supabase / Render)

### 1. Database & Environment Files

Create a PostgreSQL database (for example `event_platform`):

```sql
CREATE DATABASE event_platform;
```

Copy the example env files:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Edit `backend/.env` and update `DATABASE_URL` with your PostgreSQL credentials.

### 2. Backend Setup

```bash
cd backend
python -m venv .venv

# Windows PowerShell:
.venv\Scripts\Activate.ps1
# macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt
python seed.py
uvicorn app.main:app --reload --port 8000
```

API docs will be at `http://localhost:8000/docs`.

### 3. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

### 4. Running Tests

```bash
cd backend
pytest -v
```

By default, tests run against an isolated temporary SQLite database (via `JSONType` compatibility). Set `TEST_DATABASE_URL` if you want to run the suite against PostgreSQL instead.

---

## Deploying to Render

The root `Dockerfile` and `render.yaml` build the React app and serve it directly from FastAPI on a single origin, alongside a managed PostgreSQL instance:

1. Push the repository to GitHub.
2. In Render, create a new **Blueprint** pointing to the repo (`render.yaml`).
3. Add `RESEND_API_KEY` in the web service's environment settings if you want live confirmation emails on Render's free tier.

---

## Test Credentials (`seed.py`)

- **Organization account:** `team@apextech.org` / `DemoPass@123`
- **Platform admin (`/admin/login`):** `admin@eventcraft.com` / `AdminPass@123`
- **Sample public event:** `/event/techfest-2027`

---

## What Was Built

### Core Flow
- **Organization auth & tenant isolation:** Sign up (name, email, phone, password, logo, description), login, logout, `bcrypt` hashing, JWT auth, and server-side ownership checks (`403` on cross-organization access).
- **Organization dashboard:** Total events, active published events, total registrations, upcoming/past split, recent registrations table, and a quick create button.
- **Event creation:** Full metadata (name, description, category, date, start/end time, online/offline/hybrid mode, venue, organizer info, contact details) plus banner and logo uploads.
- **Landing page builder:** Editable hero heading/subheading/highlights, all 7 section types (About, Schedule, Speakers/Guests, Sponsors, Venue Details, FAQs, Contact Info), add/remove/hide/reorder controls, color/font/background customization, and a live preview mode before publishing.
- **Dynamic registration form builder:** Quick-add presets, custom fields, mandatory toggle, all 9 base field types (`short_text`, `long_text`, `email`, `phone`, `number`, `dropdown`, `radio`, `checkbox`, `date`), custom options, and matching client + server validation.
- **Ticketing & capacity:** Multiple free ticket categories per event, per-tier seat limits, overall `max_capacity`, registration start/end window, public remaining counts, and `SELECT ... FOR UPDATE` row locking to avoid overbooking.
- **Publishing & public link:** Unique readable slugs (`/event/techfest-2027`), unauthenticated registration view with no organizer navbar, and publish/unpublish/close actions.
- **Participant registration:** Saves dynamic responses in `JSONB`, issues a unique `EVT-YYYY-XXXXXX` code, shows a confirmation pass, and sends a confirmation email.
- **Event management dashboard:** Per-event and per-category stats, participant detail modal, search (name, email, phone, ID), ticket/date filters, CSV export, and edit/close/publish/unpublish/cancel/delete actions.

### Extras Added
- **Platform admin console (`/admin`):** View platform-wide stats, activate/deactivate organizations, and take down or restore events.
- **Multiple landing templates & drag-and-drop:** `Classic`, `Modern Split`, and `Minimal` layouts plus drag-and-drop section reordering.
- **Media & form extras:** Event gallery images, promo video link, `file_upload` form field, and min/max length or numeric range rules.
- **QR passes & analytics:** Downloadable QR ticket (`qrcode.react`), printable confirmation pass, and a registrations-over-time chart (`recharts`).
- **Automated integration tests:** Covers tenant isolation, capacity/deadline limits, dynamic form validation, CSV export, Resend email delivery, and admin moderation.

### Skipped & Known Limitations
- **Cloud object storage (S3 / Cloudinary):** Files upload to `backend/uploads/` locally. On ephemeral cloud hosts like Render free tier, uploaded images are cleared when the container redeploys.
- **Alembic migrations:** Tables are created on startup via `Base.metadata.create_all` for simplicity (`alembic` is installed in `requirements.txt` for future migrations).

---

## Assumptions

1. All tickets are free and each registration selects one ticket category.
2. When neither `RESEND_API_KEY` nor `SMTP_HOST` is configured, registrations still succeed and confirmation emails are logged to the backend console.
3. If `max_capacity` is left blank on ticket updates, overall capacity falls back to the sum of the event's ticket category quantities (initial event creation defaults to `100` until edited).
4. Participant `name`, `email`, and `phone` shown in dashboard search and used for email delivery are pulled from matching fields in the dynamic `form_schema`.
