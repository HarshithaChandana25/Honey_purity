"""Tests for Member 4: QR Traceability and Digital Honey Passport."""

from io import BytesIO
import os

import cv2
import numpy as np
import pytest
from fastapi.testclient import TestClient
from PIL import Image

from app.config import get_settings
from app.database import Base, engine
from app.main import app
from app.schemas.screening_result import AIScreeningPayload
from app.services import ai_integration
from app.services.qr_service import get_qr_file_path


@pytest.fixture(scope="module", autouse=True)
def setup_qr_passport_test_database():
    """Ensure clean schema for QR traceability and Digital Honey Passport tests."""
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)


def _create_sample_png_bytes() -> bytes:
    img = Image.new("RGB", (140, 100), color=(214, 148, 36))
    buf = BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def _decode_qr_png(png_bytes: bytes) -> str:
    arr = np.frombuffer(png_bytes, dtype=np.uint8)
    image = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    assert image is not None
    detector = cv2.QRCodeDetector()
    decoded_text, points, _ = detector.detectAndDecode(image)
    assert points is not None
    assert decoded_text
    return decoded_text


def _register_and_auth_headers(client: TestClient, email: str, full_name: str = "Apiary Inspector") -> dict[str, str]:
    res = client.post(
        "/api/auth/register",
        json={
            "full_name": full_name,
            "email": email,
            "password": "StrongPassword123!",
            "organization": "HoneyLens QA",
        },
    )
    assert res.status_code == 201
    token = res.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_qr_generation_retrieval_and_cleanup():
    with TestClient(app) as client:
        owner_headers = _register_and_auth_headers(client, "owner_qr@example.com", "Owner User")
        other_headers = _register_and_auth_headers(client, "other_qr@example.com", "Other User")

        sample_payload = {
            "honey_type": "Acacia Raw Honey",
            "producer_name": "Himalayan Hive Co.",
            "producer_location": "Dehradun, Uttarakhand",
            "honey_source": "Himalayan Acacia",
            "harvest_date": "2026-09-12",
            "batch_number": "BATCH-QR-101",
            "collection_date": "2026-09-15",
            "description": "Light golden acacia harvest.",
        }
        create_res = client.post("/api/samples", json=sample_payload, headers=owner_headers)
        assert create_res.status_code == 201
        created = create_res.json()
        sample_id = created["sample_id"]
        assert sample_id.startswith("HL-")
        assert created["qr_code_url"] == f"/api/samples/{sample_id}/qr"
        assert created["passport_url"].endswith(f"/passport/{sample_id}")

        qr_file = get_qr_file_path(sample_id)
        assert qr_file.is_file()

        # Unauthenticated QR retrieval is blocked
        unauth_qr = client.get(f"/api/samples/{sample_id}/qr")
        assert unauth_qr.status_code == 401

        # Another authenticated user cannot retrieve someone else's QR code
        other_qr = client.get(f"/api/samples/{sample_id}/qr", headers=other_headers)
        assert other_qr.status_code == 404

        # Unknown sample returns 404
        missing_qr = client.get("/api/samples/HL-99999999-NOPE00/qr", headers=owner_headers)
        assert missing_qr.status_code == 404

        # Owner retrieves PNG QR code and decoded URL matches passport URL without secrets
        qr_res = client.get(f"/api/samples/{sample_id}/qr", headers=owner_headers)
        assert qr_res.status_code == 200
        assert qr_res.headers["content-type"] == "image/png"
        assert "inline;" in qr_res.headers["content-disposition"]

        decoded_url = _decode_qr_png(qr_res.content)
        settings = get_settings()
        assert decoded_url == settings.build_passport_url(sample_id)
        assert "Bearer" not in decoded_url
        assert "password" not in decoded_url.lower()
        assert "postgresql" not in decoded_url.lower()

        # Download mode sets attachment disposition
        dl_res = client.get(f"/api/samples/{sample_id}/qr?download=true", headers=owner_headers)
        assert dl_res.status_code == 200
        assert "attachment;" in dl_res.headers["content-disposition"]

        # Regenerates automatically if deleted on disk or FRONTEND_BASE_URL changes
        qr_file.unlink()
        assert not qr_file.exists()
        old_frontend_url = os.environ.get("FRONTEND_BASE_URL")
        os.environ["FRONTEND_BASE_URL"] = "https://passport.honeylens.example"
        get_settings.cache_clear()
        try:
            refreshed_res = client.get(f"/api/samples/{sample_id}/qr", headers=owner_headers)
            assert refreshed_res.status_code == 200
            assert qr_file.is_file()
            assert _decode_qr_png(refreshed_res.content) == f"https://passport.honeylens.example/passport/{sample_id}"
        finally:
            if old_frontend_url is None:
                os.environ.pop("FRONTEND_BASE_URL", None)
            else:
                os.environ["FRONTEND_BASE_URL"] = old_frontend_url
            get_settings.cache_clear()

        # Deleting sample cleans up QR file
        del_res = client.delete(f"/api/samples/{sample_id}", headers=owner_headers)
        assert del_res.status_code == 200
        assert not qr_file.exists()


