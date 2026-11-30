# JanMitra Architecture

## 1. High-Level System Architecture

JanMitra follows a three-tier containerized architecture:

```
┌──────────────────────────────────────────────────────────┐
│                  Citizen & Admin Browser                 │
│  React 18 + Vite + Tailwind CSS + Web Speech API         │
└────────────────────────────┬─────────────────────────────┘
                             │ HTTP / JSON (/api/*)
                             ▼
┌──────────────────────────────────────────────────────────┐
│                Nginx Static + Reverse Proxy              │
│  Serves SPA bundle on :3000 -> Proxies /api to :8000     │
└────────────────────────────┬─────────────────────────────┘
                             │
                             ▼
┌──────────────────────────────────────────────────────────┐
│                 FastAPI Application (:8000)              │
│  ├── Citizen Endpoints (/api/complaints*)                │
│  ├── Admin Endpoints   (/api/admin/*, JWT Protected)     │
│  ├── Health Endpoint   (/api/health)                     │
│  └── AI Classifier Service                               │
│       ├── Gemini REST API (when GEMINI_API_KEY is set)   │
│       └── Deterministic Multilingual Rule Fallback       │
└────────────────────────────┬─────────────────────────────┘
                             │ SQLAlchemy ORM (psycopg2)
                             ▼
┌──────────────────────────────────────────────────────────┐
│                 PostgreSQL 16 (:5432)                    │
│  Tables: users, complaints, complaint_status_history     │
│  Persistent Volume: janmitra_pgdata                      │
└──────────────────────────────────────────────────────────┘
```

---

## 2. Database Schema

### `users`
- `id` (PK)
- `name` (VARCHAR 120)
- `email` (UNIQUE, indexed)
- `password_hash` (PBKDF2-HMAC-SHA256 salted hash)
- `role` (`admin` / `citizen`)
- `created_at` (TIMESTAMPTZ)

### `complaints`
- `id` (PK)
- `complaint_number` (UNIQUE, indexed, format `JM-YYYY-XXXXX`)
- `user_id` (nullable FK → `users.id`, `ON DELETE SET NULL`)
- `original_text` (TEXT — preserved verbatim from citizen voice/text input)
- `language` (`en`, `hi`, `gu` check constraint)
- `title` (VARCHAR 160)
- `summary` (TEXT)
- `category` (`Garbage Collection`, `Public Sanitation`, `Drainage`, `Waterlogging`, `Street Cleaning`, `Other Civic Issues`)
- `priority` (`Low`, `Medium`, `High`, `Critical` check constraint)
- `location` (VARCHAR 200)
- `status` (`Submitted`, `Pending`, `In Progress`, `Resolved`, `Rejected` check constraint)
- `classification_source` (`gemini` or `fallback`)
- `created_at`, `updated_at` (TIMESTAMPTZ)

### `complaint_status_history`
- `id` (PK)
- `complaint_id` (FK → `complaints.id`, `ON DELETE CASCADE`)
- `old_status` (nullable VARCHAR 24)
- `new_status` (VARCHAR 24)
- `note` (TEXT)
- `changed_at` (TIMESTAMPTZ)

---

## 3. AI Classification & Safety Guardrails

1. **No Direct DB Execution:** AI output is strictly treated as untrusted structured data (`title`, `summary`, `category`, `priority`). It is validated through `AIClassificationOutput` (Pydantic enums + length constraints) before the backend writes any ORM row.
2. **Gemini Integration:** Calls the official `generateContent` endpoint with `responseMimeType: "application/json"` and `responseSchema`.
3. **Deterministic Multilingual Fallback:** If `GEMINI_API_KEY` is absent, fails HTTP checks, times out, or returns invalid schema values, `deterministic_classify()` inspects English, Hindi (Devanagari + transliterated), and Gujarati (Gujarati script + transliterated) keywords to assign category, priority, title, and summary, setting `classification_source = "fallback"`.
