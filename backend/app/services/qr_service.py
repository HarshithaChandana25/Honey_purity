"""QR code generation, storage, and cleanup for honey sample traceability."""

from io import BytesIO
from pathlib import Path

import qrcode
from PIL import Image, PngImagePlugin, UnidentifiedImageError
from qrcode.constants import ERROR_CORRECT_M

from app.config import get_settings


def get_qr_file_path(sample_id: str) -> Path:
    """Return the safe filesystem path for a sample's generated QR PNG image."""
    safe_id = Path(sample_id).name
    if safe_id != sample_id or not safe_id or safe_id in {".", ".."}:
        raise ValueError(f"Invalid sample_id for QR storage: {sample_id!r}")
    settings = get_settings()
    return settings.qr_code_path / f"{safe_id}.png"


def build_qr_image_bytes(passport_url: str) -> bytes:
    """Generate a high-contrast PNG QR code encoding only the public passport URL."""
    qr = qrcode.QRCode(
        version=None,
        error_correction=ERROR_CORRECT_M,
        box_size=10,
        border=4,
    )
    qr.add_data(passport_url)
    qr.make(fit=True)

    img = qr.make_image(fill_color="#1A1612", back_color="#FFFFFF").convert("RGB")
    metadata = PngImagePlugin.PngInfo()
    metadata.add_text("Passport-URL", passport_url)

    buffer = BytesIO()
    img.save(buffer, format="PNG", pnginfo=metadata)
    return buffer.getvalue()


def _read_embedded_passport_url(qr_path: Path) -> str | None:
    """Read the embedded Passport-URL PNG metadata tag if present."""
    try:
        with Image.open(qr_path) as img:
            value = img.info.get("Passport-URL")
            return str(value) if value is not None else None
    except (OSError, UnidentifiedImageError):
        return None


def ensure_sample_qr_code(sample_id: str, *, force_refresh: bool = False) -> tuple[Path, str]:
    """
    Ensure a PNG QR code exists on disk for `sample_id` and matches the current passport URL.

    Returns `(qr_file_path, passport_url)`.
    """
    settings = get_settings()
    passport_url = settings.build_passport_url(sample_id)
    qr_dir = settings.qr_code_path
    qr_dir.mkdir(parents=True, exist_ok=True)
    qr_path = get_qr_file_path(sample_id)

    if not force_refresh and qr_path.is_file():
        if _read_embedded_passport_url(qr_path) == passport_url:
            return qr_path, passport_url

    png_bytes = build_qr_image_bytes(passport_url)
    qr_path.write_bytes(png_bytes)
    return qr_path, passport_url


def delete_sample_qr_code(sample_id: str) -> None:
    """Remove the stored QR PNG file for a deleted sample if it exists."""
    try:
        qr_path = get_qr_file_path(sample_id)
        if qr_path.is_file():
            qr_path.unlink()
    except (OSError, ValueError):
        # Ignore cleanup failures so sample deletion completes cleanly.
        pass