def test_public_passport_states_and_privacy():
    with TestClient(app) as client:
        headers = _register_and_auth_headers(client, "passport_owner@example.com", "Priya Nair")

        # Invalid / unknown sample ID handling
        missing_json = client.get("/api/public/passports/HL-00000000-UNKNOWN")
        assert missing_json.status_code == 404
        assert "not found" in missing_json.json()["detail"].lower()

        missing_html = client.get("/passport/HL-00000000-UNKNOWN")
        assert missing_html.status_code == 404
        assert "Passport Not Found" in missing_html.text

        # Register sample (no screening yet -> Screening Pending)
        sample_res = client.post(
            "/api/samples",
            json={
                "honey_type": "Multiflora Raw Honey",
                "producer_name": "Western Ghats Apiaries",
                "producer_location": "Wayanad, Kerala",
                "honey_source": "Forest Wildflowers",
                "harvest_date": "2026-10-02",
                "batch_number": "WG-2026-88",
                "collection_date": "2026-10-06",
                "description": "Cold-extracted forest lot.",
            },
            headers=headers,
        )
        assert sample_res.status_code == 201
        sample_id = sample_res.json()["sample_id"]

        # Public access without auth token: Pending screening state
        pending_res = client.get(f"/api/public/passports/{sample_id}")
        assert pending_res.status_code == 200
        pending_data = pending_res.json()
        assert pending_data["title"] == "Digital Honey Passport"
        assert pending_data["brand"] == "HoneyLens"
        assert pending_data["sample_id"] == sample_id
        assert pending_data["batch_number"] == "WG-2026-88"
        assert pending_data["producer_name"] == "Western Ghats Apiaries"
        assert pending_data["producer_location"] == "Wayanad, Kerala"
        assert pending_data["honey_type"] == "Multiflora Raw Honey"
        assert pending_data["honey_source"] == "Forest Wildflowers"
        assert pending_data["harvest_date"] == "2026-10-02"
        assert pending_data["collection_date"] == "2026-10-06"
        assert pending_data["registration_date"]
        assert pending_data["screening_status"] == "Screening Pending"
        assert pending_data["latest_risk_category"] is None
        assert pending_data["latest_screening_date"] is None
        assert pending_data["screening"]["screening_state"] == "pending"
        assert pending_data["screening"]["is_screened"] is False
        assert pending_data["screening"]["observations"] is None
        assert "chemical purity" in pending_data["disclaimer"].lower()

        # Verify no sensitive user or internal fields leak in public response
        raw_json_text = pending_res.text
        for forbidden in ("user_id", "passport_owner@example.com", "Priya Nair", "hashed_password"):
            assert forbidden not in raw_json_text

        pending_html = client.get(f"/passport/{sample_id}")
        assert pending_html.status_code == 200
        assert "Digital Honey Passport" in pending_html.text
        assert "Screening Pending" in pending_html.text
        assert sample_id in pending_html.text
        assert "Priya Nair" not in pending_html.text

        # Upload an image and run placeholder screening
        upload_res = client.post(
            f"/api/samples/{sample_id}/upload",
            files={"file": ("lot88.png", _create_sample_png_bytes(), "image/png")},
            headers=headers,
        )
        assert upload_res.status_code == 201

        placeholder_screen = client.post(
            f"/api/samples/{sample_id}/screen",
            json={"notes": "INTERNAL-ONLY-NOTE-DO-NOT-PUBLISH"},
            headers=headers,
        )
        assert placeholder_screen.status_code == 201

        ph_passport_res = client.get(f"/api/public/passports/{sample_id}")
        assert ph_passport_res.status_code == 200
        ph_data = ph_passport_res.json()
        assert "Preliminary / Unavailable" in ph_data["screening_status"]
        assert ph_data["latest_risk_category"] is None
        assert ph_data["latest_screening_date"] is not None
        assert ph_data["screening"]["screening_state"] == "placeholder"
        assert ph_data["screening"]["is_placeholder"] is True
        assert ph_data["screening"]["observations"] is not None
        assert "140x100px" in ph_data["screening"]["observations"]["colour_analysis"]
        assert "INTERNAL-ONLY-NOTE-DO-NOT-PUBLISH" not in ph_passport_res.text
        assert "never certifies chemical purity" in ph_data["screening"]["disclaimer"].lower()

        ph_html = client.get(f"/passport/{sample_id}")
        assert ph_html.status_code == 200
        assert "Preliminary / Unavailable" in ph_html.text
        assert "INTERNAL-ONLY-NOTE-DO-NOT-PUBLISH" not in ph_html.text

        # Run actual (non-placeholder) ML screening and verify passport updates to latest result
        original_predictor = ai_integration.ACTIVE_ML_PREDICTOR

        def mock_real_predictor(_image_bgr, _sample_context=None) -> AIScreeningPayload:
            return AIScreeningPayload(
                risk_category="Low",
                prediction_confidence=0.91,
                colour_analysis="Uniform golden amber HSV profile.",
                texture_analysis="Smooth viscous surface texture.",
                clarity_analysis="High optical clarity with minimal turbidity.",
                crystallization_observations="No coarse sugar crystal clusters detected.",
                bubble_observations="Natural micro-bubbles evenly dispersed.",
                is_placeholder=False,
                model_version="honeylens-cnn-v1.0",
            )

        ai_integration.ACTIVE_ML_PREDICTOR = mock_real_predictor
        try:
            real_screen = client.post(f"/api/samples/{sample_id}/screen", headers=headers)
            assert real_screen.status_code == 201
        finally:
            ai_integration.ACTIVE_ML_PREDICTOR = original_predictor

        final_passport_res = client.get(f"/api/public/passports/{sample_id}")
        assert final_passport_res.status_code == 200
        final_data = final_passport_res.json()
        assert final_data["screening_status"] == "AI Image Screened"
        assert final_data["latest_risk_category"] == "Low"
        assert final_data["latest_screening_date"] is not None
        assert final_data["screening"]["screening_state"] == "completed"
        assert final_data["screening"]["is_placeholder"] is False
        assert final_data["screening"]["prediction_confidence"] == 0.91
        assert final_data["screening"]["model_version"] == "honeylens-cnn-v1.0"
        assert final_data["screening"]["observations"]["colour_analysis"] == "Uniform golden amber HSV profile."
        assert "never claim or guarantee chemical purity" in final_data["screening"]["disclaimer"].lower()

        final_html = client.get(f"/passport/{sample_id}")
        assert final_html.status_code == 200
        assert "Low Risk" in final_html.text
        assert "91.0%" in final_html.text
        assert "Uniform golden amber HSV profile." in final_html.text

        # Cleanup
        client.delete(f"/api/samples/{sample_id}", headers=headers)


