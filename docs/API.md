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

### `POST /api/complaints`
Submit a new civic complaint in English (`en`), Hindi (`hi`), or Gujarati (`gu`).

**Request Body:**
```json
{
  "description": "गांधी नगर वार्ड 12 में तीन दिन से कचरा नहीं उठाया गया है।",
  "language": "hi",
  "location": "Gandhi Nagar Ward 12"
}
```

**Response (`201 Created`):**
Returns the generated `complaint_number`, AI/fallback `title`, `summary`, `category`, `priority`, `status` (`Submitted`), `classification_source` (`gemini` or `fallback`), and initial `status_history`.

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
