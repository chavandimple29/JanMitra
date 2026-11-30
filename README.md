# JanMitra (Team JanVox)

**Tagline:** *Your Voice, Your City, Your Solution.*  
**Category:** Public Infrastructure and Civic Services

---

## Judge Quick Start (Zero-Config Startup)

1. **Clone the public repository** and open the `JanMitra/` folder.
2. **Start the full stack** (no `.env` file and no Gemini API key required):
   ```bash
   docker compose up --build
   ```
3. **Access the live services:**
   - **Frontend (Citizen & Admin UI):** http://localhost:3000
   - **Backend Swagger API Docs:** http://localhost:8000/docs
   - **Health Check:** http://localhost:8000/api/health
4. **Demo-only Admin Credentials** (default prototype config in `docker-compose.yml` & `.env.example`):
   - **Email:** `admin@janmitra.local`
   - **Password:** `JanMitra@Admin2026`
   - *(Demo-only prototype credentials; change before any non-demo deployment.)*

> **AI & Voice Notes:**
> - **Gemini API key is optional.** Without `GEMINI_API_KEY`, JanMitra automatically uses its deterministic multilingual fallback classifier and template engine (`ai_mode: "fallback"`). When `GEMINI_API_KEY` is provided, Google Gemini (`gemini-3.7-flash` default, configurable via `GEMINI_MODEL`, with automatic single retry on `gemini-2.5-flash` if unavailable) runs as primary AI with automatic fallback on error.
> - **Voice (SpeechRecognition & Text-to-Speech)** works best in **Chrome** or **Edge** with internet and microphone access. Manual typing always remains available.

---

JanMitra is an AI-powered, multilingual, voice-first civic complaint platform that enables citizens to report local sanitation, garbage collection, drainage, and waterlogging problems simply by speaking in **Hindi (`hi-IN`)**, **Gujarati (`gu-IN`)**, or **English (`en-IN`)**.

---

## Problem Statement

Traditional municipal complaint portals rely on lengthy multi-field web forms, English-centric interfaces, and manual typing. Elderly citizens and residents with limited digital literacy often struggle to file timely civic reports.

## Proposed Solution

JanMitra introduces a **voice-first, accessible reporting flow**:
1. Citizens choose **English**, **हिन्दी (Hindi)**, or **ગુજરાતી (Gujarati)**.
2. Citizens tap the large microphone button and describe the civic issue naturally.
3. The browser's Speech Recognition API transcribes the speech into editable text (with an honest manual typing fallback when unsupported or mic access is denied).
4. The FastAPI backend processes the complaint using **Google Gemini** (structured JSON output) or a **deterministic multilingual rule engine** when no API key is configured.
5. A unique Complaint ID (e.g. `JM-2026-48219`) is stored in **PostgreSQL** alongside full status history so citizens and prototype admins can track resolution progress end to end.

---

## Main Features

