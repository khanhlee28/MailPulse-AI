import time
from collections import defaultdict
from fastapi import HTTPException, status, Request

class InMemoryRateLimiter:
    def __init__(self, requests_per_minute: int = 120):
        self.requests_per_minute = requests_per_minute
        self.request_records = defaultdict(list)

    def check(self, key: str, max_requests: int = None):
        limit = max_requests or self.requests_per_minute
        current_time = time.time()
        window_start = current_time - 60.0

        # Filter out records older than 1 minute
        self.request_records[key] = [
            ts for ts in self.request_records[key] if ts > window_start
        ]

        if len(self.request_records[key]) >= limit:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Too many requests. Please slow down and try again shortly."
            )

        self.request_records[key].append(current_time)

limiter = InMemoryRateLimiter()

def rate_limit_dependency(max_requests: int = 60):
    """FastAPI dependency to rate limit specific sensitive endpoints like auth or sync."""
    def dependency(request: Request):
        client_ip = request.client.host if request.client else "127.0.0.1"
        endpoint = request.url.path
        key = f"{client_ip}:{endpoint}"
        limiter.check(key, max_requests=max_requests)
    return dependency
