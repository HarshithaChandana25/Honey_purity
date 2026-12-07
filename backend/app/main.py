"""FastAPI application entrypoint for the HoneyLens backend."""

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy.exc import SQLAlchemyError

from app.config import get_settings
from app.database import check_db_connection, init_db
from app.routers import auth, dashboard, images, passports, samples, screening

logger = logging.getLogger("honeylens.backend")
if not logger.handlers:
    _handler = logging.StreamHandler()
    _handler.setFormatter(logging.Formatter("%(levelname)s:     [%(name)s] %(message)s"))
    logger.addHandler(_handler)
    logger.setLevel(logging.INFO)
    logger.propagate = False

settings = get_settings()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Ensure upload/QR directories exist and verify database schema without hanging."""
    settings.upload_path.mkdir(parents=True, exist_ok=True)
    settings.qr_code_path.mkdir(parents=True, exist_ok=True)
    logger.info("Initializing database schema (%s)...", settings.redacted_database_url)
    try:
        init_db()
        logger.info("HoneyLens database tables verified and storage directories ready.")
    except (SQLAlchemyError, OSError) as exc:
        logger.error(
            "Database initialization failed for %s (%s). Ensure PostgreSQL is running, "
            "verify DATABASE_URL in backend/.env, and run `python init_db.py`. "
            "API docs (/docs) and /health (503 disconnected) remain available.",
            settings.redacted_database_url,
            type(exc).__name__,
        )
    yield


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description=(
        "Backend API and database module for HoneyLens: AI-Based Honey Quality "
        "Screening and Digital Traceability System."
    ),
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

settings.upload_path.mkdir(parents=True, exist_ok=True)
settings.qr_code_path.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=str(settings.upload_path)), name="uploads")

app.include_router(auth.router)
app.include_router(samples.router)
app.include_router(images.router)
app.include_router(screening.router)
app.include_router(dashboard.router)
app.include_router(passports.router)


@app.exception_handler(SQLAlchemyError)
async def sqlalchemy_exception_handler(_request: Request, exc: SQLAlchemyError) -> JSONResponse:
    """Return a clean JSON error response on unexpected database failures."""
    logger.exception("Database operation failed: %s", exc)
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"detail": "A database error occurred while processing the request."},
    )


@app.get("/", tags=["System"], summary="API root overview")
def root() -> dict[str, str]:
    """Return service metadata and Swagger documentation path."""
    return {
        "service": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "docs": "/docs",
        "health": "/health",
    }


@app.get("/health", tags=["System"], summary="Verify API and database health")
def health_check() -> JSONResponse:
    """Verify live database connectivity and return service status."""
    try:
        check_db_connection()
        return JSONResponse(
            status_code=status.HTTP_200_OK,
            content={"status": "healthy", "database": "connected"},
        )
    except Exception as exc:
        logger.error("Database health check failed: %s", exc)
        return JSONResponse(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            content={"status": "unhealthy", "database": "disconnected"},
        )
