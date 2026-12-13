import time
from threading import Lock
from collections import defaultdict
from typing import Callable, Dict, List
from fastapi import Depends, Request, HTTPException, status

from app.api.deps import get_current_active_user
from app.core.config import settings
from app.models.user import User

class InMemoryRateLimiter:
    """Single-process in-memory sliding-window limiter; not shared across instances."""
    def __init__(self, requests_limit: int = 5, window_seconds: int = 60):
        self.requests_limit = requests_limit
        self.window_seconds = window_seconds
        self.history: Dict[str, List[float]] = defaultdict(list)
        self._lock = Lock()
        self._last_cleanup = 0.0

    def check(self, key: str):
        with self._lock:
            now = time.monotonic()
            window_start = now - self.window_seconds
            if now - self._last_cleanup >= self.window_seconds:
                self.history = defaultdict(list, {
                    k: v for k, v in self.history.items() if v and v[-1] > window_start
                })
                self._last_cleanup = now
            if key not in self.history and len(self.history) >= 10000:
                raise HTTPException(429, "Service is busy. Please try again later.", headers={"Retry-After": "60"})
            timestamps = [t for t in self.history[key] if t > window_start]

            if len(timestamps) >= self.requests_limit:
                retry_after = int(self.window_seconds - (now - timestamps[0])) + 1
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail=f"Too many attempts. Please try again after {retry_after} seconds.",
                    headers={"Retry-After": str(retry_after)},
                )

            timestamps.append(now)
            self.history[key] = timestamps

login_rate_limiter = InMemoryRateLimiter(requests_limit=10, window_seconds=60)
register_rate_limiter = InMemoryRateLimiter(requests_limit=5, window_seconds=60)
refresh_rate_limiter = InMemoryRateLimiter(requests_limit=30, window_seconds=60)
forgot_password_rate_limiter = InMemoryRateLimiter(requests_limit=5, window_seconds=60)
verify_email_rate_limiter = InMemoryRateLimiter(requests_limit=10, window_seconds=60)
resend_email_rate_limiter = InMemoryRateLimiter(requests_limit=3, window_seconds=60)
google_start_rate_limiter = InMemoryRateLimiter(requests_limit=10, window_seconds=60)
google_completion_rate_limiter = InMemoryRateLimiter(requests_limit=10, window_seconds=60)
google_callback_rate_limiter = InMemoryRateLimiter(requests_limit=20, window_seconds=60)
beta_ai_rate_limiter = InMemoryRateLimiter(requests_limit=10, window_seconds=60)

def _rate_limit_dependency(limiter: InMemoryRateLimiter) -> Callable[[Request], None]:
    def dependency(request: Request) -> None:
        from app.api.deps import get_client_ip

        limiter.check(get_client_ip(request) or "unknown")

    return dependency


rate_limit_login = _rate_limit_dependency(login_rate_limiter)
rate_limit_register = _rate_limit_dependency(register_rate_limiter)
rate_limit_refresh = _rate_limit_dependency(refresh_rate_limiter)
rate_limit_forgot_password = _rate_limit_dependency(forgot_password_rate_limiter)
rate_limit_verify_email = _rate_limit_dependency(verify_email_rate_limiter)
rate_limit_resend_email = _rate_limit_dependency(resend_email_rate_limiter)
rate_limit_google_start = _rate_limit_dependency(google_start_rate_limiter)
rate_limit_google_completion = _rate_limit_dependency(google_completion_rate_limiter)
rate_limit_google_callback = _rate_limit_dependency(google_callback_rate_limiter)


def rate_limit_beta_ai(current_user: User = Depends(get_current_active_user)) -> None:
    if not settings.is_private_beta:
        return
    beta_ai_rate_limiter.check(f"beta-ai-user:{current_user.id}")
