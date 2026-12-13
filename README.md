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

The API documentation is available at `/docs`; `/health` checks process liveness and `/ready` checks database readiness.

## Local AI (Ollama)

When configured with a local Ollama server, AI processing runs on your machine/network.

1. Install [Ollama](https://ollama.com) and pull a model, e.g. `ollama pull qwen2.5:3b`.
2. In `backend/.env` set `AI_PROVIDER=ollama` (see `backend/.env.example` for `OLLAMA_BASE_URL`, `OLLAMA_MODEL`, `OLLAMA_TIMEOUT_SECONDS`).
3. Restart the backend. If Ollama is unreachable, AI requests return an unavailable error; they never fall back to Mock.

`AI_PROVIDER=mock` uses offline heuristics only and must be selected explicitly for local demos/tests. Cloud defaults to `AI_PROVIDER=disabled`. Local Ollama can use `http://localhost:11434`; never point a cloud backend at a developer's localhost. A hosted Ollama endpoint requires HTTPS and authentication and receives the email content submitted for AI processing.

## Deployment

- The target architecture is Vercel Hobby for the `frontend` root, Render Web Service Free for the `backend` root, and Neon PostgreSQL Free. The Render Blueprint defines only the API; it does not create a database or frontend service.
- Review [`docs/CLOUD_DEPLOYMENT.md`](docs/CLOUD_DEPLOYMENT.md) before importing the repository. Vercel Hobby currently limits use to personal/non-commercial projects and its terms include source-content/model-training clauses. Do not import or deploy until the project owner confirms eligibility and accepts those terms.
- Set Vercel's `VITE_API_BASE_URL` to the final Render HTTPS URL ending in `/api`. Production builds reject missing/local API URLs.
- In Render, configure the Neon PostgreSQL URL with TLS, the final frontend/CORS origin, encryption key, OAuth settings, verified transactional email sender and accurate disclosures. The public configuration uses email/password registration followed by a six-digit email verification code, or Google sign-in. No tester allowlist is required. Keep Gmail and AI disabled on Cloud. See [`docs/PUBLIC_AUTH_SETUP.md`](docs/PUBLIC_AUTH_SETUP.md).
- Alembic's initial migration creates the 21-table schema only on an empty database. It refuses to modify an existing unversioned schema and has no destructive downgrade. Do not use it to adopt an existing database without a separately reviewed baseline procedure and backup.
- No cloud service, database, project, GitHub connection, or OAuth client has been created as part of this repository preparation.
- Google OAuth completion is bound to the initiating browser using PKCE and a browser nonce. The backend stages the authorization code encrypted for at most 10 minutes and exchanges it only after the browser and authenticated user are verified.
- Quick demo login is disabled by default and is accepted only when `ENVIRONMENT=development`, `DEMO_LOGIN_ENABLED=True`, and `DEMO_USER_EMAIL` names an existing active demo user. Never enable it in production.
- Add a custom domain in the hosting dashboard only after the domain is registered and its DNS is under your control. Update the frontend API URL, CORS origins, and Google OAuth redirect settings when using custom domains.

## Authentication and deployment limits

- `PUBLIC_REGISTRATION_ENABLED=True` enables public registration outside private beta. Password accounts remain unverified until a code is entered in the initiating browser. Code expiry is ten minutes with five incorrect attempts; resending requires a 60-second wait. Private beta/local configurations retain invitation checks when public registration is disabled.
- Verification and password recovery support Brevo or Resend over HTTPS with a configured API key and verified sender. The free website-domain configuration selects Brevo; sending activation and sender verification must be completed with the provider. Missing mail configuration blocks public startup. Recovery tokens are hashed, expire after 30 minutes and are single use; raw tokens are returned only in explicit local development test mode.
- Changing/resetting a password increments the user's token version and revokes existing refresh tokens, invalidating old access tokens as well. Google accounts are not automatically merged with password accounts by email alone.
- Authentication/OAuth rate limits are in-memory and per process. They are not distributed and do not provide a shared limit across multiple service instances.
- `X-Forwarded-For` is used only when the immediate peer is listed in `TRUSTED_PROXY_IPS`; configure this only with verified proxy addresses/networks.
- JWTs remain in browser `localStorage`. This is a known XSS exposure and is not a production-security guarantee.
- Passing local tests is not evidence that hosting, HTTPS, backup/restore, monitoring, OAuth Console, or beta secrets are correctly configured. Verify these separately before inviting real users.

Never commit `.env` files, OAuth client secrets, or token files. The root `.gitignore` excludes these local credentials.
