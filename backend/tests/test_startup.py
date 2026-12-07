"""Tests for database timeout configuration and resilient FastAPI startup."""

from fastapi.testclient import TestClient
from sqlalchemy.exc import OperationalError

from app.config import Settings
from app.database import _build_engine
from app.main import app


def test_redacted_database_url_hides_password():
    cfg = Settings(DATABASE_URL="postgresql+psycopg://postgres:SuperSecretPass@localhost:5432/honeylens")
    redacted = cfg.redacted_database_url
    assert "SuperSecretPass" not in redacted
    assert "***" in redacted
    assert "localhost:5432/honeylens" in redacted


def test_postgres_engine_configures_connect_timeout():
    pg_engine = _build_engine("postgresql+psycopg://postgres:secret@localhost:5432/honeylens")
    assert pg_engine.dialect.name == "postgresql"
    assert pg_engine.pool._timeout == 10
    pg_engine.dispose()


def test_lifespan_handles_unreachable_database_without_hanging(monkeypatch):
    def fake_init_db():
        raise OperationalError("SELECT 1", {}, Exception("connection timeout expired"))

    def fake_check_db():
        raise OperationalError("SELECT 1", {}, Exception("connection timeout expired"))

    monkeypatch.setattr("app.main.init_db", fake_init_db)
    monkeypatch.setattr("app.main.check_db_connection", fake_check_db)

    with TestClient(app) as client:
        docs_res = client.get("/docs")
        assert docs_res.status_code == 200

        health_res = client.get("/health")
        assert health_res.status_code == 503
        assert health_res.json() == {"status": "unhealthy", "database": "disconnected"}
