"""Comprehensive end-to-end API tests for HoneyLens Backend."""

from io import BytesIO
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from PIL import Image

from app.config import get_settings
from app.database import Base, engine
from app.main import app


@pytest.fixture(scope="module", autouse=True)
def setup_test_database():
    """Create tables cleanly for tests and clean up uploaded test files afterward."""
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)


def _create_sample_png_bytes() -> bytes:
    img = Image.new("RGB", (120, 90), color=(218, 154, 42))
    buf = BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def test_full_honeylens_backend_workflow():
    with TestClient(app) as client:
        # 1. Root & Health check
        root_res = client.get("/")
        assert root_res.status_code == 200
        assert root_res.json()["docs"] == "/docs"

        health_res = client.get("/health")
        assert health_res.status_code == 200
        assert health_res.json()["database"] == "connected"

        # 2. Swagger / OpenAPI docs verification
        docs_res = client.get("/docs")
        assert docs_res.status_code == 200
        openapi_res = client.get("/openapi.json")
        assert openapi_res.status_code == 200
        paths = openapi_res.json()["paths"]
        assert "/api/auth/register" in paths
        assert "/api/samples" in paths
        assert "/api/samples/{sample_id}/screen" in paths

        # 3. Auth: Register, Login, Me, Protected check
        unauth_res = client.get("/api/auth/me")
        assert unauth_res.status_code == 401

        reg_payload = {
            "full_name": "Test Analyst",
            "email": "analyst@example.com",
            "password": "StrongPassword123!",
            "organization": "HoneyLab",
        }
        reg_res = client.post("/api/auth/register", json=reg_payload)
        assert reg_res.status_code == 201
        reg_data = reg_res.json()
        assert "access_token" in reg_data
        assert reg_data["user"]["email"] == "analyst@example.com"

        # Duplicate email rejected
        dup_res = client.post("/api/auth/register", json=reg_payload)
        assert dup_res.status_code == 409

        login_res = client.post(
            "/api/auth/login",
            json={"email": "analyst@example.com", "password": "StrongPassword123!"},
        )
        assert login_res.status_code == 200
        token = login_res.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        me_res = client.get("/api/auth/me", headers=headers)
        assert me_res.status_code == 200
        assert me_res.json()["full_name"] == "Test Analyst"

        # 4. Sample Registration, List, Detail, Update
        sample_payload = {
            "honey_type": "Forest Wildflower",
            "producer_name": "Nilgiri Apiary",
            "producer_location": "Ooty, Tamil Nadu",
            "honey_source": "Wild Forest Flora",
            "harvest_date": "2026-10-01",
            "batch_number": "BATCH-001",
            "collection_date": "2026-10-05",
            "description": "Raw dark amber honey batch.",
        }
        create_res = client.post("/api/samples", json=sample_payload, headers=headers)
        assert create_res.status_code == 201
        sample = create_res.json()
        sample_id = sample["sample_id"]
        assert sample_id.startswith("HL-")
        assert sample["status"] == "registered"

        list_res = client.get("/api/samples", headers=headers)
        assert list_res.status_code == 200
        assert list_res.json()["total"] == 1

        update_res = client.put(
            f"/api/samples/{sample_id}",
            json={"description": "Updated description after intake check."},
            headers=headers,
        )
        assert update_res.status_code == 200
        assert update_res.json()["description"] == "Updated description after intake check."

        # 5. Image Upload validation & storage
        bad_file_res = client.post(
            f"/api/samples/{sample_id}/upload",
            files={"file": ("malware.txt", b"not an image", "text/plain")},
            headers=headers,
        )
        assert bad_file_res.status_code == 400

        spoofed_jpg_res = client.post(
            f"/api/samples/{sample_id}/upload",
            files={"file": ("fake.jpg", b"not real jpeg bytes", "image/jpeg")},
            headers=headers,
        )
        assert spoofed_jpg_res.status_code == 400

        png_bytes = _create_sample_png_bytes()
        upload_res = client.post(
            f"/api/samples/{sample_id}/upload",
            files={"file": ("honey_jar.png", png_bytes, "image/png")},
            headers=headers,
        )
        assert upload_res.status_code == 201
        img_data = upload_res.json()
        assert img_data["sample_id"] == sample_id
        assert img_data["width"] == 120
        assert img_data["height"] == 90
        stored_path = Path(img_data["file_path"])
        assert stored_path.is_file()

        images_res = client.get(f"/api/samples/{sample_id}/images", headers=headers)
        assert images_res.status_code == 200
        assert len(images_res.json()) == 1

        # 6. AI Screening (Placeholder + OpenCV verification) & Results
        screen_res = client.post(
            f"/api/samples/{sample_id}/screen",
            json={"notes": "Initial test screening"},
            headers=headers,
        )
        assert screen_res.status_code == 201
        screen_data = screen_res.json()
        assert screen_data["sample_id"] == sample_id
        assert screen_data["is_placeholder"] is True
        assert screen_data["risk_category"] is None
        assert screen_data["prediction_confidence"] is None
        assert "120x90px" in screen_data["colour_analysis"]

        results_res = client.get(f"/api/samples/{sample_id}/results", headers=headers)
        assert results_res.status_code == 200
        assert results_res.json()["total_screenings"] == 1

        detail_res = client.get(f"/api/samples/{sample_id}", headers=headers)
        assert detail_res.status_code == 200
        assert detail_res.json()["status"] == "screened"
        assert len(detail_res.json()["images"]) == 1
        assert len(detail_res.json()["screening_results"]) == 1

        # 7. Dashboard stats & recent samples
        stats_res = client.get("/api/dashboard/stats", headers=headers)
        assert stats_res.status_code == 200
        stats = stats_res.json()
        assert stats["total_samples"] == 1
        assert stats["screened_samples"] == 1
        assert stats["total_images"] == 1
        assert stats["total_screenings"] == 1

        recent_res = client.get("/api/dashboard/recent-samples", headers=headers)
        assert recent_res.status_code == 200
        assert recent_res.json()["count"] == 1

        # 8. Delete sample & verify file cleanup
        del_res = client.delete(f"/api/samples/{sample_id}", headers=headers)
        assert del_res.status_code == 200
        assert not stored_path.exists()

        get_deleted = client.get(f"/api/samples/{sample_id}", headers=headers)
        assert get_deleted.status_code == 404
