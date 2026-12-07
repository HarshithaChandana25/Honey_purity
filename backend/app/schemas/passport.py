"""Pydantic schemas for the public, read-only Digital Honey Passport."""

from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel

from app.schemas.screening_result import RiskCategory

ScreeningState = Literal["pending", "placeholder", "completed"]


class PublicScreeningObservations(BaseModel):
    """Sanitized visual screening observations exposed on a Digital Honey Passport."""

    colour_analysis: str
    texture_analysis: str
    clarity_analysis: str
    crystallization_observations: str
    bubble_observations: str


class PublicScreeningSummary(BaseModel):
    """Latest screening summary safe for unauthenticated public passport viewing."""

    screening_state: ScreeningState
    status_label: str
    is_screened: bool
    is_placeholder: bool
    risk_category: RiskCategory | None = None
    prediction_confidence: float | None = None
    model_version: str | None = None
    screened_at: datetime | None = None
    observations: PublicScreeningObservations | None = None
    disclaimer: str


class PublicPassportResponse(BaseModel):
    """Public, read-only traceability and screening passport for a honey sample."""

    title: str = "Digital Honey Passport"
    brand: str = "HoneyLens"
    sample_id: str
    batch_number: str
    producer_name: str
    producer_location: str
    honey_type: str
    honey_source: str
    harvest_date: date
    collection_date: date
    registration_date: datetime
    status: str
    screening_status: str
    latest_risk_category: RiskCategory | None = None
    latest_screening_date: datetime | None = None
    description: str | None = None
    screening: PublicScreeningSummary
    disclaimer: str
