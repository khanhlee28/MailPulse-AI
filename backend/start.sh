#!/usr/bin/env bash
# start.sh — Render startup script
# Chạy DB init rồi khởi động uvicorn

set -e

echo "=== MailPulse AI — Startup ==="
echo "Environment: ${ENVIRONMENT:-development}"
echo "Python: $(python --version)"

# Init / migrate database tables
echo ""
echo ">>> Running database initialization..."
python -c "
from app.db.init_db import init_database
init_database()
print('Database ready!')
"

# Start FastAPI
echo ""
echo ">>> Starting FastAPI server on port ${PORT:-8000}..."
exec uvicorn app.main:app --host 0.0.0.0 --port "${PORT:-8000}"
