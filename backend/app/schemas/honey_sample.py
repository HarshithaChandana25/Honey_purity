"""Pydantic schemas for honey sample registration, updates, and retrieval."""

from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, Field, model_validator

from app.schemas.sample_image import SampleImageResponse
from app.schemas.screening_result import RiskCategory, ScreeningResultResponse


class HoneySampleCreate(BaseModel):
    """Payload to register a new honey sample."""

    honey_type: str = Field(..., min_length=2, max_length=100, examples=["Wildflower Raw Honey"])
    producer_name: str = Field(..., min_length=2, max_length=150, examples=["Green Valley Apiaries"])
    producer_location: str = Field(..., min_length=2, max_length=200, examples=["Coorg, Karnataka"])
    honey_source: str = Field(..., min_length=2, max_length=150, examples=["Coffee Blossom Flora"])
    harvest_date: date = Field(..., examples=["2026-10-15"])
    batch_number: str = Field(..., min_length=1, max_length=100, examples=["BATCH-2026-104"])
    collection_date: date = Field(..., examples=["2026-10-20"])
    description: str | None = Field(
        default=None,
        max_length=2000,
        examples=["Unfiltered amber honey collected from apiary lot #4."],
    )

    @model_validator(mode="after")
    def validate_dates(self) -> "HoneySampleCreate":
        if self.collection_date < self.harvest_date:
            raise ValueError("collection_date cannot be earlier than harvest_date.")
        return self


class HoneySampleUpdate(BaseModel):
    """Partial update payload for an existing honey sample."""

    honey_type: str | None = Field(default=None, min_length=2, max_length=100)
    producer_name: str | None = Field(default=None, min_length=2, max_length=150)
    producer_location: str | None = Field(default=None, min_length=2, max_length=200)
    honey_source: str | None = Field(default=None, min_length=2, max_length=150)
    harvest_date: date | None = None
    batch_number: str | None = Field(default=None, min_length=1, max_length=100)
    collection_date: date | None = None
    description: str | None = Field(default=None, max_length=2000)


class HoneySampleResponse(BaseModel):
    """Summary representation of a honey sample."""

    sample_id: str
    user_id: int
    honey_type: str
    producer_name: str
    producer_location: str
    honey_source: str
    harvest_date: date
    batch_number: str
    collection_date: date
    description: str | None
    status: str
    created_at: datetime
    updated_at: datetime
    image_count: int = 0
    screening_count: int = 0
    latest_risk_category: RiskCategory | None = None
    qr_code_url: str | None = None
    passport_url: str | None = None

    model_config = ConfigDict(from_attributes=True)


class HoneySampleListResponse(BaseModel):
    """Paginated list of honey samples belonging to the authenticated user."""

    total: int
    samples: list[HoneySampleResponse]


class HoneySampleDetailResponse(HoneySampleResponse):
    """Full sample record including uploaded images and screening history."""

    images: list[SampleImageResponse] = []
    screening_results: list[ScreeningResultResponse] = []


class DeleteSampleResponse(BaseModel):
    """Confirmation payload after deleting a sample."""

    message: str
    sample_id: str
