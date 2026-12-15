"""Phase 4E tests: Production guardrails, structured redacted logging, readiness probes, and exception masking."""

from collections.abc import Generator
import json
import logging
import os
from pathlib import Path
import sys

TEST_DB_PATH = Path(__file__).resolve().parent / "test_smartams_phase4e.db"
os.environ["DATABASE_URL"] = f"sqlite:///{TEST_DB_PATH.as_posix()}"

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi.testclient import TestClient  # noqa: E402
import pytest  # noqa: E402
from sqlalchemy.exc import OperationalError  # noqa: E402

import app.main as app_main  # noqa: E402
from app.core.config import Settings, validate_runtime_settings  # noqa: E402
from app.core.logging_config import JsonLogFormatter, SensitiveDataFilter, redact_sensitive_text  # noqa: E402
from app.db.base import Base  # noqa: E402
from app.db.seed import seed_database  # noqa: E402
from app.db.session import SessionLocal, engine  # noqa: E402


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


def test_production_guardrails_block_debug_key_reuse_and_forced_docs():
    base_kwargs = dict(
        ENVIRONMENT="production",
        DATABASE_URL="postgresql+psycopg://smartams:StrongPass123@db.internal:5432/smartams",
        JWT_SECRET_KEY="A" * 40,
        JWT_REFRESH_SECRET_KEY="B" * 40,
        QR_HMAC_SECRET="C" * 40,
        CORS_ORIGINS="https://ams.college.edu",
    )

    with pytest.raises(RuntimeError, match="DEBUG"):
        validate_runtime_settings(Settings(**base_kwargs, DEBUG=True))

    with pytest.raises(RuntimeError, match="ENABLE_API_DOCS"):
        validate_runtime_settings(Settings(**base_kwargs, ENABLE_API_DOCS=True))

    with pytest.raises(RuntimeError, match="distinct"):
        validate_runtime_settings(
            Settings(
                **{**base_kwargs, "QR_HMAC_SECRET": base_kwargs["JWT_SECRET_KEY"]},
            )
        )

    with pytest.raises(RuntimeError, match="QR_HMAC_SECRET"):
        validate_runtime_settings(
            Settings(
                **{**base_kwargs, "QR_HMAC_SECRET": "REPLACE_WITH_UNIQUE_48_CHAR_RANDOM_QR_HMAC_SECRET"},
            )
        )


def test_structured_logging_redacts_secrets_and_formats_json():
    raw = (
        "Authorization: Bearer aaa.bbb.ccc "
        "db=postgresql+psycopg://admin:MySecretPass!@db:5432/smartams "
        "password=SuperPassword123"
    )
    redacted = redact_sensitive_text(raw)
    assert "aaa.bbb.ccc" not in redacted
    assert "MySecretPass!" not in redacted
    assert "SuperPassword123" not in redacted

    record = logging.LogRecord(
        name="smartams.test",
        level=logging.INFO,
        pathname=__file__,
        lineno=1,
        msg="Request Bearer header.payload.sig failed for dsn postgresql://u:Pass99@host/db",
        args=(),
        exc_info=None,
    )
    record.request_id = "req-12345"
    record.status_code = 200
    SensitiveDataFilter().filter(record)
    parsed = json.loads(JsonLogFormatter().format(record))
    assert parsed["level"] == "INFO"
    assert parsed["request_id"] == "req-12345"
    assert parsed["status_code"] == 200
    assert "header.payload.sig" not in parsed["message"]
    assert "Pass99" not in parsed["message"]


def test_health_live_ready_and_request_id_headers(client: TestClient, monkeypatch):
    live = client.get("/api/v1/health/live", headers={"X-Request-ID": "valid-req-id-001"})
    assert live.status_code == 200
    assert live.json()["status"] == "alive"
    assert live.headers.get("X-Request-ID") == "valid-req-id-001"

    # Malicious / malformed X-Request-ID must be replaced cleanly
    bad_hdr = client.get("/api/v1/health/live", headers={"X-Request-ID": "../../bad\nheader"})
    assert bad_hdr.status_code == 200
    assert bad_hdr.headers.get("X-Request-ID") != "../../bad\nheader"

    ready = client.get("/api/v1/health/ready")
    assert ready.status_code == 200
    assert ready.json()["status"] == "ready"
    assert ready.json()["database"] == "connected"

    # Simulated readiness failure must return 503 without leaking credentials
    def _broken_connect():
        raise OperationalError("SELECT 1", {}, Exception("postgresql://app:TopSecretPwd99@db/smartams"))

    monkeypatch.setattr(app_main.engine, "connect", _broken_connect)
    degraded = client.get("/api/v1/health/ready")
    assert degraded.status_code == 503
    assert degraded.json()["status"] == "not_ready"
    assert "TopSecretPwd99" not in degraded.text


def test_unhandled_exception_masks_internal_details(monkeypatch):
    def _explode():
        raise RuntimeError("Internal failure with DB_PASS=SensitiveLeak123")

    with TestClient(app_main.app, raise_server_exceptions=False) as err_client:
        monkeypatch.setattr(app_main.engine, "connect", _explode)
        res = err_client.get("/api/v1/health/ready")
        assert res.status_code == 500
        body = res.json()
        assert body["detail"] == "Internal server error"
        assert body.get("requestId")
        assert "SensitiveLeak123" not in res.text
        assert "RuntimeError" not in res.text


def test_rate_limiter_evicts_stale_buckets_when_bounded():
    from app.core.rate_limit import SlidingWindowRateLimiter

    limiter = SlidingWindowRateLimiter(max_buckets=3)
    assert limiter.check("ip1", "auth", 5, 60)[0] is True
    assert limiter.check("ip2", "auth", 5, 60)[0] is True
    assert limiter.check("ip3", "auth", 5, 60)[0] is True
    # Adding 4th distinct IP must stay bounded at <= 3 entries cleanly
    assert limiter.check("ip4", "auth", 5, 60)[0] is True
    assert len(limiter._hits) <= 3

