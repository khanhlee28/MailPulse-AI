# MailPulse AI

MailPulse AI is a Vietnamese email assistant with a React/Vite frontend and a FastAPI/PostgreSQL backend.

## Local development

### Backend (PowerShell)

From the repository root:

```powershell
Set-Location backend
py -3.11 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

The example configuration uses a local SQLite database. Replace the placeholder
`JWT_SECRET_KEY` and `TOKEN_ENCRYPTION_KEY` values in `.env` with locally
generated values before using authentication or OAuth. Initialize the database
and start the API:

```powershell
.\.venv\Scripts\python.exe -m app.db.init_db
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

Run backend tests from `backend/` with:

```powershell
.\.venv\Scripts\python.exe -m pytest -q
```

### Frontend

Set `frontend/.env` to `VITE_API_BASE_URL=http://localhost:8000/api`, then run:

```powershell
Set-Location ..\frontend
npm install
npm run dev
```

The API documentation is available at `/docs`; `/health` checks the API and database connection.

## Local AI (Ollama)

When configured with a local Ollama server, AI processing runs on your machine/network.

1. Install [Ollama](https://ollama.com) and pull a model, e.g. `ollama pull qwen2.5:3b`.
2. In `backend/.env` set `AI_PROVIDER=ollama` (see `backend/.env.example` for `OLLAMA_BASE_URL`, `OLLAMA_MODEL`, `OLLAMA_TIMEOUT_SECONDS`).
3. Restart the backend. If Ollama is unreachable, drafts fall back to the offline Mock provider and are marked `mock_fallback`.

`AI_PROVIDER=mock` uses offline heuristics only. In private-beta mode, Ollama failures return an error rather than silently falling back to Mock. A hosted deployment needs a reachable HTTPS Ollama endpoint; protect it with network controls or configure `OLLAMA_API_KEY` as a bearer token. Hosted Ollama receives the email content submitted for AI processing.

## Deployment

- **Backend:** Create a Render Blueprint from the repository root so it reads `render.yaml`. The blueprint configures a fresh PostgreSQL database, `ENVIRONMENT=private-beta`, and `AI_PROVIDER=ollama`. In Render, configure the unsynced variables listed there, including the Ollama HTTPS URL, Google OAuth credentials, Fernet token key, frontend URL, 3–5 allowed tester emails, registration invite hashes, operator/contact details, and subprocessors. Do not put secret values in Git or chat. `start.sh` initializes/migrates the new database by default; only disable it with `RUN_DATABASE_INIT=false` after the target database has been deliberately initialized.
- **Frontend:** Create a Vercel project with `frontend` as its Root Directory. Add `VITE_API_BASE_URL` with the deployed backend URL ending in `/api`, then deploy.
- Update Google OAuth's authorized redirect URI to the backend's `/api/google/callback` URL. Add the frontend's final origin to `FRONTEND_URL` and `EXTRA_CORS_ORIGINS` on Render.
- Before deploying this security update to an existing database, run `python migrate_security_package_a.py` from `backend/` and review the duplicate account IDs. Resolve any conflicts manually, then run `python migrate_security_package_a.py --apply`; startup intentionally fails if the ownership/default-account indexes are missing. This migration does not move or delete account data.
- Google OAuth completion is bound to the initiating browser using PKCE and a browser nonce. The backend stages the authorization code encrypted for at most 10 minutes and exchanges it only after the browser and authenticated user are verified.
- Quick demo login is disabled by default and is accepted only when `ENVIRONMENT=development`, `DEMO_LOGIN_ENABLED=True`, and `DEMO_USER_EMAIL` names an existing active demo user. Never enable it in production.
- Add a custom domain in the hosting dashboard only after the domain is registered and its DNS is under your control. Update the frontend API URL, CORS origins, and Google OAuth redirect settings when using custom domains.

## Private beta security limits

- Every password or first-time Google account registration requires an email-bound, expiring invite. Invite uses are recorded in the database; creating the new `registration_invite_uses` table requires the approved schema initialization/migration on the beta database.
- Password reset is disabled unless `ENVIRONMENT=development` and `PASSWORD_RESET_TEST_MODE=True`; test reset tokens are returned only in that local-development mode and stored as hashes.
- Authentication/OAuth rate limits are in-memory and per process. They are not distributed and do not provide a shared limit across multiple service instances.
- `X-Forwarded-For` is used only when the immediate peer is listed in `TRUSTED_PROXY_IPS`; configure this only with verified proxy addresses/networks.
- JWTs remain in browser `localStorage`. This is a known XSS exposure and is not a production-security guarantee.
- Passing local tests is not evidence that hosting, HTTPS, backup/restore, monitoring, OAuth Console, or beta secrets are correctly configured. Verify these separately before inviting real users.

Never commit `.env` files, OAuth client secrets, or token files. The root `.gitignore` excludes these local credentials.
