from collections import defaultdict, deque
import threading
import time
from typing import Deque, Dict

from fastapi import HTTPException, Request, status


class SlidingWindowRateLimiter:
    """Lightweight in-memory per-client sliding-window rate limiter."""

    def __init__(self, max_requests: int = 20, window_seconds: int = 60) -> None:
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self._hits: Dict[str, Deque[float]] = defaultdict(deque)
        self._lock = threading.Lock()

    def check(self, client_key: str) -> None:
        now = time.monotonic()
        cutoff = now - self.window_seconds
        with self._lock:
            bucket = self._hits[client_key]
            while bucket and bucket[0] <= cutoff:
                bucket.popleft()
            if len(bucket) >= self.max_requests:
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail=(
                        "Too many application generation requests. "
                        "Please wait a minute and try again."
                    ),
                )
            bucket.append(now)

    def reset(self) -> None:
        with self._lock:
            self._hits.clear()


generate_rate_limiter = SlidingWindowRateLimiter(max_requests=20, window_seconds=60)


def enforce_generate_rate_limit(request: Request) -> None:
    """FastAPI dependency enforcing rate limiting on /api/complaints/generate."""
    forwarded = request.headers.get("x-forwarded-for", "").split(",")[0].strip()
    client_ip = forwarded or (request.client.host if request.client else "unknown")
    generate_rate_limiter.check(client_ip)
