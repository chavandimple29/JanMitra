# JanMitra Setup & Deployment Guide

## Option 1: Docker Compose (Recommended — Windows / macOS / Linux)

### Prerequisites
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) installed and running.

### Steps
1. Open a terminal in the project root (`JanMitra/`).
2. Create a local environment file from the template:
   ```powershell
   Copy-Item .env.example .env
   ```
3. *(Optional)* Edit `.env` to set `GEMINI_API_KEY` if you want Gemini AI classification instead of the deterministic fallback, and update `ADMIN_PASSWORD` / `JWT_SECRET` for security.
4. Build and start PostgreSQL, FastAPI backend, and React/Nginx frontend:
   ```powershell
   docker compose up --build
   ```
5. Access the services:
   - **Web App:** http://localhost:3000
   - **Backend API:** http://localhost:8000
   - **Swagger Docs:** http://localhost:8000/docs
6. To stop without losing PostgreSQL data:
   ```powershell
   docker compose down
   ```
   *(Database records persist in the named Docker volume `janmitra_pgdata`.)*

---

## Option 2: Local Development (Without Docker for Frontend/Backend)

### Backend
1. Ensure Python 3.11+ and PostgreSQL 16 (or a local SQLite `DATABASE_URL`) are available.
2. Create a virtual environment and install dependencies:
   ```powershell
   cd backend
   python -m venv .venv
   .\.venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   ```
3. Configure `DATABASE_URL` and start FastAPI:
   ```powershell
   uvicorn app.main:app --reload --port 8000
   ```
4. Run automated backend tests:
   ```powershell
   pytest -v
   ```

### Frontend
1. Ensure Node.js 20+ and npm are installed.
2. Install packages and start Vite dev server:
   ```powershell
   cd frontend
   npm install
   npm run dev
   ```
3. Open http://localhost:5173 (Vite proxies `/api` requests to `http://localhost:8000`).

---

## Testing Voice Recognition on Windows

- Use **Google Chrome** or **Microsoft Edge** on `http://localhost:3000` or `http://localhost:5173` (both are treated as secure origins for `getUserMedia` and Web Speech API).
- Allow microphone permission when prompted by the browser.
- Switch between **English (`en-IN`)**, **हिन्दी (`hi-IN`)**, and **ગુજરાતી (`gu-IN`)** to test speech recognition per language.
