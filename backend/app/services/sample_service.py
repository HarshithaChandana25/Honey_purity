"""Business logic for honey sample CRUD and traceability records."""

from pathlib import Path

from fastapi import HTTPException, status
from sqlalchemy import or_
from sqlalchemy.orm import Session, selectinload

from app.config import get_settings
from app.models.honey_sample import HoneySample
from app.schemas.honey_sample import (
    DeleteSampleResponse,
    HoneySampleCreate,
    HoneySampleDetailResponse,
    HoneySampleListResponse,
    HoneySampleResponse,
    HoneySampleUpdate,
)
from app.schemas.sample_image import SampleImageResponse
from app.schemas.screening_result import RiskCategory, ScreeningResultResponse
from app.services.qr_service import delete_sample_qr_code, ensure_sample_qr_code
from app.utils.id_generator import generate_unique_sample_id


def _latest_risk(sample: HoneySample) -> RiskCategory | None:
    if not sample.screening_results:
        return None
    latest = sample.screening_results[0].risk_category
    if latest in ("Low", "Medium", "High"):
        return latest  # type: ignore[return-value]
    return None


def to_sample_response(sample: HoneySample) -> HoneySampleResponse:
    """Convert an ORM HoneySample into its API summary schema."""
    settings = get_settings()
    return HoneySampleResponse(
        sample_id=sample.sample_id,
        user_id=sample.user_id,
        honey_type=sample.honey_type,
        producer_name=sample.producer_name,
        producer_location=sample.producer_location,
        honey_source=sample.honey_source,
        harvest_date=sample.harvest_date,
        batch_number=sample.batch_number,
        collection_date=sample.collection_date,
        description=sample.description,
        status=sample.status,
        created_at=sample.created_at,
        updated_at=sample.updated_at,
        image_count=len(sample.images),
        screening_count=len(sample.screening_results),
        latest_risk_category=_latest_risk(sample),
        qr_code_url=f"/api/samples/{sample.sample_id}/qr",
        passport_url=settings.build_passport_url(sample.sample_id),
    )


def to_image_response(image) -> SampleImageResponse:
    """Convert a SampleImage ORM instance into its API response with static URL."""
    return SampleImageResponse(
        id=image.id,
        sample_id=image.sample_id,
        original_filename=image.original_filename,
        stored_filename=image.stored_filename,
        file_path=image.file_path,
        image_url=f"/uploads/{image.stored_filename}",
        content_type=image.content_type,
        file_size_bytes=image.file_size_bytes,
        width=image.width,
        height=image.height,
        uploaded_by=image.uploaded_by,
        uploaded_at=image.uploaded_at,
    )


def get_user_sample_or_404(
    db: Session,
    sample_id: str,
    user_id: int,
    *,
    load_relations: bool = False,
) -> HoneySample:
    """Fetch a honey sample owned by `user_id` or raise HTTP 404."""
    query = db.query(HoneySample)
    if load_relations:
        query = query.options(
            selectinload(HoneySample.images),
            selectinload(HoneySample.screening_results),
        )
    sample = query.filter(
        HoneySample.sample_id == sample_id,
        HoneySample.user_id == user_id,
    ).first()
    if sample is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Honey sample '{sample_id}' was not found.",
        )
    return sample


def create_sample(db: Session, user_id: int, payload: HoneySampleCreate) -> HoneySampleResponse:
    """Register a new honey sample with an auto-generated unique sample ID."""
    sample = HoneySample(
        sample_id=generate_unique_sample_id(db),
        user_id=user_id,
        honey_type=payload.honey_type.strip(),
        producer_name=payload.producer_name.strip(),
        producer_location=payload.producer_location.strip(),
        honey_source=payload.honey_source.strip(),
        harvest_date=payload.harvest_date,
        batch_number=payload.batch_number.strip(),
        collection_date=payload.collection_date,
        description=payload.description.strip() if payload.description else None,
        status="registered",
    )
    db.add(sample)
    db.commit()
    db.refresh(sample)
    ensure_sample_qr_code(sample.sample_id)
    return to_sample_response(sample)


def list_user_samples(
    db: Session,
    user_id: int,
    *,
    skip: int = 0,
    limit: int = 50,
    search: str | None = None,
    status_filter: str | None = None,
) -> HoneySampleListResponse:
    """Retrieve all honey samples registered by the authenticated user."""
    query = (
        db.query(HoneySample)
        .options(
            selectinload(HoneySample.images),
            selectinload(HoneySample.screening_results),
        )
        .filter(HoneySample.user_id == user_id)
    )

    if status_filter:
        query = query.filter(HoneySample.status == status_filter.strip())

    if search:
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                HoneySample.sample_id.ilike(term),
                HoneySample.honey_type.ilike(term),
                HoneySample.producer_name.ilike(term),
                HoneySample.batch_number.ilike(term),
                HoneySample.honey_source.ilike(term),
            )
        )

    total = query.count()
    items = (
        query.order_by(HoneySample.created_at.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )
    return HoneySampleListResponse(
        total=total,
        samples=[to_sample_response(item) for item in items],
    )


def get_sample_detail(db: Session, sample_id: str, user_id: int) -> HoneySampleDetailResponse:
    """Retrieve full details, images, and screening results for one honey sample."""
    sample = get_user_sample_or_404(db, sample_id, user_id, load_relations=True)
    summary = to_sample_response(sample)
    return HoneySampleDetailResponse(
        **summary.model_dump(),
        images=[to_image_response(img) for img in sample.images],
        screening_results=[
            ScreeningResultResponse.model_validate(res) for res in sample.screening_results
        ],
    )


def update_sample(
    db: Session,
    sample_id: str,
    user_id: int,
    payload: HoneySampleUpdate,
) -> HoneySampleResponse:
    """Update mutable traceability metadata for a user's honey sample."""
    sample = get_user_sample_or_404(db, sample_id, user_id, load_relations=True)
    updates = payload.model_dump(exclude_unset=True)

    new_harvest = updates.get("harvest_date", sample.harvest_date)
    new_collection = updates.get("collection_date", sample.collection_date)
    if new_collection < new_harvest:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="collection_date cannot be earlier than harvest_date.",
        )

    for field, value in updates.items():
        if isinstance(value, str):
            value = value.strip()
        setattr(sample, field, value)

    db.commit()
    db.refresh(sample)
    return to_sample_response(sample)


def delete_sample(db: Session, sample_id: str, user_id: int) -> DeleteSampleResponse:
    """Delete a honey sample, its database records, and any stored upload files."""
    sample = get_user_sample_or_404(db, sample_id, user_id, load_relations=True)
    file_paths = [Path(img.file_path) for img in sample.images]

    db.delete(sample)
    db.commit()

    for path in file_paths:
        try:
            if path.is_file():
                path.unlink()
        except OSError:
            # Database deletion already succeeded; ignore stale filesystem cleanup errors.
            pass

    delete_sample_qr_code(sample_id)

    return DeleteSampleResponse(
        message=f"Honey sample '{sample_id}' and its associated records were deleted.",
        sample_id=sample_id,
    )
