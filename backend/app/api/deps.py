"""Application error types and dependency helpers."""

from __future__ import annotations

from typing import Optional

from fastapi import Request


class ApiError(Exception):
    """Domain/API exception serialized in the documented error envelope."""

    def __init__(
        self,
        status_code: int,
        code: str,
        message: str,
        request_id: Optional[str] = None,
    ) -> None:
        super().__init__(message)
        self.status_code = status_code
        self.code = code
        self.message = message
        self.request_id = request_id


def get_container(request: Request):
    """Return the application service container from app.state."""
    return request.app.state.container
