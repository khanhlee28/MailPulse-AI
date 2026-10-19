# MailPulse AI

MailPulse AI is a Vietnamese email assistant with a React/Vite frontend and a FastAPI/PostgreSQL backend.

## Local development

1. Start the backend from `backend/` with `uvicorn app.main:app --reload --port 8000`.
2. Set `frontend/.env` to `VITE_API_BASE_URL=http://localhost:8000/api`.
3. Start the frontend from `frontend/` with `npm install` and `npm run dev`.

The API documentation is available at `/docs`; `/health` checks the API and database connection.

## Deployment

- **Backend:** Create a Render Blueprint from the repository root so it reads `render.yaml`. Configure the unsynced variables listed there, including the Google OAuth credentials, the Fernet token key, and the production frontend URL. `start.sh` initializes/migrates the database before starting FastAPI.
- **Frontend:** Create a Vercel project with `frontend` as its Root Directory. Add `VITE_API_BASE_URL` with the deployed backend URL ending in `/api`, then deploy.
- Update Google OAuth's authorized redirect URI to the backend's `/api/google/callback` URL. Add the frontend's final origin to `FRONTEND_URL` and `EXTRA_CORS_ORIGINS` on Render.
- Add a custom domain in the hosting dashboard only after the domain is registered and its DNS is under your control. Update the frontend API URL, CORS origins, and Google OAuth redirect settings when using custom domains.

Never commit `.env` files, OAuth client secrets, or token files. The root `.gitignore` excludes these local credentials.
