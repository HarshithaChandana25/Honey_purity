"""Unique identifier generators for honey samples."""

import secrets
from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.models.honey_sample import HoneySample


def generate_unique_sample_id(db: Session) -> str:
    """Generate a collision-checked unique sample ID like `HL-20261207-A3F91C`."""
    date_part = datetime.now(timezone.utc).strftime("%Y%m%d")
    for _ in range(10):
        random_part = secrets.token_hex(3).upper()
        candidate = f"HL-{date_part}-{random_part}"
        exists = db.query(HoneySample.sample_id).filter(HoneySample.sample_id == candidate).first()
        if exists is None:
            return candidate
    raise RuntimeError("Failed to generate a unique honey sample ID after multiple attempts.")
