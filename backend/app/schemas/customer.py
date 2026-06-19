from __future__ import annotations

import re
import uuid

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

from app.schemas.common import ORMModel

# E.164-style: optional +, then digits; allow common separators in input, strip to validate digit count 7–15.
_PHONE_DIGITS = re.compile(r"^\+?\d{7,15}$")


class CustomerCreate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    name: str = Field(..., min_length=1, max_length=255)
    email: EmailStr | None = None
    phone: str | None = Field(default=None, max_length=64)

    @field_validator("email", mode="before")
    @classmethod
    def empty_email_to_none(cls, v: object) -> object:
        if v == "":
            return None
        return v

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v: str | None) -> str | None:
        if v is None or v == "":
            return None
        digits = re.sub(r"[\s().\-]", "", v)
        if not _PHONE_DIGITS.match(digits):
            raise ValueError(
                "Phone must be 7–15 digits, optional leading + (e.g. +1 555 123 4567 or 5551234567)"
            )
        return v


class CustomerRead(ORMModel):
    id: uuid.UUID
    name: str
    email: str | None
    phone: str | None
