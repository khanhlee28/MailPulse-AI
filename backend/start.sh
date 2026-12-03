#!/usr/bin/env bash
# start.sh — Render startup script
# Chạy DB init rồi khởi động uvicorn

set -e

echo "=== MailPulse AI — Startup ==="
echo "Environment: ${ENVIRONMENT:-development}"
echo "Python: $(python --version)"

# Init / migrate database tables only when explicitly enabled for the deployment.
case "${RUN_DATABASE_INIT:-true}" in
  true|1|yes)
    echo ""
    echo ">>> Running database initialization..."
    python -c "
from app.db.init_db import init_database
init_database()
print('Database ready!')
"
    ;;
  false|0|no)
    echo ">>> Skipping database initialization (RUN_DATABASE_INIT is disabled)."
    ;;
  *)
    echo "Invalid RUN_DATABASE_INIT value; use true or false."
    exit 1
    ;;
esac

# Start FastAPI
echo ""
echo ">>> Starting FastAPI server on port ${PORT:-8000}..."
exec uvicorn app.main:app --host 0.0.0.0 --port "${PORT:-8000}"
