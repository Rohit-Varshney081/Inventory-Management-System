from __future__ import annotations


class AppException(Exception):
    """Base application exception mapped to HTTP responses."""

    def __init__(
        self,
        message: str,
        *,
        code: str = "app_error",
        status_code: int = 400,
        details: dict | None = None,
    ) -> None:
        super().__init__(message)
        self.message = message
        self.code = code
        self.status_code = status_code
        self.details = details or {}


class NotFoundError(AppException):
    def __init__(self, resource: str, identifier: str) -> None:
        super().__init__(
            f"{resource} not found: {identifier}",
            code="not_found",
            status_code=404,
            details={"resource": resource, "id": identifier},
        )


class ConflictError(AppException):
    def __init__(self, message: str, *, details: dict | None = None) -> None:
        super().__init__(message, code="conflict", status_code=409, details=details)


class DomainError(AppException):
    """Business rule violation."""

    def __init__(self, message: str, *, code: str = "domain_error", details: dict | None = None) -> None:
        super().__init__(message, code=code, status_code=422, details=details or {})


class InsufficientStockError(AppException):
    """Not enough product.quantity to fulfill the order (HTTP 400)."""

    def __init__(self, message: str, *, details: dict | None = None) -> None:
        super().__init__(message, code="insufficient_stock", status_code=400, details=details or {})
