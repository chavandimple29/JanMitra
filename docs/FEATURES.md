# JanMitra (Team JanVox) — Verified Features & Roadmap

This document separates **implemented and verified** capabilities in the repository from **planned / unbuilt** items for transparent hackathon evaluation.

---

## IMPLEMENTED AND VERIFIED

- **Zero-Config Docker Startup:** `docker compose up --build` starts PostgreSQL 16, FastAPI backend, and Nginx/React frontend without requiring a `.env` file or `GEMINI_API_KEY`. PostgreSQL is kept on the internal Docker network (`janmitra-net`) without publishing host port `5432` by default.
- **Multilingual Voice Input (`en-IN`, `hi-IN`, `gu-IN`):** Browser Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`) captures spoken complaints and spoken area/landmark inputs, with live interim transcripts and editable text fields.
- **Graceful Speech Recognition Error Handling:** Handles unsupported browsers, denied microphone permissions (`not-allowed`), missing mic (`audio-capture`), no speech (`no-speech`), timeouts, network errors, and aborted sessions without freezing the UI or losing captured transcripts. Includes a multilingual Chrome/Edge compatibility hint.
- **Multilingual Voice Read-Back (Text-to-Speech):** Uses browser-native `window.speechSynthesis` (`en-IN`, `hi-IN`, `gu-IN` with Hindi fallback for Gujarati) to read back complaint registration confirmations and tracking status summaries, with Replay and Mute/Unmute controls and automatic cleanup on unmount.
- **Voice-Based Complaint Tracking:** Citizens can speak a Complaint ID (e.g., `"J M 2026 0001"`) on the Track page; spoken variations are normalized into `JM-YYYY-XXXXX`, populated for review, fetched from PostgreSQL, and read aloud with current status and latest administrative note.
- **Dual-Mode AI Classification (Gemini Primary + Deterministic Backup):** Uses Google Gemini (`GEMINI_MODEL` configurable, default `gemini-3.7-flash`, with automatic single retry on `gemini-2.5-flash` if unavailable) with structured JSON output when `GEMINI_API_KEY` (passed via `x-goog-api-key` header) is configured, and automatically falls back to the deterministic multilingual keyword classifier when no key is set or if Gemini fails.
- **AI Application Generator (Single-Flow inside Report Problem):** Speaking or typing a civic complaint in `en-IN`, `hi-IN`, or `gu-IN` generates a formal, ready-to-submit municipal application letter (`POST /api/complaints/generate`, stateless and rate-limited) in the same language and native script (Devanagari for Hindi, Gujarati script for Gujarati, English for English) using Gemini (~8s timeout) or a deterministic category × language template engine. Citizens can review/edit the letter in a paper-style card, regenerate if area/name changes, submit it (`application_text` stored privately in PostgreSQL for Admin Console review only, omitted from public tracking), copy it, or **Print / Save as PDF** via a letter-only print stylesheet.
- **Smart Urgency & Priority Detection:** Assigns `Low`, `Medium`, `High`, or `Critical` priority with a `1–100` score and brief `priority_reason`, plus administrator override support.
- **Similarity-Based Duplicate Detection:** Compares new complaints against active reports by category, description tokens, and location, warning citizens with clickable links while still allowing submission of separate issues.
- **6-Stage Complaint Journey & Tracking:** Generates unique `JM-YYYY-XXXXX` IDs and tracks `Complaint Submitted` → `Under Review` → `Assigned to Department` → `Work in Progress` → `Resolved` → `Closed` (plus `Rejected`) with full timestamped `ComplaintStatusHistory`.
- **Citizen Portal (Browser-Scoped):** Displays only the complaints submitted from the current browser (`localStorage` tracking IDs, clearly labeled as non-account local prototype storage) with a clean empty state when no complaints have been submitted.
- **Admin Console & Hackathon Demo Mode:** JWT-authenticated admin console (`/admin`) with KPI cards, search/category/priority/status/language/date filters, status/priority/department updates with remarks, and Admin-only Hackathon Demo Mode (`Load Demo Data` / `Clear Demo Data` tagged with `is_demo=true` so real citizen complaints are never deleted).
- **Civic Hotspot Intelligence (`/hotspots` & Admin Analytics Tab):** Computes area-wise complaint volume, category breakdowns, priority distributions, resolution rates, and daily trends directly from PostgreSQL records.

---

## ROADMAP / NOT BUILT

- **Government Department API Integration:** Complaints are routed to suggested municipal departments inside JanMitra's database only; there is no live integration with external municipal ERP or government portals.
- **Actual Municipal Complaint Dispatching:** Status changes and department assignments are managed inside the prototype Admin Console rather than forwarded to real field crews.
- **WhatsApp / SMS / IVR Integration:** Not implemented.
- **Native Mobile Application:** Web application only (responsive for mobile/tablet/desktop).
- **Photo / Video Evidence Uploads:** Complaint intake is voice and text only.
- **Automated Government Resolution / Escalation SLAs:** Not implemented.
- **Verified Citizen Accounts (OTP / Aadhaar / OAuth):** Citizen Portal currently uses browser `localStorage` submission IDs for prototype convenience rather than authenticated citizen accounts.
