"""Customer Pydantic schema tests."""

from __future__ import annotations

import pytest
from pydantic import ValidationError

from app.schemas.customer import CustomerCreate


def test_phone_rejects_invalid() -> None:
    with pytest.raises(ValidationError):
        CustomerCreate(name="A", phone="abc")


def test_phone_accepts_formatted() -> None:
    c = CustomerCreate(name="A", phone="+1 (555) 123-4567")
    assert c.phone == "+1 (555) 123-4567"


def test_phone_accepts_digits_only() -> None:
    c = CustomerCreate(name="A", phone="5551234567")
    assert c.phone == "5551234567"


def test_email_invalid() -> None:
    with pytest.raises(ValidationError):
        CustomerCreate(name="A", email="not-an-email")


def test_email_empty_string_becomes_none() -> None:
    c = CustomerCreate(name="A", email="")
    assert c.email is None
