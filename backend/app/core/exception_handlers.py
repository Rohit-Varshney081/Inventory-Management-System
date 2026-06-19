"""Centralized HTTP exception handlers."""

from __future__ import annotations

import logging

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from sqlalchemy.exc import IntegrityError

from app.exceptions.domain import AppException

logger = logging.getLogger(__name__)


def register_exception_handlers(app: FastAPI) -> None:
    @app.exception_handler(AppException)
    async def app_exception_handler(request: Request, exc: AppException) -> JSONResponse:
        rid = getattr(request.state, "request_id", None)
        return JSONResponse(
            status_code=exc.status_code,
            content={
                "error": exc.__class__.__name__,
                "code": exc.code,
                "message": exc.message,
                "details": exc.details,
                "request_id": rid,
            },
        )

    @app.exception_handler(RequestValidationError)
    async def validation_exception_handler(request: Request, exc: RequestValidationError) -> JSONResponse:
        rid = getattr(request.state, "request_id", None)
        return JSONResponse(
            status_code=422,
            content={
                "error": "RequestValidationError",
                "code": "validation_error",
                "message": "Request validation failed",
                "details": {"errors": exc.errors()},
                "request_id": rid,
            },
        )

    @app.exception_handler(IntegrityError)
    async def integrity_handler(request: Request, exc: IntegrityError) -> JSONResponse:
        logger.warning("Unhandled integrity error: %s", exc)
        rid = getattr(request.state, "request_id", None)
        return JSONResponse(
            status_code=409,
            content={
                "error": "IntegrityError",
                "code": "integrity_error",
                "message": "Database constraint violation",
                "details": {},
                "request_id": rid,
            },
        )

    @app.exception_handler(Exception)
    async def unhandled_exception_handler(request: Request, exc: Exception) -> JSONResponse:
        logger.exception("Unhandled error: %s", exc)
        rid = getattr(request.state, "request_id", None)
        return JSONResponse(
            status_code=500,
            content={
                "error": "InternalServerError",
                "code": "internal_error",
                "message": "An unexpected error occurred",
                "details": {},
                "request_id": rid,
            },
        )
