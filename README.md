# EventCraft — Event Management & Registration Platform

A full-stack, multi-tenant web application where organizations sign up, create events, build custom no-code landing pages and dynamic registration forms, manage free ticket categories and capacities, publish shareable public event URLs, and manage/export participant registrations from a dashboard.

---

## Tech Stack & Rationale

| Layer | Technology | Why Chosen |
|---|---|---|
| **Frontend** | React 18 (Vite), React Router, Tailwind CSS, Lucide Icons, Recharts, `qrcode.react` | Fast, clean SPA with zero SSR complexity; straightforward components and responsive utility styling. |
| **Backend** | Python, FastAPI, Pydantic v2, SQLAlchemy 2.0, `bcrypt`, `PyJWT` | Clean type-safe REST APIs, automatic OpenAPI docs (`/docs`), strict server-side dependency injection for multi-tenant isolation. |
| **Database** | **PostgreSQL** (`psycopg` v3 + `JSONB`) | Combines **relational integrity** (foreign keys, unique slugs/registration codes, ACID transactions with `SELECT ... FOR UPDATE` row locking to prevent ticket overbooking) with **flexible `JSONB` columns** for dynamic landing page sections, dynamic form schemas, and participant responses. |
| **Testing** | `pytest` + FastAPI `TestClient` (`httpx`) | Fast automated verification of tenant isolation, ticket capacity limits, date cutoffs, dynamic form validation, CSV export, and admin moderation. |
| **Email & Storage** | Python `smtplib` (SMTP sandbox or Gmail) + Local `uploads/` static storage | Zero external vendor lock-in; works out of the box locally with graceful console fallback when `SMTP_HOST` is blank. |

---

## Database Schema & ER Diagram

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

## Local Setup Steps

### Prerequisites
- **Python 3.11+** (tested on Python 3.14)
- **Node.js 18+** & **npm**
- **PostgreSQL 14+** running locally (or a free **Neon** / **Supabase** connection string)

### 1. Create Database & Configure Environment
Create a PostgreSQL database (for example `event_platform`):
```sql
CREATE DATABASE event_platform;
```

Copy the example environment files:
```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```
Update `DATABASE_URL` in `backend/.env` with your PostgreSQL credentials (e.g. `postgresql+psycopg://postgres:yourpassword@localhost:5432/event_platform`).

### 2. Backend Setup & Seed Data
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
API docs are available at `http://localhost:8000/docs`.

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`.

### 4. Run Automated Tests (`pytest`)
```bash
cd backend
.venv\Scripts\python.exe -m pytest -v
```
*(Optional: set `TEST_DATABASE_URL` to run the test suite directly against a dedicated PostgreSQL test database; otherwise it uses an isolated temporary database.)*

---

## Test Credentials (from `seed.py`)

- **Organization Account:**
  - Email: `team@apextech.org`
  - Password: `DemoPass@123`
- **Platform Admin Account (Bonus):**
  - Login URL: `/admin/login`
  - Email: `admin@eventcraft.com`
  - Password: `AdminPass@123`
- **Sample Published Public Event:**
  - `/event/techfest-2027`

---

## Features Completed

### Core Modules (1–9)
- **1. Organization Registration & Auth:** Sign up (name, email, phone, password, logo, description), login, logout, bcrypt password hashing, JWT authentication, and server-side multi-tenant access control (`403 Forbidden` on cross-org access).
- **2. Organization Dashboard:** Total events created, active published events, total registrations, upcoming vs. past events, recent registrations table, and quick create button.
- **3. Event Creation:** Full event metadata (name, description, category, date, start/end time, online/offline/hybrid, venue, organizer details, contact info) and media (banner & logo).
- **4. Landing Page Builder:** No-code editor with editable hero headings/highlights, all 7 section types (*About, Schedule, Speakers/Guests, Sponsors, Venue Details, FAQs, Contact*), add/remove/hide sections, up/down reordering, color/font/background customization, and full **Preview Mode** before publishing.
- **5. Dynamic Registration Form Builder:** Add/remove/reorder fields, quick presets, mandatory/optional toggle, all required field types (`short_text`, `long_text`, `email`, `phone`, `number`, `dropdown`, `radio`, `checkbox`, `date`), custom options, and client + server validation.
- **6. Ticket Categories & Capacity:** Multiple free ticket categories per event, per-category seat limits, overall event `max_capacity`, registration start/end dates, remaining seats shown publicly, and automatic lockouts with PostgreSQL row-level locking (`SELECT ... FOR UPDATE`).
- **7. Publishing & Public Link:** Unique readable slugs (e.g., `/event/techfest-2027`), unauthenticated public access, publish/unpublish/close controls.
- **8. Participant Registration:** Stores all dynamic responses in `JSONB`, generates unique registration ID (`EVT-YYYY-XXXXXX`), shows confirmation page, and sends confirmation email via SMTP (or logs cleanly in dev sandbox mode).
- **9. Event Management Dashboard:** Per-event stats, category breakdown, participant list & full answer inspection modal, search by name/email/phone/ID, filter by ticket category & date range, CSV export, and full event lifecycle actions (edit, close, publish/unpublish, cancel, delete).

### Bonus Features Completed
- **Admin Panel (Module 10):** Separate `/admin` console to view platform stats, all organizations, all events, activate/deactivate organizations, and take down/restore events.
- **Multiple Landing Page Templates:** 3 selectable layouts (`Classic`, `Modern Split`, `Minimal`).
- **Drag-and-Drop Section Reordering** alongside up/down buttons.
- **Event Media Extras:** Multiple gallery images and promotional video link.
- **Form Builder Extras:** `file_upload` field type and custom validation rules (`minLength`, `maxLength`, `minValue`, `maxValue`).
- **Downloadable QR Code Ticket** (`qrcode.react`) + printable pass on the confirmation page.
- **Registrations-Over-Time Chart** (`recharts`) in the Event Management Dashboard.
- **Automated `pytest` Suite** covering auth isolation, capacity limits, deadlines, form validation, CSV export, and admin moderation.

### Features Skipped & Known Issues
- **Cloud File Storage (S3/Cloudinary):** Implemented local persistent file storage under `backend/uploads/` for zero-config local setup; ephemeral cloud hosts (like Render free tier) would reset local uploads on redeploy unless connected to S3/Cloudinary.
- **Alembic Migration Scripts:** Tables are automatically initialized via SQLAlchemy `Base.metadata.create_all` on startup for simple local setup (`alembic` is included in `requirements.txt` if schema migrations are needed later).

---

## Assumptions Made
1. Every registration belongs to a single chosen ticket category and all tickets are free.
2. When `SMTP_HOST` is left blank in `.env`, registrations still succeed and confirmation emails are logged to the backend console instead of failing registration.
3. If an event does not explicitly set `max_capacity`, the overall limit defaults to the sum of its ticket category quantities (or `100` on initial creation until edited).
4. Participant name/email/phone for dashboard search and email confirmation are automatically extracted from matching fields in the dynamic `form_schema`.
