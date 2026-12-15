"""Application configuration loaded from environment variables / .env with production security checks."""

from functools import lru_cache
from pathlib import Path
from urllib.parse import urlsplit, urlunsplit
from pydantic_settings import BaseSettings, SettingsConfigDict


BACKEND_DIR = Path(__file__).resolve().parents[2]

INSECURE_DEFAULT_SECRETS = {
    "smartams-dev-jwt-secret-key-change-in-production-2026",
    "smartams-dev-refresh-secret-key-change-in-production-2026",
    "smartams-dev-qr-hmac-secret-key-change-in-production-2026",
    "change-this-dev-jwt-secret-key-at-least-32-chars",
    "change-this-dev-refresh-secret-key-at-least-32-chars",
    "change-this-dev-qr-hmac-secret-key-at-least-32-chars",
    "REPLACE_WITH_UNIQUE_48_CHAR_RANDOM_JWT_ACCESS_SECRET",
    "REPLACE_WITH_UNIQUE_48_CHAR_RANDOM_JWT_REFRESH_SECRET",
    "REPLACE_WITH_UNIQUE_48_CHAR_RANDOM_QR_HMAC_SECRET",
}


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(BACKEND_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    APP_NAME: str = "THE SMART AMS API"
    ENVIRONMENT: str = "development"
    DEBUG: bool = False
    DATABASE_URL: str = f"sqlite:///{(BACKEND_DIR / 'smartams_dev.db').as_posix()}"

    JWT_SECRET_KEY: str = "smartams-dev-jwt-secret-key-change-in-production-2026"
    JWT_REFRESH_SECRET_KEY: str = "smartams-dev-refresh-secret-key-change-in-production-2026"
    QR_HMAC_SECRET: str = "smartams-dev-qr-hmac-secret-key-change-in-production-2026"

    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"
    ALLOWED_HOSTS: str = "*"

    # Phase 4A/4E Hardening & Operational Controls
    AUTO_SEED: bool = True
    ENABLE_API_DOCS: bool | None = None
    HSTS_ENABLED: bool = False
    LOG_LEVEL: str = "INFO"
    LOG_FORMAT: str = "json"
    DB_POOL_SIZE: int = 10
    DB_MAX_OVERFLOW: int = 20
    DB_POOL_RECYCLE: int = 1800

    RATE_LIMIT_ENABLED: bool = True
    AUTH_RATE_LIMIT_MAX_REQUESTS: int = 40
    AUTH_RATE_LIMIT_WINDOW_SECONDS: int = 60
    SCAN_RATE_LIMIT_MAX_REQUESTS: int = 120
    SCAN_RATE_LIMIT_WINDOW_SECONDS: int = 60

    @property
    def is_production(self) -> bool:
        return self.ENVIRONMENT.strip().lower() == "production"

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]

    @property
    def allowed_host_list(self) -> list[str]:
        return [h.strip() for h in self.ALLOWED_HOSTS.split(",") if h.strip()]

    @property
    def docs_enabled(self) -> bool:
        if self.ENABLE_API_DOCS is not None:
            return self.ENABLE_API_DOCS
        return self.ENVIRONMENT.strip().lower() not in {"production", "staging"}

    @property
    def masked_database_url(self) -> str:
        """Return DATABASE_URL with any credentials redacted for safe logging."""
        if self.DATABASE_URL.startswith("sqlite"):
            return self.DATABASE_URL
        parsed = urlsplit(self.DATABASE_URL)
        if parsed.password is None:
            return self.DATABASE_URL
        netloc = f"{parsed.username or ''}:***@{parsed.hostname or ''}"
        if parsed.port:
            netloc += f":{parsed.port}"
        return urlunsplit((parsed.scheme, netloc, parsed.path, parsed.query, parsed.fragment))


def validate_runtime_settings(settings: Settings) -> None:
    """Enforce strict security & database invariants outside local development."""
    env = settings.ENVIRONMENT.strip().lower()
    if env not in {"production", "staging"}:
        return

    if settings.DEBUG:
        raise RuntimeError(
            f"Security configuration error: DEBUG must be false in {env} mode."
        )

    for field_name in ("JWT_SECRET_KEY", "JWT_REFRESH_SECRET_KEY", "QR_HMAC_SECRET"):
        val = getattr(settings, field_name, "")
        if not val or val in INSECURE_DEFAULT_SECRETS or len(val) < 32:
            raise RuntimeError(
                f"Security configuration error: {field_name} must be a strong secret (>= 32 chars) in {env} mode."
            )

    if len({settings.JWT_SECRET_KEY, settings.JWT_REFRESH_SECRET_KEY, settings.QR_HMAC_SECRET}) < 3:
        raise RuntimeError(
            "Security configuration error: JWT_SECRET_KEY, JWT_REFRESH_SECRET_KEY, and QR_HMAC_SECRET must be distinct in production."
        )

    if env == "production" and settings.ENABLE_API_DOCS is True:
        raise RuntimeError(
            "Security configuration error: ENABLE_API_DOCS cannot be forced true in production."
        )

    if env == "production" and settings.DATABASE_URL.strip().lower().startswith("sqlite"):
        raise RuntimeError(
            "Database configuration error: SQLite is not supported in production; configure PostgreSQL DATABASE_URL."
        )

    if "*" in settings.cors_origin_list:
        raise RuntimeError(
            "Security configuration error: wildcard '*' is disallowed in CORS_ORIGINS when credentials are enabled."
        )


@lru_cache
def get_settings() -> Settings:
    return Settings()
