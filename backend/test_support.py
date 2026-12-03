import hashlib
import json
import secrets
from datetime import datetime, timedelta, timezone


def configure_registration_invite(settings, email: str) -> str:
    code = secrets.token_urlsafe(32)
    settings.REGISTRATION_INVITES_JSON = json.dumps(
        [
            {
                "email": email,
                "code_hash": hashlib.sha256(code.encode("utf-8")).hexdigest(),
                "expires_at": (datetime.now(timezone.utc) + timedelta(hours=1)).isoformat(),
            }
        ]
    )
    return code
