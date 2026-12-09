from __future__ import annotations

import hashlib
import time
from collections import defaultdict, deque
from typing import Deque, Dict

from fastapi import Request
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import JSONResponse

from app.core.config import get_settings


class RateLimitMiddleware(BaseHTTPMiddleware):
    """Simple per-IP sliding window rate limiter for API protection."""

    def __init__(self, app):
        super().__init__(app)
        self._hits: Dict[str, Deque[float]] = defaultdict(deque)

    @staticmethod
    def _client_key(request: Request, settings) -> str:
        """Key per signed-in session when possible (the web app proxies every user through one IP),
        otherwise by the originating client IP."""
        token = request.cookies.get(settings.session_cookie_name) or request.headers.get("authorization", "")
        if token:
            return "s:" + hashlib.sha256(token.encode("utf-8")).hexdigest()[:24]
        forwarded = request.headers.get("x-forwarded-for", "")
        ip = forwarded.split(",")[0].strip() if forwarded else (request.client.host if request.client else "unknown")
        return "ip:" + ip

    async def dispatch(self, request: Request, call_next):
        if request.url.path in ("/health", "/api/health", "/docs", "/openapi.json") or request.method == "OPTIONS":
            return await call_next(request)

        settings = get_settings()
        limit = settings.rate_limit_requests_per_minute
        now = time.monotonic()
        window = 60.0

        bucket = self._hits[self._client_key(request, settings)]
        while bucket and now - bucket[0] > window:
            bucket.popleft()

        if len(bucket) >= limit:
            return JSONResponse(
                status_code=429,
                content={
                    "detail": "Rate limit exceeded. Please wait before sending additional requests."
                },
            )

        bucket.append(now)
        if len(self._hits) > 10_000:  # bound memory: drop idle buckets
            for key in [k for k, b in self._hits.items() if not b or now - b[-1] > window]:
                self._hits.pop(key, None)
        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        return response
