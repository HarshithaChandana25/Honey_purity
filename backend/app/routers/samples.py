"""Honey sample registration, retrieval, update, and deletion endpoints."""

from fastapi import APIRouter, Depends, Query, Response, status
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
from app.services.qr_service import ensure_sample_qr_code
from app.services.sample_service import (
    create_sample,
    delete_sample,
    get_sample_detail,
    get_user_sample_or_404,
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


@router.get(
    "/{sample_id}/qr",
    status_code=status.HTTP_200_OK,
    summary="Retrieve QR code image for a honey sample",
    responses={
        200: {
            "description": "PNG QR code image encoding the public Digital Honey Passport URL.",
            "content": {"image/png": {}},
        }
    },
)
def get_honey_sample_qr(
    sample_id: str,
    download: bool = Query(default=False, description="Download QR image as attachment"),
    refresh: bool = Query(default=False, description="Regenerate QR image with current configuration"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Response:
    """Retrieve the PNG QR code for an authenticated sample owner."""
    sample = get_user_sample_or_404(db, sample_id, current_user.id)
    qr_path, _ = ensure_sample_qr_code(sample.sample_id, force_refresh=refresh)
    disposition = "attachment" if download else "inline"
    return Response(
        content=qr_path.read_bytes(),
        media_type="image/png",
        headers={
            "Content-Disposition": f'{disposition}; filename="{sample.sample_id}_qr.png"',
            "Cache-Control": "no-store",
        },
    )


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
