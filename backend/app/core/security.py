from __future__ import annotations

import json
import logging
import threading
import time
from collections import deque
from uuid import uuid4

from starlette.types import ASGIApp, Message, Receive, Scope, Send

from app.core.logging import request_id_context
from app.schemas.common import APIError, ErrorResponse

logger = logging.getLogger("digijockyes.backend")


class RequestTooLargeError(Exception):
    pass


class SlidingWindowRateLimiter:
    """Small single-process guard; production limits must also run at the ingress."""

    def __init__(
        self, max_requests: int, window_seconds: int = 60, max_clients: int = 4096
    ):
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self.max_clients = max_clients
        self._requests: dict[str, deque[float]] = {}
        self._lock = threading.Lock()

    def allow(self, key: str, now: float | None = None) -> tuple[bool, int]:
        current = time.monotonic() if now is None else now
        cutoff = current - self.window_seconds
        with self._lock:
            requests = self._requests.get(key)
            if requests is None:
                if len(self._requests) >= self.max_clients:
                    self._prune(cutoff)
                if len(self._requests) >= self.max_clients:
                    return False, self.window_seconds
                requests = self._requests.setdefault(key, deque())
            while requests and requests[0] <= cutoff:
                requests.popleft()
            if len(requests) >= self.max_requests:
                return False, max(1, int(self.window_seconds - (current - requests[0])))
            requests.append(current)
            return True, 0

    def _prune(self, cutoff: float) -> None:
        expired = [
            key
            for key, items in self._requests.items()
            if not items or items[-1] <= cutoff
        ]
        for key in expired:
            self._requests.pop(key, None)


class RequestSafetyMiddleware:
    """Adds a server-generated request ID, request limits, and safe error envelopes."""

    def __init__(
        self,
        app: ASGIApp,
        *,
        max_body_bytes: int,
        rate_limit_requests_per_minute: int,
    ) -> None:
        self.app = app
        self.max_body_bytes = max_body_bytes
        self.rate_limiter = SlidingWindowRateLimiter(rate_limit_requests_per_minute)

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        request_id = str(uuid4())
        scope.setdefault("state", {})["request_id"] = request_id
        context_token = request_id_context.set(request_id)
        response_started = False

        async def send_with_request_id(message: Message) -> None:
            nonlocal response_started
            if message["type"] == "http.response.start":
                response_started = True
                headers = [
                    (key, value)
                    for key, value in message.get("headers", [])
                    if key.lower() != b"x-request-id"
                ]
                headers.append((b"x-request-id", request_id.encode("ascii")))
                message["headers"] = headers
            await send(message)

        async def reject(
            status_code: int, code: str, message: str, retry_after: int | None = None
        ) -> None:
            error = ErrorResponse(
                error=APIError(code=code, message=message),
                request_id=request_id,
            )
            headers = [(b"content-type", b"application/json")]
            if retry_after is not None:
                headers.append((b"retry-after", str(retry_after).encode("ascii")))
            await send_with_request_id(
                {
                    "type": "http.response.start",
                    "status": status_code,
                    "headers": headers,
                }
            )
            await send_with_request_id(
                {
                    "type": "http.response.body",
                    "body": json.dumps(
                        error.model_dump(mode="json"), separators=(",", ":")
                    ).encode("utf-8"),
                }
            )

        headers = {key.lower(): value for key, value in scope.get("headers", [])}
        content_length = headers.get(b"content-length")
        if content_length is not None:
            try:
                declared_size = int(content_length)
            except ValueError:
                await reject(
                    400,
                    "invalid_content_length",
                    "The request content length is invalid.",
                )
                request_id_context.reset(context_token)
                return
            if declared_size < 0:
                await reject(
                    400,
                    "invalid_content_length",
                    "The request content length is invalid.",
                )
                request_id_context.reset(context_token)
                return
            if declared_size > self.max_body_bytes:
                await reject(
                    413,
                    "request_too_large",
                    "The request body exceeds the allowed size.",
                )
                request_id_context.reset(context_token)
                return

        client = scope.get("client")
        client_key = str(client[0]) if client else "unknown"
        allowed, retry_after = self.rate_limiter.allow(client_key)
        if not allowed:
            await reject(
                429,
                "rate_limit_exceeded",
                "Too many requests. Please retry later.",
                retry_after,
            )
            request_id_context.reset(context_token)
            return

        bytes_received = 0

        async def receive_with_limit() -> Message:
            nonlocal bytes_received
            message = await receive()
            if message["type"] == "http.request":
                bytes_received += len(message.get("body", b""))
                if bytes_received > self.max_body_bytes:
                    raise RequestTooLargeError
            return message

        try:
            await self.app(scope, receive_with_limit, send_with_request_id)
        except RequestTooLargeError:
            if not response_started:
                await reject(
                    413,
                    "request_too_large",
                    "The request body exceeds the allowed size.",
                )
        except Exception:
            logger.error(
                "request_failed", extra={"event": "request_failed", "status_code": 500}
            )
            if not response_started:
                await reject(
                    500, "internal_error", "An unexpected server error occurred."
                )
            else:
                raise
        finally:
            request_id_context.reset(context_token)
