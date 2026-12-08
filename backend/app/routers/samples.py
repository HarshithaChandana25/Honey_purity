"""Honey sample registration, retrieval, update, and deletion endpoints."""

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.schemas.honey_sample import (
    DeleteSampleResponse,
    HoneySampleCreate,
    HoneySampleDetailResponse,
    HoneySampleListResponse,
    HoneySampleResponse,
    HoneySampleUpdate,
)
from app.services.sample_service import (
    create_sample,
    delete_sample,
    get_sample_detail,
    list_user_samples,
    update_sample,
)
from app.utils.security import get_current_user

router = APIRouter(prefix="/api/samples", tags=["Honey Samples"])


@router.post(
    "",
    response_model=HoneySampleResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Register a new honey sample",
)
def create_honey_sample(
    payload: HoneySampleCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> HoneySampleResponse:
    """Register a honey sample and generate a unique traceable sample ID."""
    return create_sample(db, current_user.id, payload)


@router.get(
    "",
    response_model=HoneySampleListResponse,
    status_code=status.HTTP_200_OK,
    summary="List all honey samples for the current user",
)
def get_honey_samples(
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=50, ge=1, le=200),
    search: str | None = Query(default=None, description="Search by sample ID, honey type, producer, or batch"),
    status_filter: str | None = Query(default=None, alias="status"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> HoneySampleListResponse:
    """Retrieve all honey samples registered by the authenticated user."""
    return list_user_samples(
        db,
        current_user.id,
        skip=skip,
        limit=limit,
        search=search,
        status_filter=status_filter,
    )


@router.get(
    "/{sample_id}",
    response_model=HoneySampleDetailResponse,
    status_code=status.HTTP_200_OK,
    summary="Get full details of a honey sample",
)
def get_honey_sample(
    sample_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> HoneySampleDetailResponse:
    """Retrieve a honey sample along with its uploaded images and screening results."""
    return get_sample_detail(db, sample_id, current_user.id)


@router.put(
    "/{sample_id}",
    response_model=HoneySampleResponse,
    status_code=status.HTTP_200_OK,
    summary="Update a registered honey sample",
)
def update_honey_sample(
    sample_id: str,
    payload: HoneySampleUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> HoneySampleResponse:
    """Update traceability metadata for a honey sample owned by the current user."""
    return update_sample(db, sample_id, current_user.id, payload)


@router.delete(
    "/{sample_id}",
    response_model=DeleteSampleResponse,
    status_code=status.HTTP_200_OK,
    summary="Delete a honey sample",
)
def delete_honey_sample(
    sample_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> DeleteSampleResponse:
    """Delete a honey sample, its image files, and associated screening records."""
    return delete_sample(db, sample_id, current_user.id)
