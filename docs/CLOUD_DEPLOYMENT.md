# MailPulse AI cloud deployment preparation

This repository targets the following split deployment. See
[DEPLOYMENT_STATUS.md](./DEPLOYMENT_STATUS.md) for verified account, database,
test and release status. Preparation instructions below do not imply that the
website or transactional mail is already live.

| Component | Target |
| --- | --- |
| Frontend | Vercel Hobby, project root `frontend` |
| API | Render Web Service Free, project root `backend` |
| Database | Neon PostgreSQL Free, preferably AWS Singapore (`aws-ap-southeast-1`) |
| Gmail integration on Cloud | Disabled regardless of `GMAIL_INTEGRATION_ENABLED` |
| AI on Cloud | `AI_PROVIDER=disabled` |
| Transactional email | Brevo HTTPS API for the free website-domain setup; Resend remains optional |

## Website address decision

The owner chose Vercel's free `*.vercel.app` address on December 13, 2026.
Do not wait for GitHub Student Pack approval or require buying a custom
website domain. The final address must come from an actual deployment;
`mailpulse-ai.vercel.app` is not reserved or confirmed by this documentation.

The website address does not provide DNS control of a sending domain for
Resend. The code now also supports Brevo with a verified individual sender;
the Blueprint selects Brevo and records the owner-provided contact email
`lekhanh051127@gmail.com`. Provider sending activation, API key configuration
and real delivery tests remain pending. The sender was
verified in Brevo on December 13, 2026, but phone verification is blocking key
creation. Do not remove
verification or use fake codes in the cloud demo.

## Public registration

The owner requested public registration on December 13, 2026. The Blueprint now
uses `ENVIRONMENT=production` and `PUBLIC_REGISTRATION_ENABLED=true`.
The 3–5 tester allowlist and invitations are not needed for this mode.
Email/password signup creates a pending account, sends a six-digit verification
code, and requires verification before login. Google sign-in remains separate
from Gmail access. See [PUBLIC_AUTH_SETUP.md](./PUBLIC_AUTH_SETUP.md) for the
authentication setup, email provider and deployment checks.

## Important plan and data-use gates

### Vercel Hobby

On December 13, 2026, the project owner confirmed that the current use is
non-commercial. This confirmation records eligibility intent only; the Model
Training preference and any required acceptance of service terms remain
separate decisions.

The owner subsequently requested opting out; the Vercel Team setting
**Improve models with my data** was saved Off and verified in the dashboard
on December 13, 2026. Recheck the setting when changing teams.

