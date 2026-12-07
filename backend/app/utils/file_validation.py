"""Secure validation and storage helpers for uploaded honey sample images."""

from io import BytesIO
from pathlib import Path
from typing import NamedTuple
from uuid import uuid4

from fastapi import HTTPException, UploadFile, status
from PIL import Image, UnidentifiedImageError

_ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png"}
_FORMAT_TO_CONTENT_TYPE = {
    "JPEG": ("image/jpeg", ".jpg"),
    "PNG": ("image/png", ".png"),
}


class ValidatedImage(NamedTuple):
    """Validated image payload ready to be written safely to disk."""

    content: bytes
    original_filename: str
    stored_filename: str
    content_type: str
    file_size_bytes: int
    width: int
    height: int


async def validate_uploaded_image(file: UploadFile, max_size_bytes: int) -> ValidatedImage:
    """Validate extension, byte size, and actual image headers for JPG/JPEG/PNG uploads."""
    if not file.filename:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file must include a filename.",
        )

    safe_original_name = Path(file.filename).name
    ext = Path(safe_original_name).suffix.lower()
    if ext not in _ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid image format. Only JPG, JPEG, and PNG files are accepted.",
        )

    content = await file.read()
    file_size = len(content)

    if file_size == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded image file is empty.",
        )

    if file_size > max_size_bytes:
        max_mb = max_size_bytes // (1024 * 1024)
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"Image exceeds maximum allowed size of {max_mb} MB.",
        )

    try:
        with Image.open(BytesIO(content)) as img:
            img.verify()
        with Image.open(BytesIO(content)) as img:
            img_format = (img.format or "").upper()
            width, height = img.size
    except (UnidentifiedImageError, OSError) as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is corrupted or not a valid JPG/PNG image.",
        ) from exc

    if img_format not in _FORMAT_TO_CONTENT_TYPE:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported image content format '{img_format}'. Only JPEG and PNG are allowed.",
        )

    canonical_content_type, canonical_ext = _FORMAT_TO_CONTENT_TYPE[img_format]
    # Preserve .jpeg if the user uploaded .jpeg and the actual bytes are JPEG
    final_ext = ".jpeg" if ext == ".jpeg" and img_format == "JPEG" else canonical_ext
    stored_filename = f"{uuid4().hex}{final_ext}"

    return ValidatedImage(
        content=content,
        original_filename=safe_original_name,
        stored_filename=stored_filename,
        content_type=canonical_content_type,
        file_size_bytes=file_size,
        width=width,
        height=height,
    )
