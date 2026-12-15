"""Phase 4A tests: Production config guardrails, security headers, rate limiting, health DB check, and backups."""

from collections.abc import Generator
import os
from pathlib import Path
import sqlite3
import sys

TEST_DB_PATH = Path(__file__).resolve().parent / "test_smartams_phase4a.db"
os.environ["DATABASE_URL"] = f"sqlite:///{TEST_DB_PATH.as_posix()}"

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi.testclient import TestClient  # noqa: E402
import pytest  # noqa: E402
from sqlalchemy.exc import OperationalError  # noqa: E402

import app.main as app_main  # noqa: E402
from app.core.config import Settings, validate_runtime_settings  # noqa: E402
from app.core.rate_limit import rate_limiter  # noqa: E402
from app.db.base import Base  # noqa: E402
from app.db.seed import seed_database  # noqa: E402
from app.db.session import SessionLocal, engine  # noqa: E402
from scripts.backup_db import backup_sqlite  # noqa: E402


@pytest.fixture(scope="module", autouse=True)
def setup_test_db() -> Generator[None, None, None]:
    if TEST_DB_PATH.exists():
        TEST_DB_PATH.unlink()
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        seed_database(db)
    yield
    engine.dispose()
    if TEST_DB_PATH.exists():
        TEST_DB_PATH.unlink()


@pytest.fixture(scope="module")
def client() -> Generator[TestClient, None, None]:
    with TestClient(app_main.app) as c:
        yield c


def test_production_config_guardrails_and_secret_masking():
    # Default settings must fail closed in production
    with pytest.raises(RuntimeError, match="JWT_SECRET_KEY"):
        validate_runtime_settings(Settings(ENVIRONMENT="production"))

    # Identical access & refresh secrets must fail in production
    same_secret = "A" * 40
    with pytest.raises(RuntimeError, match="distinct"):
        validate_runtime_settings(Settings(
            ENVIRONMENT="production",
            DATABASE_URL="postgresql+psycopg://postgres:secret@localhost:5432/smartams",
            JWT_SECRET_KEY=same_secret,
            JWT_REFRESH_SECRET_KEY=same_secret,
            QR_HMAC_SECRET="C" * 40,
        ))

    # SQLite disallowed in production
    with pytest.raises(RuntimeError, match="SQLite"):
        validate_runtime_settings(Settings(
            ENVIRONMENT="production",
            DATABASE_URL="sqlite:///./prod.db",
            JWT_SECRET_KEY="A" * 40,
            JWT_REFRESH_SECRET_KEY="B" * 40,
            QR_HMAC_SECRET="C" * 40,
        ))

    # Wildcard CORS disallowed in production
    with pytest.raises(RuntimeError, match="CORS_ORIGINS"):
        validate_runtime_settings(Settings(
            ENVIRONMENT="production",
            DATABASE_URL="postgresql+psycopg://postgres:secret@localhost:5432/smartams",
            JWT_SECRET_KEY="A" * 40,
            JWT_REFRESH_SECRET_KEY="B" * 40,
            QR_HMAC_SECRET="C" * 40,
            CORS_ORIGINS="*",
        ))

    # Valid production configuration passes & masks database credentials cleanly
    prod_cfg = Settings(
        ENVIRONMENT="production",
        DATABASE_URL="postgresql+psycopg://smartams:SuperSecretPass@db.internal:5432/smartams",
        JWT_SECRET_KEY="A" * 40,
        JWT_REFRESH_SECRET_KEY="B" * 40,
        QR_HMAC_SECRET="C" * 40,
        CORS_ORIGINS="https://ams.college.edu",
    )
    validate_runtime_settings(prod_cfg)
    assert prod_cfg.docs_enabled is False
    masked = prod_cfg.masked_database_url
    assert "SuperSecretPass" not in masked
    assert "db.internal:5432/smartams" in masked


def test_security_headers_and_auth_no_store(client: TestClient):
    res = client.get("/api/v1/health")
    assert res.status_code == 200
    assert res.json()["database"] == "connected"
    assert res.headers.get("X-Content-Type-Options") == "nosniff"
    assert res.headers.get("X-Frame-Options") == "DENY"
    assert res.headers.get("Referrer-Policy") == "strict-origin-when-cross-origin"
    assert "camera=(self)" in res.headers.get("Permissions-Policy", "")

    login_res = client.post("/api/v1/auth/login", json={"username": "admin", "password": "wrong"})
    assert login_res.status_code == 401
    assert "no-store" in login_res.headers.get("Cache-Control", "")


def test_health_returns_503_when_db_unavailable_without_leaking_dsn(client: TestClient, monkeypatch):
    def _broken_connect():
        raise OperationalError("SELECT 1", {}, Exception("postgresql://user:SecretPassword123@host/db down"))

    monkeypatch.setattr(app_main.engine, "connect", _broken_connect)
    res = client.get("/api/v1/health")
    assert res.status_code == 503
    body = res.json()
    assert body["status"] == "degraded"
    assert body["database"] == "unavailable"
    assert "SecretPassword123" not in res.text


def test_auth_rate_limiter_enforces_429(client: TestClient, monkeypatch):
    rate_limiter.reset()
    monkeypatch.setattr(app_main.settings, "AUTH_RATE_LIMIT_MAX_REQUESTS", 3)
    try:
        for _ in range(3):
            r = client.post("/api/v1/auth/login", json={"username": "admin", "password": "wrong"})
            assert r.status_code == 401
        blocked = client.post("/api/v1/auth/login", json={"username": "admin", "password": "wrong"})
        assert blocked.status_code == 429
        assert int(blocked.headers.get("Retry-After", "0")) >= 1
    finally:
        rate_limiter.reset()


def test_sqlite_backup_utility_verifies_integrity(tmp_path: Path):
    src_db = tmp_path / "source.db"
    sconn = sqlite3.connect(src_db)
    sconn.execute("CREATE TABLE sample (id INTEGER PRIMARY KEY, val TEXT NOT NULL)")
    sconn.execute("INSERT INTO sample (val) VALUES ('phase4a')")
    sconn.commit()
    sconn.close()

    backup_dir = tmp_path / "backups"
    backup_file = backup_sqlite(src_db, backup_dir)
    assert backup_file.exists()
    conn = sqlite3.connect(backup_file)
    try:
        assert conn.execute("PRAGMA integrity_check").fetchone()[0] == "ok"
        assert conn.execute("SELECT val FROM sample").fetchone()[0] == "phase4a"
    finally:
        conn.close()