The current [Vercel Terms of Service](https://vercel.com/legal/terms), updated
October 19, 2026, limit Hobby use to personal or non-commercial use. They also
grant Vercel rights to use submitted content to provide and improve services;
the Hobby terms specifically allow use of submitted content to train AI/ML
models and sharing content with third parties for development and model
training. Repository source code submitted for a build/deployment may qualify
as “Your Content.”

The same terms explicitly allow opting out of Model Training in Team account
settings. In the dashboard this is **Team Settings → General → Data
Preferences → Improve models with my data**. Turn it off and save before
importing source code if opting out is the owner's choice; verify the saved
state before deployment. The dashboard says this stops future sharing for
projects owned by the team. Do not treat the setting as a retroactive removal
of content already shared or as an exemption from other service terms.

The project owner must review and accept this risk and verify the project
qualifies as personal/non-commercial **before importing the repository or
starting a deployment**. This document does not accept terms on the owner's
behalf. Review the available opt-out when deciding the data-use preference.
If the remaining conditions are not acceptable, do not connect/import the
repository into Vercel; select another host only after reviewing its terms.

Sources: [Vercel Terms §3–4](https://vercel.com/legal/terms),
[Hobby plan](https://vercel.com/docs/plans/hobby).

### Free-tier behavior and spend

- Render documents that Free web services are not for production, spin down
  after 15 minutes idle, can take about a minute to wake, have ephemeral local
  storage, and may be suspended after usage limits. Outbound bandwidth and
  build-pipeline overages can be billed if a payment method is present.
  Review the [Render Free plan limitations](https://render.com/docs/free)
  and account billing settings before creating any resource.
- Neon Free is currently listed at $0 with no credit card required. The listed
  PostgreSQL limits are 1 GB per project, 100 CU-hours per project/month, and
  5 GB public egress per project/month. Compute scales to zero after five
  minutes. Free has a six-hour/1 GB history window; scheduled snapshots and
  private networking are not included. Do not select paid add-ons or a paid
  organization plan. Recheck the [current Neon pricing and limits](https://neon.com/pricing)
  before creating a project.
- The database region is immutable after creation. Neon lists Singapore as
  `aws-ap-southeast-1`; use it if the deployment disclosure remains Singapore.
  See [Neon regions](https://neon.com/docs/introduction/regions).
- A $0 plan label is not a guarantee of uninterrupted service or zero account
  charges under every billing configuration. The owner must confirm the
  dashboard's plan, billing method, add-ons, usage, and overage behavior before
  creation. Stop if the dashboard requires payment details, an upgrade, or a
  paid feature.

## Vercel project settings

Only import/connect the repository after the Vercel Hobby gate above is
resolved. Configure:

- Root Directory: `frontend`
- Framework Preset: Vite
- Install Command: `npm ci`
- Build Command: `npm run build`
- Output Directory: `dist`
- SPA fallback and security/cache headers: already defined in
  [`frontend/vercel.json`](../frontend/vercel.json)
- Production environment variable:
  - `VITE_API_BASE_URL=https://<actual-render-service>.onrender.com/api`

The URL must be the final Render HTTPS origin plus `/api` (or `/api/v1`).
Production builds reject a missing, local, non-HTTPS, or incorrectly suffixed
API URL. The local `frontend/.env` remains separate and is not the Vercel
production configuration.

## Render backend and environment

[`render.yaml`](../render.yaml) defines one Free Python Web Service only. It
does not define a Render database or frontend service:

- Root: `backend`
- Build: `pip install -r requirements.txt`
- Start: `bash start.sh`
- Health/liveness: `/health`
- Database readiness check: `/ready`
- Migrations: `RUN_DATABASE_MIGRATIONS=true`
- Public signup: `ENVIRONMENT=production`, `PUBLIC_REGISTRATION_ENABLED=true`
- Transactional mail: `MAIL_PROVIDER=brevo`, `BREVO_API_KEY` and a verified `MAIL_FROM`
- Gmail: `GMAIL_INTEGRATION_ENABLED=false` (Cloud code enforces disabled)
- AI: `AI_PROVIDER=disabled`

Set the following in Render's dashboard; never paste secret values into Git,
documentation, or chat:

| Variable | Value/source |
| --- | --- |
| `DATABASE_URL` | Neon connection string, with `sslmode=require`; use Neon pooled connection only if the selected SQLAlchemy/driver setup supports it |
| `FRONTEND_URL` | Exact production Vercel origin, without a path |
| `EXTRA_CORS_ORIGINS` | Comma-separated additional exact HTTPS origins only, if needed |
| `JWT_SECRET_KEY` | Render-generated value in the Blueprint |
| `TOKEN_ENCRYPTION_KEY` | Owner-generated Fernet key; enter only in Render |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Owner's Google OAuth Web client; needed for Google sign-in, not Gmail access |
| `GOOGLE_REDIRECT_URI` | `https://<actual-render-service>.onrender.com/api/google/callback` |
| `BETA_ALLOWED_EMAILS` | Only for a separately configured Private Beta; unused in public mode |
| `REGISTRATION_INVITES_JSON` | Only for invitation mode; not needed for public signup |
| `MAIL_PROVIDER` | `brevo` for the current demo setup, or `resend` |
| `BREVO_API_KEY` | Key from a Brevo account activated for transactional sending; enter privately in Render |
| `RESEND_API_KEY` | Only when selecting Resend, with an owned and verified sending domain |
| `MAIL_FROM` | Owner-provided Gmail sender after verification in Brevo; the provider may rewrite its sending domain |
| `BETA_OPERATOR_NAME` | Accurate operator identity |
| `BETA_CONTACT_EMAIL` | Owner-controlled support contact |
| `BETA_SUBPROCESSORS` | Accurate, complete provider disclosure |

The blueprint sets the backend and database disclosure regions to Singapore.
Confirm the actual Render and Neon regions match before collecting consent.
Never enable Gmail in Cloud: the `gmail_integration_enabled` runtime setting
always evaluates false in cloud environments, even if an environment variable
is accidentally set to true. Password and Google OIDC sign-in are separate;
Google sign-in uses `openid email profile`, while Gmail scopes are used only by
the disabled account-connection flow.

## Neon schema and migrations

Cloud startup requires a remote PostgreSQL URL with TLS (`sslmode=require`,
`verify-ca`, or `verify-full`); it cannot fall back to local SQL Server or
SQLite. SQLAlchemy uses a small per-process pool (3 base + 2 overflow
connections).

Alembic is configured with an initial migration for all 21 ORM tables,
foreign keys, and indexes. The first migration:

- creates schema only when the target database is empty;
- refuses unversioned databases containing application tables/views;
- does not include a destructive downgrade;
- must be tested on a disposable PostgreSQL database before a real database
  is used.

Do not point this initial migration at an existing database or use `stamp`
without separately verifying its full schema and backup. Existing databases
created by the former `create_all` bootstrap are intentionally rejected until
an explicit, reviewed baseline procedure is completed. On December 13, 2026,
the initial and follow-up migrations were applied to the new isolated Neon
project recorded in DEPLOYMENT_STATUS.md; schema comparison and reconnect
persistence passed. Independent backup/restore testing remains pending.

Follow [NEON_POSTGRES_BACKUP.md](./NEON_POSTGRES_BACKUP.md) for a local backup
and isolated restore procedure. Backups must remain outside Git. The Free
history window is not a substitute for tested independent backups.

## Local development remains separate

- Backend uses its local `backend/.env`; local database configuration remains
  SQLite or SQL Server according to that file.
- Frontend uses `frontend/.env` and its local API URL.
- Local Gmail remains enabled by default and can be explicitly controlled with
  `GMAIL_INTEGRATION_ENABLED`; configure local OAuth credentials and consent
  before testing it.
- Local AI is disabled by default rather than silently pretending to be real.
  Set `AI_PROVIDER=ollama` and `OLLAMA_BASE_URL=http://localhost:11434` to use
  a real local Ollama instance. Provider failure returns unavailable; it does
  not silently fall back to Mock.
- `AI_PROVIDER=mock` remains available only when explicitly selected in local
  development/demo tests and must never be reported as real AI.

## Remaining release blockers

1. Non-commercial use was confirmed and the Vercel Model Training setting was
   saved Off. Preserve these choices and review any new agreements actually
   presented by a provider.
2. Preserve the verified Free/Hobby choices and recheck billing and quotas
   before creating additional resources. The isolated Neon project is Free.
3. Independent PostgreSQL backup and restore tests. Live Neon migration,
   connection TLS, schema comparison and reconnect persistence already passed.
4. An automated retention job is not implemented. `BETA_RETENTION_DAYS` is
   not proof that data is automatically deleted; disclosures must remain
   accurate until the job exists and is verified.
5. OAuth callback URL, allowed origins, operator details, verified support
   email and subprocessors (including the transactional mail provider) must
   be completed with final dashboard URLs.
6. Configure a real sending key and verified sender, then test signup, resend,
   verification and password recovery with an owner-controlled email address.
   Local tests mock mail delivery and do not prove delivery to an inbox.
