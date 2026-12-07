"""Application configuration loaded from environment variables."""

from functools import lru_cache
from pathlib import Path
from typing import List

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy.engine import make_url

BACKEND_ROOT = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    """Typed application settings loaded from `.env` and environment variables."""

    APP_NAME: str = "HoneyLens Backend API"
    APP_VERSION: str = "1.0.0"
    ENVIRONMENT: str = "development"
    DEBUG: bool = True

    DATABASE_URL: str = "postgresql+psycopg://postgres:postgres@localhost:5432/honeylens"
    DB_CONNECT_TIMEOUT: int = Field(default=3, ge=1, le=60)
    DB_POOL_TIMEOUT: int = Field(default=10, ge=1, le=120)

    JWT_SECRET_KEY: str = "dev-only-insecure-secret-change-in-env"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440

    CORS_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ]

    UPLOAD_DIR: str = "uploads"
    MAX_IMAGE_SIZE_MB: int = 10
    ALLOWED_IMAGE_EXTENSIONS: tuple[str, ...] = (".jpg", ".jpeg", ".png")

    QR_CODE_DIR: str = "qr_codes"
    FRONTEND_BASE_URL: str = "http://localhost:5173"
    PASSPORT_PATH_PREFIX: str = "/passport"

    model_config = SettingsConfigDict(
        env_file=str(BACKEND_ROOT / ".env"),
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def parse_cors_origins(cls, value: object) -> List[str]:
        """Support comma-separated strings or JSON lists in CORS_ORIGINS."""
        if isinstance(value, str):
            return [origin.strip() for origin in value.split(",") if origin.strip()]
        if isinstance(value, list):
            return [str(origin).strip() for origin in value if str(origin).strip()]
        return []

    @field_validator("DATABASE_URL", mode="before")
    @classmethod
    def normalize_database_url(cls, value: str) -> str:
        """Ensure plain `postgresql://` URLs use the installed `psycopg` driver."""
        if isinstance(value, str) and value.startswith("postgresql://"):
            return value.replace("postgresql://", "postgresql+psycopg://", 1)
        return value

    @property
    def redacted_database_url(self) -> str:
        """Return DATABASE_URL with any password masked for safe diagnostic logging."""
        try:
            return make_url(self.DATABASE_URL).render_as_string(hide_password=True)
        except Exception:
            return "<invalid-database-url>"

    @property
    def upload_path(self) -> Path:
        """Resolved absolute path for uploaded honey sample images."""
        path = Path(self.UPLOAD_DIR)
        if not path.is_absolute():
            path = BACKEND_ROOT / path
        return path.resolve()

    @property
    def max_image_size_bytes(self) -> int:
        """Maximum allowed upload size in bytes."""
        return self.MAX_IMAGE_SIZE_MB * 1024 * 1024

    @property
    def qr_code_path(self) -> Path:
        """Resolved absolute path for generated QR code PNG images."""
        path = Path(self.QR_CODE_DIR)
        if not path.is_absolute():
            path = BACKEND_ROOT / path
        return path.resolve()

    def build_passport_url(self, sample_id: str) -> str:
        """Build the public Digital Honey Passport URL encoded in sample QR codes."""
        base = self.FRONTEND_BASE_URL.strip().rstrip("/")
        prefix = self.PASSPORT_PATH_PREFIX.strip().strip("/")
        if prefix:
            return f"{base}/{prefix}/{sample_id}"
        return f"{base}/{sample_id}"


@lru_cache
def get_settings() -> Settings:
    """Return cached application settings instance."""
    return Settings()
