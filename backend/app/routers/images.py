"""Multipart image upload and retrieval endpoints for honey samples."""

from fastapi import APIRouter, Depends, File, UploadFile, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.schemas.sample_image import SampleImageResponse
from app.services.image_service import list_sample_images, upload_sample_image
from app.utils.security import get_current_user

router = APIRouter(prefix="/api/samples", tags=["Sample Images"])


@router.post(
    "/{sample_id}/upload",
    response_model=SampleImageResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Upload an image for a honey sample",
)
async def upload_image(
    sample_id: str,
    file: UploadFile = File(..., description="Honey sample image (JPG, JPEG, or PNG)"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> SampleImageResponse:
    """Validate and store a honey sample image, linking it to `sample_id`."""
    return await upload_sample_image(db, sample_id, current_user.id, file)


@router.get(
    "/{sample_id}/images",
    response_model=list[SampleImageResponse],
    status_code=status.HTTP_200_OK,
    summary="List images uploaded for a honey sample",
)
def get_images(
    sample_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[SampleImageResponse]:
    """Retrieve all images linked to the specified honey sample."""
    return list_sample_images(db, sample_id, current_user.id)
