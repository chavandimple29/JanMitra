# JanMitra REST API Reference

Interactive Swagger documentation is available at `http://localhost:8000/docs` when the backend is running.

---

## Health

### `GET /api/health`
Checks FastAPI responsiveness, live PostgreSQL connectivity (`SELECT 1`), and whether AI mode is `gemini` or `fallback`.

**Response (`200 OK`):**
```json
{
  "status": "healthy",
  "service": "JanMitra Civic Complaint API",
  "version": "1.0.0",
  "database": "connected",
  "ai_mode": "fallback",
  "timestamp": "2026-11-28T16:15:00+00:00"
}
```

---

## Citizen Endpoints (Public)

### `POST /api/complaints/generate`
Stateless AI Application Generator (does **not** write to the database; rate-limited to 20 requests/minute per client IP with HTTP `429` on excess). Generates a formal municipal complaint letter in `en-IN`, `hi-IN`, or `gu-IN` using Gemini (with `gemini-2.5-flash` single retry on invalid model) or a deterministic category × language template engine.

**Request Body:**
```json
{
  "transcript": "गांधी नगर वार्ड 12 में तीन दिन से कचरा नहीं उठाया गया है।",
  "language": "hi-IN",
  "area": "Gandhi Nagar Ward 12",
  "applicant_name": ""
}
```

**Response (`200 OK`):**
Returns `title`, `summary`, `category`, `priority`, `ai_mode` (`"gemini"` or `"fallback"`), `missing_fields`, `application` (`{ to, subject, salutation, body, closing }`), and `application_text` (full plain-text letter).

### `POST /api/complaints`
Submit a new civic complaint in English (`en`), Hindi (`hi`), or Gujarati (`gu`). Optionally accepts `application_text` (stored in PostgreSQL for Admin Console review only; never returned on public endpoints) and `applicant_name`.

**Request Body:**
```json
{
  "description": "गांधी नगर वार्ड 12 में तीन दिन से कचरा नहीं उठाया गया है।",
  "language": "hi",
  "location": "Gandhi Nagar Ward 12",
  "application_text": "दिनांक: [दिनांक]\n\nसेवा में,\nनगर आयुक्त...",
  "applicant_name": ""
}
```

**Response (`201 Created`):**
Returns the generated `complaint_number`, AI/fallback `title`, `summary`, `category`, `priority`, `status` (`Complaint Submitted`), `classification_source` (`gemini` or `fallback`), and initial `status_history` (without `application_text` or `applicant_name`).

### `GET /api/complaints`
Lists recent anonymized public complaints (`limit`, `offset`, optional `status` filter) along with aggregate totals (`total`, `pending`, `resolved`).

### `GET /api/complaints/{complaint_number}`
Looks up a single complaint and its complete `status_history` timeline by `complaint_number` (case-insensitive, e.g. `JM-2026-0001`).

---

## Prototype Admin Endpoints (JWT Protected)

All `/api/admin/*` routes except `/api/admin/login` require `Authorization: Bearer <token>`. Unauthorized requests return `401 Unauthorized`.

### `POST /api/admin/login`
Authenticates an admin user configured in the database via environment variables.
- **Body:** `{ "email": "...", "password": "..." }`
- **Response:** `{ "access_token": "...", "token_type": "bearer", "admin": { ... } }`

### `GET /api/admin/me`
Verifies the Bearer token and returns the signed-in admin profile.

### `GET /api/admin/stats`
Returns overview counts (`total`, `submitted`, `pending`, `in_progress`, `resolved`, `rejected`, `critical_priority`) and breakdowns by category, language, and priority.

### `GET /api/admin/complaints`
Search and filter all complaints.
- **Query params:** `q`, `category`, `priority`, `status`, `language`, `limit`, `offset`

### `GET /api/admin/complaints/{id}`
Returns full details and status history for complaint ID `id`.

### `PATCH /api/admin/complaints/{id}/status`
Updates complaint status (`Submitted`, `Pending`, `In Progress`, `Resolved`, `Rejected`) and appends an entry to `complaint_status_history`.
- **Body:** `{ "status": "In Progress", "note": "Assigned to Ward 12 sanitation truck." }`