- **Voice-First Multilingual Intake & TTS Read-Back:** Supports `hi-IN`, `gu-IN`, and `en-IN` with live listening animation, editable transcript, retry recording, manual entry fallback, and `window.speechSynthesis` read-back with Replay/Mute controls.
- **AI Application Generator (Single-Flow):** On the **Report Problem** page, speaking or typing a complaint automatically generates a formal, ready-to-submit municipal application letter in the same language and native script (Devanagari for Hindi, Gujarati script for Gujarati, English for English) via `POST /api/complaints/generate` (Gemini primary or deterministic category × language template fallback). Citizens can edit the letter, regenerate if area/name changes, copy it, or **Print / Save as PDF** using the browser's print stylesheet.
- **AI Complaint Processing & Deterministic Fallback:** Extracts structured `title`, `summary`, `category`, and `priority` (`Low`, `Medium`, `High`, `Critical`). Clearly indicates whether Gemini AI or the deterministic fallback was used.
- **Complaint Tracking & Citizen Portal:** Visual 6-stage status timeline (`Complaint Submitted` → `Under Review` → `Assigned to Department` → `Work in Progress` → `Resolved` / `Closed`, plus `Rejected`), voice-based Complaint ID lookup, and browser-saved tracking references without exposing personal citizen PII or `application_text` publicly.
- **Prototype Admin Dashboard:** Environment-configured admin authentication (PBKDF2-SHA256 + JWT), KPI overview cards, search & multi-filter table, original transcript, AI summary & formal `application_text` inspection, Hackathon Demo Mode, and status updates with administrative notes.
- **Containerized Stack:** One-command startup via `docker compose up --build` with persistent PostgreSQL storage.

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite, JavaScript, Tailwind CSS, React Router, Lucide React |
| **Voice** | Browser Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`) |
| **Backend** | Python 3.11, FastAPI, Pydantic v2, SQLAlchemy 2.0, Alembic, PyJWT, HTTPX |
| **AI** | Gemini REST API (`gemini-3.7-flash` default, `gemini-2.5-flash` retry) + Deterministic Multilingual Fallback |
| **Database** | PostgreSQL 16 (persistent Docker volume `janmitra_pgdata`) |
| **DevOps** | Docker, Docker Compose, Nginx reverse proxy |

---

## Architecture Overview

```
Browser (React + Vite + Web Speech API)
   │  (HTTP /api/* via Nginx reverse proxy or Vite dev proxy)
   ▼
FastAPI Backend (Port 8000)
   ├── /api/complaints/generate ──▶ Stateless AI Application Generator (Gemini or Template Fallback)
   ├── /api/complaints          ──▶ AI Classifier + PostgreSQL Storage
   ├── /api/admin/*             ──▶ JWT Auth + Admin Triage, Demo Mode & Status History
   └── /api/health              ──▶ Live PostgreSQL Connectivity Check
   │
   ▼
PostgreSQL 16 (Internal Docker network port 5432, NOT published on host by default; Volume: janmitra_pgdata)
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for detailed diagrams and database schema notes.

---

## Project Folder Structure

```
JanMitra/
├── backend/
│   ├── app/
│   │   ├── api/routes/         # health, complaints, admin REST endpoints
│   │   ├── core/               # config settings, rate_limit & PBKDF2/JWT security
│   │   ├── db/                 # SQLAlchemy session & safe init/demo seed
│   │   ├── models/             # User, Complaint, ComplaintStatusHistory
│   │   ├── schemas/            # Pydantic validation & enums
│   │   ├── services/           # AI classifier, application_generator, analytics, complaint logic
│   │   └── main.py             # FastAPI entry point
│   ├── migrations/             # Alembic migrations
│   ├── tests/                  # Pytest API, generator & classifier tests
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/         # Layout, StatusBadge, LanguageSelector, StatusTimeline, AnalyticsCharts
│   │   ├── hooks/              # useSpeechRecognition & useSpeechSynthesis hooks
│   │   ├── i18n/               # EN / HI / GU UI translations & locales
│   │   ├── pages/              # Home, Report, Track, Hotspots, CitizenDashboard, AdminDashboard
│   │   └── services/           # REST API client & token/ID helpers
│   ├── Dockerfile
│   ├── nginx.conf
│   └── package.json
├── docs/
│   ├── ARCHITECTURE.md
│   ├── API.md
│   └── SETUP.md
├── docker-compose.yml
├── .env.example
└── README.md
```

---

## Quick Start with Docker (Windows / macOS / Linux)

1. **Copy environment template (optional for defaults):**
   ```bash
   cp .env.example .env
   ```
   *(Optional)* Add your `GEMINI_API_KEY` inside `.env`. If omitted, JanMitra runs cleanly using its deterministic multilingual classifier.

2. **Build and start all containers:**
   ```bash
   docker compose up --build
   ```

3. **Open the application:**
   - **Frontend (Citizen & Admin UI):** http://localhost:3000
   - **Backend Swagger API Docs:** http://localhost:8000/docs (also proxied at http://localhost:3000/docs)
   - **Health Check:** http://localhost:8000/api/health

4. **Stop containers (preserves database volume):**
   ```bash
   docker compose down
   ```

---

## Environment Variables

All variables in `.env.example` have safe defaults in `docker-compose.yml` so the app starts without a `.env` file:

| Variable | Default in Docker Compose | Optional? | Description |
| --- | --- | --- | --- |
| `POSTGRES_USER` | `janmitra` | Yes | PostgreSQL username |
| `POSTGRES_PASSWORD` | `janmitra_dev_pass` | Yes | PostgreSQL password (dev/demo default) |
| `POSTGRES_DB` | `janmitra` | Yes | PostgreSQL database name |
| `POSTGRES_PORT` | `5432` (not published on host by default) | Yes | Internal Postgres port |
| `BACKEND_PORT` | `8000` | Yes | Host port mapped to FastAPI backend |
| `FRONTEND_PORT` | `3000` | Yes | Host port mapped to Nginx/React frontend |
| `CORS_ORIGINS` | `http://localhost:3000,http://localhost:5173,http://127.0.0.1:3000` | Yes | Allowed CORS origins |
| `SEED_DEMO_DATA` | `true` | Yes | Seeds 5 labeled demo complaints on first empty-DB startup |
| `GEMINI_API_KEY` | *(empty)* | Yes | Optional Google Gemini API key; deterministic fallback runs if blank |
| `GEMINI_MODEL` | `gemini-3.7-flash` | Yes | Gemini model ID (auto-retries `gemini-2.5-flash` if unavailable) |
| `ADMIN_NAME` | `Municipal Prototype Admin` | Yes | Seeded demo admin display name |
| `ADMIN_EMAIL` | `admin@janmitra.local` | Yes | Seeded demo admin login email |
| `ADMIN_PASSWORD` | `JanMitra@Admin2026` | Yes | Seeded demo admin password |
| `JWT_SECRET` | `change-this-dev-jwt-secret-in-production` | Yes | JWT signing secret for admin auth |

See [docs/FEATURES.md](docs/FEATURES.md) for the verified feature list and roadmap.

> **Security & Volume Note:** Never commit `.env` or real API keys/passwords to version control. If you change `POSTGRES_USER` or `POSTGRES_PASSWORD` after the first run, run `docker compose down -v` to recreate the database volume.

---

## Demo Workflow

1. Open http://localhost:3000.
2. Switch language between **English**, **हिन्दी**, and **ગુજરાતી**.
3. Click **Tap Microphone to Speak** (or **Report Issue**).
4. Speak your problem (or type it manually and click **Generate Application**). JanMitra generates a formal application letter in your selected language, which you can review and edit in the paper-style card.
5. Enter your **Area / Ward / Landmark** (required) and optional **Name** (click **Regenerate Application** if you want to update the letter), then click **Submit Complaint**.
6. On the success card, copy the `JM-2026-XXXXX` Complaint ID, listen to the TTS confirmation, or **Copy application** / **Print / Save as PDF**.
7. Open **Track Complaint** (typed or voice ID query) to view the visual status timeline (without exposing `application_text` or `applicant_name` publicly).
8. Visit **Admin Console** (`/admin`), sign in using the configured `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `.env` (or `.env.example` defaults during local demo), inspect the transcript, AI summary, and **Formal Citizen Application**, and update the status with a note.

---

## Known Limitations (Prototype Scope)

- **Browser Speech Recognition:** Relies on the client browser's Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`), which works best in Chromium-based browsers (Chrome, Edge) with an active microphone and internet connection. Firefox and restricted environments automatically fall back to manual text entry.
- **Prototype Admin Workflow:** Authentication and complaint triage are designed for hackathon demonstration and are not integrated with live municipal ERP or government identity systems.
- **No Media Uploads Yet:** This version focuses on voice/text intake and structured AI triage; photo attachments are outside current scope.
