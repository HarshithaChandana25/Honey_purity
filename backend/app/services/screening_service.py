"""Business logic for executing AI screening and retrieving screening history."""

from pathlib import Path

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.sample_image import SampleImage
from app.models.screening_result import ScreeningResult
from app.schemas.screening_result import (
    ScreeningHistoryResponse,
    ScreeningRequest,
    ScreeningResultResponse,
)
from app.services.ai_integration import analyze_sample_image
from app.services.sample_service import get_user_sample_or_404


def _resolve_target_image(
    db: Session,
    sample_id: str,
    requested_image_id: int | None,
) -> SampleImage:
    query = db.query(SampleImage).filter(SampleImage.sample_id == sample_id)
    if requested_image_id is not None:
        image = query.filter(SampleImage.id == requested_image_id).first()
        if image is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Image ID {requested_image_id} was not found for sample '{sample_id}'.",
            )
        return image

    latest_image = query.order_by(SampleImage.uploaded_at.desc(), SampleImage.id.desc()).first()
    if latest_image is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                f"No images have been uploaded for sample '{sample_id}'. "
                "Upload an image before running screening."
            ),
        )
    return latest_image


def run_sample_screening(
    db: Session,
    sample_id: str,
    user_id: int,
    payload: ScreeningRequest | None = None,
) -> ScreeningResultResponse:
    """Run AI screening on a sample's uploaded image and persist the result."""
    sample = get_user_sample_or_404(db, sample_id, user_id)
    request_data = payload or ScreeningRequest()
    target_image = _resolve_target_image(db, sample.sample_id, request_data.image_id)

    sample_context = {
        "sample_id": sample.sample_id,
        "honey_type": sample.honey_type,
        "honey_source": sample.honey_source,
        "batch_number": sample.batch_number,
        "image_id": target_image.id,
    }
    prediction = analyze_sample_image(Path(target_image.file_path), sample_context=sample_context)

    result = ScreeningResult(
        sample_id=sample.sample_id,
        image_id=target_image.id,
        user_id=user_id,
        risk_category=prediction.risk_category,
        prediction_confidence=prediction.prediction_confidence,
        colour_analysis=prediction.colour_analysis,
        texture_analysis=prediction.texture_analysis,
        clarity_analysis=prediction.clarity_analysis,
        crystallization_observations=prediction.crystallization_observations,
        bubble_observations=prediction.bubble_observations,
        is_placeholder=prediction.is_placeholder,
        model_version=prediction.model_version,
        notes=request_data.notes.strip() if request_data.notes else None,
    )
    db.add(result)
    sample.status = "screened"

    db.commit()
    db.refresh(result)
    return ScreeningResultResponse.model_validate(result)


def get_sample_screening_history(
    db: Session,
    sample_id: str,
    user_id: int,
) -> ScreeningHistoryResponse:
    """Retrieve all screening results for a given honey sample owned by the user."""
    sample = get_user_sample_or_404(db, sample_id, user_id, load_relations=True)
    results = [ScreeningResultResponse.model_validate(r) for r in sample.screening_results]
    return ScreeningHistoryResponse(
        sample_id=sample.sample_id,
        total_screenings=len(results),
        results=results,
    )
