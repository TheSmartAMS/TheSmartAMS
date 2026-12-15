"""In-memory sliding-window rate limiter with bounded bucket eviction for single-worker FastAPI."""

from collections import defaultdict, deque
import math
from threading import Lock
import time


class SlidingWindowRateLimiter:
    """Thread-safe sliding-window request rate limiter keyed by (client_key, bucket).

    Enforces per-process sliding windows with automatic stale-key eviction so memory
    stays bounded. For multi-worker deployments behind Nginx, complement with Nginx
    ingress `limit_req_zone` (configured in `deploy/nginx.conf`) or Redis for multi-node HA.
    """

    def __init__(self, max_buckets: int = 10000) -> None:
        self._lock = Lock()
        self._max_buckets = max_buckets
        self._hits: dict[tuple[str, str], deque[float]] = defaultdict(deque)

    def check(self, client_key: str, bucket: str, max_requests: int, window_seconds: int) -> tuple[bool, int]:
        """Return (allowed, retry_after_seconds)."""
        now = time.monotonic()
        cutoff = now - max(1, window_seconds)
        key = (client_key, bucket)
        with self._lock:
            if key not in self._hits and len(self._hits) >= self._max_buckets:
                stale = [k for k, dq in self._hits.items() if not dq or dq[-1] <= cutoff]
                for k in stale:
                    del self._hits[k]
                if len(self._hits) >= self._max_buckets:
                    oldest_key = min(self._hits, key=lambda k: self._hits[k][-1] if self._hits[k] else 0.0)
                    del self._hits[oldest_key]

            q = self._hits[key]
            while q and q[0] <= cutoff:
                q.popleft()
            if len(q) >= max_requests:
                retry_after = max(1, math.ceil(q[0] + window_seconds - now))
                return False, retry_after
            q.append(now)
            return True, 0

    def reset(self) -> None:
        with self._lock:
            self._hits.clear()


rate_limiter = SlidingWindowRateLimiter()