def test_unique_qr_per_sample_and_security_edge_cases():
    with TestClient(app) as client:
        headers = _register_and_auth_headers(client, "multi_qr@example.com", "Multi Sample User")

        # OpenAPI schema includes new Member 4 endpoints
        openapi_paths = client.get("/openapi.json").json()["paths"]
        assert "/api/samples/{sample_id}/qr" in openapi_paths
        assert "/api/public/passports/{sample_id}" in openapi_paths

        # Register two distinct samples -> unique sample_ids and unique QR codes
        base_payload = {
            "honey_type": "Eucalyptus Honey",
            "producer_name": "Sunlit Apiaries",
            "producer_location": "Nilgiris, Tamil Nadu",
            "honey_source": "Eucalyptus Blossom",
            "harvest_date": "2026-10-10",
            "batch_number": "BATCH-MULTI-1",
            "collection_date": "2026-10-12",
        }
        res_a = client.post("/api/samples", json=base_payload, headers=headers)
        res_b = client.post(
            "/api/samples",
            json={**base_payload, "batch_number": "BATCH-MULTI-2"},
            headers=headers,
        )
        assert res_a.status_code == 201
        assert res_b.status_code == 201
        id_a = res_a.json()["sample_id"]
        id_b = res_b.json()["sample_id"]
        assert id_a != id_b

        qr_a = client.get(f"/api/samples/{id_a}/qr", headers=headers)
        qr_b = client.get(f"/api/samples/{id_b}/qr", headers=headers)
        assert qr_a.status_code == 200
        assert qr_b.status_code == 200
        assert _decode_qr_png(qr_a.content).endswith(f"/passport/{id_a}")
        assert _decode_qr_png(qr_b.content).endswith(f"/passport/{id_b}")
        assert qr_a.content != qr_b.content

        # Detail endpoint exposes qr_code_url and passport_url
        detail = client.get(f"/api/samples/{id_a}", headers=headers).json()
        assert detail["qr_code_url"] == f"/api/samples/{id_a}/qr"
        assert detail["passport_url"].endswith(f"/passport/{id_a}")

        # Public passport endpoint is strictly read-only
        assert client.post(f"/api/public/passports/{id_a}", json={}).status_code == 405
        assert client.put(f"/api/public/passports/{id_a}", json={}).status_code == 405
        assert client.delete(f"/api/public/passports/{id_a}").status_code == 405

        # XSS payload in invalid sample ID is escaped in HTML 404 page
        xss_html = client.get("/passport/<img src=x onerror=alert(1)>")
        assert xss_html.status_code == 404
        assert "<img" not in xss_html.text
        assert "&lt;img src=x onerror=alert(1)&gt;" in xss_html.text

        # Cleanup
        client.delete(f"/api/samples/{id_a}", headers=headers)
        client.delete(f"/api/samples/{id_b}", headers=headers)
