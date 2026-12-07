"""Standalone database initialization and connectivity verification script."""

from app.database import check_db_connection, init_db


def main() -> None:
    """Verify database connectivity and create all HoneyLens tables."""
    check_db_connection()
    init_db()
    print("Database connected and all HoneyLens tables created successfully.")


if __name__ == "__main__":
    main()
