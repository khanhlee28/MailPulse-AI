"""Generate email-bound private beta invites and optional deployment secrets.

Usage from backend/:
    python scripts/manage_beta_invites.py --emails tester1@gmail.com tester2@gmail.com --days 14 --with-secrets
"""

import argparse
import hashlib
import json
import re
import secrets
from datetime import datetime, timedelta, timezone
from typing import Dict, List, Tuple

EMAIL_PATTERN = re.compile(r"^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$")


def normalize_emails(raw_emails: List[str]) -> List[str]:
    """Validate, normalize, and deduplicate tester email addresses."""
    normalized: List[str] = []
    seen = set()
    for item in raw_emails:
        email = item.strip().lower()
        if not email:
            continue
        if not EMAIL_PATTERN.match(email):
            raise ValueError(f"Invalid email address: {item!r}")
        if email in seen:
            raise ValueError(f"Duplicate email address: {email}")
        seen.add(email)
        normalized.append(email)
    if not normalized:
        raise ValueError("At least one tester email is required")
    return normalized


def build_beta_invites(
    emails: List[str],
    days: int = 14,
) -> Tuple[List[Dict[str, str]], List[Dict[str, str]]]:
    """Create email-bound invites and return (env_records, plaintext_tester_rows)."""
    if days < 1 or days > 90:
        raise ValueError("days must be between 1 and 90")

    clean_emails = normalize_emails(emails)
    expires_at = (datetime.now(timezone.utc) + timedelta(days=days)).replace(microsecond=0)
    expires_iso = expires_at.isoformat()

    env_records: List[Dict[str, str]] = []
    tester_rows: List[Dict[str, str]] = []

    for email in clean_emails:
        invite_code = secrets.token_urlsafe(32)
        code_hash = hashlib.sha256(invite_code.encode("utf-8")).hexdigest()
        env_records.append(
            {
                "email": email,
                "code_hash": code_hash,
                "expires_at": expires_iso,
            }
        )
        tester_rows.append(
            {
                "email": email,
                "invite_code": invite_code,
                "expires_at": expires_iso,
            }
        )

    return env_records, tester_rows


def generate_runtime_secrets() -> Dict[str, str]:
    """Generate fresh JWT_SECRET_KEY and TOKEN_ENCRYPTION_KEY values."""
    from cryptography.fernet import Fernet

    return {
        "JWT_SECRET_KEY": secrets.token_urlsafe(48),
        "TOKEN_ENCRYPTION_KEY": Fernet.generate_key().decode("utf-8"),
    }


def format_markdown_sheet(
    tester_rows: List[Dict[str, str]],
    frontend_url: str,
) -> str:
    """Format a ready-to-send tester onboarding table without storing hashes."""
    base = frontend_url.rstrip("/")
    lines = [
        "| # | Email Tester | Mã mời riêng (dùng 1 lần) | Hết hạn (UTC) | Link đăng ký |",
        "|---|---|---|---|---|",
    ]
    for idx, row in enumerate(tester_rows, start=1):
        lines.append(
            f"| {idx} | `{row['email']}` | `{row['invite_code']}` | `{row['expires_at']}` | {base}/register |"
        )
    lines.extend(
        [
            "",
            f"- Trang chính sách bảo mật Beta: {base}/privacy",
            f"- Đăng nhập (sau khi đăng ký hoặc dùng Google lần đầu với mã mời): {base}/login",
            "- Lưu ý: Mỗi email cần nằm trong Google Cloud OAuth **Test users** nếu app chưa verify công khai.",
        ]
    )
    return "\n".join(lines)


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Generate email-bound Private Beta invite codes for MailPulse AI (3-5 testers)."
    )
    parser.add_argument(
        "--emails",
        nargs="+",
        required=True,
        help="List of 1..N tester emails (e.g. tester1@gmail.com tester2@gmail.com)",
    )
    parser.add_argument(
        "--days",
        type=int,
        default=14,
        help="Invite validity in days (default: 14, max: 90)",
    )
    parser.add_argument(
        "--frontend-url",
        default="https://mailpulse-ai.vercel.app",
        help="Deployed frontend origin for registration links",
    )
    parser.add_argument(
        "--with-secrets",
        action="store_true",
        help="Also generate fresh JWT_SECRET_KEY and TOKEN_ENCRYPTION_KEY",
    )
    args = parser.parse_args()

    env_records, tester_rows = build_beta_invites(args.emails, days=args.days)

    print("=== 1. RENDER / BACKEND ENV (REGISTRATION_INVITES_JSON) ===")
    print(f"REGISTRATION_INVITES_JSON={json.dumps(env_records, separators=(',', ':'))}")

    if args.with_secrets:
        generated = generate_runtime_secrets()
        print("\n=== 2. RUNTIME SECRETS (KEEP PRIVATE, NEVER COMMIT) ===")
        for key, value in generated.items():
            print(f"{key}={value}")

    print("\n=== 3. TESTER INVITE SHEET (SEND EACH CODE PRIVATELY) ===")
    print(format_markdown_sheet(tester_rows, args.frontend_url))


if __name__ == "__main__":
    main()
