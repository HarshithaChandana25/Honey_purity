"""Public Digital Honey Passport endpoints (unauthenticated, read-only)."""

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import HTMLResponse
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.passport import PublicPassportResponse
from app.services.passport_service import (
    get_public_passport,
    render_passport_not_found_html,
    render_public_passport_html,
)

router = APIRouter(tags=["Digital Honey Passport"])


@router.get(
    "/api/public/passports/{sample_id}",
    response_model=PublicPassportResponse,
    status_code=status.HTTP_200_OK,
    summary="Retrieve public read-only Digital Honey Passport details",
)
def read_public_passport(
    sample_id: str,
    db: Session = Depends(get_db),
) -> PublicPassportResponse:
    """Return safe traceability and quality screening information without authentication."""
    return get_public_passport(db, sample_id)


@router.get(
    "/passport/{sample_id}",
    response_class=HTMLResponse,
    summary="Render public Digital Honey Passport web page",
)
def view_public_passport_page(
    sample_id: str,
    db: Session = Depends(get_db),
) -> HTMLResponse:
    """Serve a mobile-friendly read-only HTML Digital Honey Passport page for QR scans."""
    try:
        passport = get_public_passport(db, sample_id)
    except HTTPException as exc:
        if exc.status_code == status.HTTP_404_NOT_FOUND:
            return HTMLResponse(
                content=render_passport_not_found_html(sample_id),
                status_code=status.HTTP_404_NOT_FOUND,
            )
        raise
    return HTMLResponse(
        content=render_public_passport_html(passport),
        status_code=status.HTTP_200_OK,
    )
