"""Business logic for uploading and listing honey sample images."""

from fastapi import UploadFile
from sqlalchemy.orm import Session

from app.config import get_settings
from app.models.sample_image import SampleImage
from app.schemas.sample_image import SampleImageResponse
from app.services.sample_service import get_user_sample_or_404, to_image_response
from app.utils.file_validation import validate_uploaded_image

settings = get_settings()


async def upload_sample_image(
    db: Session,
    sample_id: str,
    user_id: int,
    file: UploadFile,
) -> SampleImageResponse:
    """Validate, store on disk, and register a honey sample image in PostgreSQL."""
    sample = get_user_sample_or_404(db, sample_id, user_id)
    validated = await validate_uploaded_image(file, settings.max_image_size_bytes)

    upload_dir = settings.upload_path
    upload_dir.mkdir(parents=True, exist_ok=True)
    destination = upload_dir / validated.stored_filename
    destination.write_bytes(validated.content)

    image_record = SampleImage(
        sample_id=sample.sample_id,
        original_filename=validated.original_filename,
        stored_filename=validated.stored_filename,
        file_path=str(destination),
        content_type=validated.content_type,
        file_size_bytes=validated.file_size_bytes,
        width=validated.width,
        height=validated.height,
        uploaded_by=user_id,
    )
    db.add(image_record)

    if sample.status == "registered":
        sample.status = "image_uploaded"

    db.commit()
    db.refresh(image_record)
    return to_image_response(image_record)


def list_sample_images(db: Session, sample_id: str, user_id: int) -> list[SampleImageResponse]:
    """Return all uploaded images associated with a honey sample."""
    sample = get_user_sample_or_404(db, sample_id, user_id, load_relations=True)
    return [to_image_response(img) for img in sample.images]
