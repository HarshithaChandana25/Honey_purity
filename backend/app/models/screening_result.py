"""SQLAlchemy ORM model for AI/ML honey quality screening results."""

from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base

if TYPE_CHECKING:
    from app.models.honey_sample import HoneySample
    from app.models.sample_image import SampleImage
    from app.models.user import User


class ScreeningResult(Base):
    """Stores AI/ML screening observations and risk classification for a honey sample."""

    __tablename__ = "screening_results"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    sample_id: Mapped[str] = mapped_column(
        String(32), ForeignKey("honey_samples.sample_id", ondelete="CASCADE"), nullable=False, index=True
    )
    image_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("sample_images.id", ondelete="SET NULL"), nullable=True, index=True
    )
    user_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True
    )
    risk_category: Mapped[str | None] = mapped_column(String(32), nullable=True)
    prediction_confidence: Mapped[float | None] = mapped_column(Float, nullable=True)
    colour_analysis: Mapped[str] = mapped_column(Text, nullable=False)
    texture_analysis: Mapped[str] = mapped_column(Text, nullable=False)
    clarity_analysis: Mapped[str] = mapped_column(Text, nullable=False)
    crystallization_observations: Mapped[str] = mapped_column(Text, nullable=False)
    bubble_observations: Mapped[str] = mapped_column(Text, nullable=False)
    is_placeholder: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    model_version: Mapped[str] = mapped_column(String(64), nullable=False, default="placeholder-v1.0")
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    screened_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    sample: Mapped["HoneySample"] = relationship("HoneySample", back_populates="screening_results")
    image: Mapped["SampleImage | None"] = relationship("SampleImage", back_populates="screening_results")
    screened_by_user: Mapped["User | None"] = relationship("User", back_populates="screening_results")
