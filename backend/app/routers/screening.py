"""AI screening execution and screening history endpoints."""

from fastapi import APIRouter, Body, Depends, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.schemas.screening_result import (
    ScreeningHistoryResponse,
    ScreeningRequest,
    ScreeningResultResponse,
)
from app.services.screening_service import get_sample_screening_history, run_sample_screening
from app.utils.security import get_current_user

router = APIRouter(prefix="/api/samples", tags=["AI Screening"])


@router.post(
    "/{sample_id}/screen",
    response_model=ScreeningResultResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Run AI screening on a honey sample",
)
def screen_sample(
    sample_id: str,
    payload: ScreeningRequest | None = Body(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ScreeningResultResponse:
    """Trigger OpenCV + ML quality screening for a sample image and save results."""
    return run_sample_screening(db, sample_id, current_user.id, payload)


@router.get(
    "/{sample_id}/results",
    response_model=ScreeningHistoryResponse,
    status_code=status.HTTP_200_OK,
    summary="Get screening history for a honey sample",
)
def get_screening_results(
    sample_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ScreeningHistoryResponse:
    """Retrieve all persisted AI screening results for the specified honey sample."""
    return get_sample_screening_history(db, sample_id, current_user.id)
