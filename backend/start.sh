#!/usr/bin/env bash
# start.sh — Render startup script.

set -e

echo "=== MailPulse AI — Startup ==="
echo "Environment: ${ENVIRONMENT:-development}"
echo "Python: $(python --version)"

# Fail before touching the database if Cloud configuration is incomplete.
python -c "
from app.core.config import settings
settings.BACKEND_CORS_ORIGINS
settings.validate_private_beta_settings()
"

# Apply versioned database migrations only when explicitly enabled.
case "${RUN_DATABASE_MIGRATIONS:-false}" in
  true|1|yes)
    echo ""
    echo ">>> Applying versioned database migrations..."
    alembic upgrade head
    ;;
  false|0|no)
    echo ">>> Skipping database migrations (RUN_DATABASE_MIGRATIONS is disabled)."
    ;;
  *)
    echo "Invalid RUN_DATABASE_MIGRATIONS value; use true or false."
    exit 1
    ;;
esac

# Start FastAPI
echo ""
echo ">>> Starting FastAPI server on port ${PORT:-8000}..."
exec uvicorn app.main:app --host 0.0.0.0 --port "${PORT:-8000}"
