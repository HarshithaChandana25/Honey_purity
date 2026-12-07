"""Pydantic schemas for uploaded honey sample images."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict


class SampleImageResponse(BaseModel):
    """Metadata and URL for an uploaded honey sample image."""

    id: int
    sample_id: str
    original_filename: str
    stored_filename: str
    file_path: str
    image_url: str
    content_type: str
    file_size_bytes: int
    width: int | None
    height: int | None
    uploaded_by: int | None
    uploaded_at: datetime

    model_config = ConfigDict(from_attributes=True)
