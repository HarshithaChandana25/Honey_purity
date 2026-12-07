"""SQLAlchemy ORM model for honey sample traceability records."""

from datetime import date, datetime
from typing import TYPE_CHECKING

from sqlalchemy import Date, DateTime, ForeignKey, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base

if TYPE_CHECKING:
    from app.models.sample_image import SampleImage
    from app.models.screening_result import ScreeningResult
    from app.models.user import User


class HoneySample(Base):
    """Represents a registered honey sample with origin and traceability metadata."""

    __tablename__ = "honey_samples"

    sample_id: Mapped[str] = mapped_column(String(32), primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    honey_type: Mapped[str] = mapped_column(String(100), nullable=False)
    producer_name: Mapped[str] = mapped_column(String(150), nullable=False)
    producer_location: Mapped[str] = mapped_column(String(200), nullable=False)
    honey_source: Mapped[str] = mapped_column(String(150), nullable=False)
    harvest_date: Mapped[date] = mapped_column(Date, nullable=False)
    batch_number: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    collection_date: Mapped[date] = mapped_column(Date, nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="registered")
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    owner: Mapped["User"] = relationship("User", back_populates="samples")
    images: Mapped[list["SampleImage"]] = relationship(
        "SampleImage",
        back_populates="sample",
        cascade="all, delete-orphan",
        order_by="SampleImage.uploaded_at.desc()",
    )
    screening_results: Mapped[list["ScreeningResult"]] = relationship(
        "ScreeningResult",
        back_populates="sample",
        cascade="all, delete-orphan",
        order_by="ScreeningResult.screened_at.desc()",
    )
