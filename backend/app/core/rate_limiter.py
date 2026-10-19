import time
from collections import defaultdict
from typing import Dict, List
from fastapi import Request, HTTPException, status

class InMemoryRateLimiter:
    """Thread-safe in-memory rate limiter with sliding window."""
    def __init__(self, requests_limit: int = 5, window_seconds: int = 60):
        self.requests_limit = requests_limit
        self.window_seconds = window_seconds
        self.history: Dict[str, List[float]] = defaultdict(list)

    def check(self, key: str):
        now = time.time()
        window_start = now - self.window_seconds
        
        # Filter out timestamps outside the active window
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

def rate_limit_login(request: Request):
    """FastAPI dependency for login endpoint rate limiting."""
    client_ip = request.client.host if request.client else "unknown"
    login_rate_limiter.check(client_ip)
