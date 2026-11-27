# MailPulse AI

MailPulse AI is a Vietnamese email assistant with a React/Vite frontend and a FastAPI/PostgreSQL backend.

## Local development

1. Start the backend from `backend/` with `uvicorn app.main:app --reload --port 8000`.
2. Set `frontend/.env` to `VITE_API_BASE_URL=http://localhost:8000/api`.
3. Start the frontend from `frontend/` with `npm install` and `npm run dev`.

The API documentation is available at `/docs`; `/health` checks the API and database connection.

## Local AI (Ollama)

By default the AI features can run fully on your own machine, so email content is not sent to a third party.

1. Install [Ollama](https://ollama.com) and pull a model, e.g. `ollama pull qwen2.5:3b`.
2. In `backend/.env` set `AI_PROVIDER=ollama` (see `backend/.env.example` for `OLLAMA_BASE_URL`, `OLLAMA_MODEL`, `OLLAMA_TIMEOUT_SECONDS`).
3. Restart the backend. If Ollama is unreachable, drafts fall back to the offline Mock provider and are marked `mock_fallback`.

`AI_PROVIDER=mock` uses offline heuristics only. No external AI API is used. The Render blueprint defaults to `mock` because it cannot reach an Ollama instance on your machine; a hosted deployment needs its own Ollama server.

## Deployment

- **Backend:** Create a Render Blueprint from the repository root so it reads `render.yaml`. Configure the unsynced variables listed there, including the Google OAuth credentials, the Fernet token key, and the production frontend URL. `start.sh` initializes/migrates the database before starting FastAPI.
- **Frontend:** Create a Vercel project with `frontend` as its Root Directory. Add `VITE_API_BASE_URL` with the deployed backend URL ending in `/api`, then deploy.
- Update Google OAuth's authorized redirect URI to the backend's `/api/google/callback` URL. Add the frontend's final origin to `FRONTEND_URL` and `EXTRA_CORS_ORIGINS` on Render.
- Add a custom domain in the hosting dashboard only after the domain is registered and its DNS is under your control. Update the frontend API URL, CORS origins, and Google OAuth redirect settings when using custom domains.

Never commit `.env` files, OAuth client secrets, or token files. The root `.gitignore` excludes these local credentials.
