"""
Independent AI/ML Integration Module (Interface for Member 2).

How Member 2 connects their OpenCV preprocessing and trained ML model:
1. Place Member 2's preprocessing & inference module inside `app/ml/` (or import it here).
2. Implement or replace `run_member2_ml_model(image_bgr, sample_context)` below.
3. Return an `AIScreeningPayload` with:
   - `risk_category`: "Low", "Medium", or "High"
   - `prediction_confidence`: float between 0.0 and 1.0
   - `colour_analysis`: str
   - `texture_analysis`: str
   - `clarity_analysis`: str
   - `crystallization_observations`: str
   - `bubble_observations`: str
   - `is_placeholder`: False
   - `model_version`: e.g. "honeylens-cnn-v1.0"

IMPORTANT: Until Member 2's trained model is connected, this module runs in
explicit PLACEHOLDER mode and does NOT generate fake risk categories or fake
prediction confidence scores.
"""

from pathlib import Path
from typing import Any, Callable

import cv2
import numpy as np
from fastapi import HTTPException, status

from app.schemas.screening_result import AIScreeningPayload

# Type signature for Member 2's pluggable inference function:
# fn(image_bgr: np.ndarray, sample_context: dict[str, Any] | None) -> AIScreeningPayload
MLPredictorFn = Callable[[np.ndarray, dict[str, Any] | None], AIScreeningPayload]


def load_image_with_opencv(image_path: Path) -> np.ndarray:
    """Load an uploaded image from disk as an OpenCV BGR NumPy array."""
    if not image_path.is_file():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Sample image file was not found on disk.",
        )

    image_bgr = cv2.imread(str(image_path), cv2.IMREAD_COLOR)
    if image_bgr is None or image_bgr.size == 0:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="OpenCV could not decode the sample image for screening.",
        )
    return image_bgr


def placeholder_ml_predictor(
    image_bgr: np.ndarray,
    sample_context: dict[str, Any] | None = None,
) -> AIScreeningPayload:
    """
    Placeholder screening handler used before Member 2 connects the trained ML model.

    Verifies image dimensions via OpenCV without producing fake quality predictions.
    """
    height, width, channels = image_bgr.shape
    sample_id = (sample_context or {}).get("sample_id", "unknown")
    image_summary = f"OpenCV verified image ({width}x{height}px, {channels} channels) for sample {sample_id}."

    return AIScreeningPayload(
        risk_category=None,
        prediction_confidence=None,
        colour_analysis=(
            f"[PLACEHOLDER - ML model not connected] {image_summary} "
            "Awaiting Member 2 OpenCV HSV/Lab colour extraction."
        ),
        texture_analysis=(
            "[PLACEHOLDER - ML model not connected] "
            "Awaiting Member 2 GLCM/LBP texture feature analysis."
        ),
        clarity_analysis=(
            "[PLACEHOLDER - ML model not connected] "
            "Awaiting Member 2 optical clarity & turbidity scoring."
        ),
        crystallization_observations=(
            "[PLACEHOLDER - ML model not connected] "
            "Awaiting Member 2 crystallization pattern detector."
        ),
        bubble_observations=(
            "[PLACEHOLDER - ML model not connected] "
            "Awaiting Member 2 micro-bubble segmentation analysis."
        ),
        is_placeholder=True,
        model_version="placeholder-v1.0",
    )


# ---------------------------------------------------------------------------
# Member 2 Integration Hook
# Replace `ACTIVE_ML_PREDICTOR` with Member 2's real prediction function when ready.
# Example:
#   from app.ml.predictor import predict_honey_quality
#   ACTIVE_ML_PREDICTOR = predict_honey_quality
# ---------------------------------------------------------------------------
ACTIVE_ML_PREDICTOR: MLPredictorFn = placeholder_ml_predictor


def analyze_sample_image(
    image_path: Path,
    sample_context: dict[str, Any] | None = None,
    predictor: MLPredictorFn | None = None,
) -> AIScreeningPayload:
    """
    Decode the sample image with OpenCV and execute the active AI/ML predictor.
    """
    image_bgr = load_image_with_opencv(image_path)
    active_fn = predictor or ACTIVE_ML_PREDICTOR
    return active_fn(image_bgr, sample_context)
