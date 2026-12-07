"""Business logic for dashboard statistics and recent sample summaries."""

from sqlalchemy.orm import Session, selectinload

from app.models.honey_sample import HoneySample
from app.schemas.dashboard import (
    DashboardStatsResponse,
    RecentSampleItem,
    RecentSamplesResponse,
    RiskDistribution,
)
from app.services.sample_service import _latest_risk


def get_dashboard_stats(db: Session, user_id: int) -> DashboardStatsResponse:
    """Compute sample, image, screening, and risk distribution metrics for a user."""
    samples = (
        db.query(HoneySample)
        .options(
            selectinload(HoneySample.images),
            selectinload(HoneySample.screening_results),
        )
        .filter(HoneySample.user_id == user_id)
        .all()
    )

    registered_only = 0
    image_uploaded = 0
    screened = 0
    total_images = 0
    total_screenings = 0
    risk_counts = {"Low": 0, "Medium": 0, "High": 0, "unassessed": 0}

    for sample in samples:
        if sample.status == "registered":
            registered_only += 1
        elif sample.status == "image_uploaded":
            image_uploaded += 1
        elif sample.status == "screened":
            screened += 1

        total_images += len(sample.images)
        total_screenings += len(sample.screening_results)

        if sample.screening_results:
            latest_risk = sample.screening_results[0].risk_category
            if latest_risk in ("Low", "Medium", "High"):
                risk_counts[latest_risk] += 1
            else:
                risk_counts["unassessed"] += 1

    return DashboardStatsResponse(
        total_samples=len(samples),
        registered_only_samples=registered_only,
        image_uploaded_samples=image_uploaded,
        screened_samples=screened,
        total_images=total_images,
        total_screenings=total_screenings,
        risk_distribution=RiskDistribution(
            low=risk_counts["Low"],
            medium=risk_counts["Medium"],
            high=risk_counts["High"],
            unassessed_placeholder=risk_counts["unassessed"],
        ),
    )


def get_recent_samples(db: Session, user_id: int, limit: int = 10) -> RecentSamplesResponse:
    """Return the most recently created honey samples for the authenticated user."""
    samples = (
        db.query(HoneySample)
        .options(
            selectinload(HoneySample.images),
            selectinload(HoneySample.screening_results),
        )
        .filter(HoneySample.user_id == user_id)
        .order_by(HoneySample.created_at.desc())
        .limit(limit)
        .all()
    )

    items = [
        RecentSampleItem(
            sample_id=s.sample_id,
            honey_type=s.honey_type,
            producer_name=s.producer_name,
            batch_number=s.batch_number,
            status=s.status,
            created_at=s.created_at,
            image_count=len(s.images),
            latest_risk_category=_latest_risk(s),
        )
        for s in samples
    ]
    return RecentSamplesResponse(count=len(items), samples=items)
