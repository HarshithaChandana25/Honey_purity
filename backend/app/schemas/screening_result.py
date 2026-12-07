"""Pydantic schemas for AI/ML honey quality screening results."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

RiskCategory = Literal["Low", "Medium", "High"]


class ScreeningRequest(BaseModel):
    """Optional parameters when triggering AI screening for a sample."""

    image_id: int | None = Field(
        default=None,
        description="Specific uploaded image ID to screen. Defaults to the latest uploaded image.",
    )
    notes: str | None = Field(
        default=None,
        max_length=1000,
        description="Optional analyst notes recorded alongside the screening.",
    )


class AIScreeningPayload(BaseModel):
    """Structured output contract returned by Member 2's AI/ML screening module."""

    risk_category: RiskCategory | None = Field(
        default=None,
        description="Predicted adulteration/quality risk: Low, Medium, High, or null in placeholder mode.",
    )
    prediction_confidence: float | None = Field(
        default=None,
        ge=0.0,
        le=1.0,
        description="Model confidence score between 0.0 and 1.0, or null in placeholder mode.",
    )
    colour_analysis: str
    texture_analysis: str
    clarity_analysis: str
    crystallization_observations: str
    bubble_observations: str
    is_placeholder: bool = True
    model_version: str = "placeholder-v1.0"


class ScreeningResultResponse(BaseModel):
    """Persisted screening result returned by screening endpoints."""

    id: int
    sample_id: str
    image_id: int | None
    user_id: int | None
    risk_category: RiskCategory | None
    prediction_confidence: float | None
    colour_analysis: str
    texture_analysis: str
    clarity_analysis: str
    crystallization_observations: str
    bubble_observations: str
    is_placeholder: bool
    model_version: str
    notes: str | None
    screened_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ScreeningHistoryResponse(BaseModel):
    """All screening results recorded for a specific honey sample."""

    sample_id: str
    total_screenings: int
    results: list[ScreeningResultResponse]
