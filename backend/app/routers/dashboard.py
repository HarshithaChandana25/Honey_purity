"""Dashboard statistics and recent samples endpoints."""

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.schemas.dashboard import DashboardStatsResponse, RecentSamplesResponse
from app.services.dashboard_service import get_dashboard_stats, get_recent_samples
from app.utils.security import get_current_user

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])


@router.get(
    "/stats",
    response_model=DashboardStatsResponse,
    status_code=status.HTTP_200_OK,
    summary="Get dashboard summary statistics",
)
def dashboard_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> DashboardStatsResponse:
    """Return sample, image, screening, and risk distribution counts for the user."""
    return get_dashboard_stats(db, current_user.id)


@router.get(
    "/recent-samples",
    response_model=RecentSamplesResponse,
    status_code=status.HTTP_200_OK,
    summary="Get recently registered honey samples",
)
def recent_samples(
    limit: int = Query(default=10, ge=1, le=50),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> RecentSamplesResponse:
    """Return the most recently created honey samples for the user's dashboard."""
    return get_recent_samples(db, current_user.id, limit=limit)
