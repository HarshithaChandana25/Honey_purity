"""Pydantic schemas for dashboard summary statistics and recent samples."""

from datetime import datetime

from pydantic import BaseModel

from app.schemas.screening_result import RiskCategory


class RiskDistribution(BaseModel):
    """Breakdown of latest screening risk categories across user samples."""

    low: int
    medium: int
    high: int
    unassessed_placeholder: int


class DashboardStatsResponse(BaseModel):
    """Aggregated metrics for the authenticated user's honey screening dashboard."""

    total_samples: int
    registered_only_samples: int
    image_uploaded_samples: int
    screened_samples: int
    total_images: int
    total_screenings: int
    risk_distribution: RiskDistribution


class RecentSampleItem(BaseModel):
    """Compact sample row for dashboard recent-samples table."""

    sample_id: str
    honey_type: str
    producer_name: str
    batch_number: str
    status: str
    created_at: datetime
    image_count: int
    latest_risk_category: RiskCategory | None = None


class RecentSamplesResponse(BaseModel):
    """Response wrapper for recent samples list."""

    count: int
    samples: list[RecentSampleItem]
