"""Structured application logging with automatic secret, token, and DSN redaction."""

from datetime import datetime, timezone
import json
import logging
import re

SECRET_PATTERNS: list[tuple[re.Pattern[str], str]] = [
    # Bearer JWT tokens
    (re.compile(r"(Bearer\s+)[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+", re.IGNORECASE), r"\1***"),
    # Generic JWTs in logs
    (re.compile(r"\beyJ[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+\b"), "***JWT***"),
    # URL/DSN passwords: scheme://user:password@host
    (re.compile(r"([a-zA-Z][a-zA-Z0-9+\-.]*://[^:\s/@]+:)([^@\s]+)(@)"), r"\1***\3"),
    # Key-value secret fields
    (
        re.compile(
            r'(["\']?(?:password|password_hash|accessToken|refreshToken|jwt_secret|qr_hmac_secret|token|authorization)["\']?\s*[:=]\s*["\']?)([^"\'\s,;\}]+)',
            re.IGNORECASE,
        ),
        r"\1***",
    ),
]


def redact_sensitive_text(text: str) -> str:
    """Scrub tokens, passwords, and DB credentials from log strings."""
    result = text
    for pattern, repl in SECRET_PATTERNS:
        result = pattern.sub(repl, result)
    return result


class SensitiveDataFilter(logging.Filter):
    """Logging filter that redacts secrets in log messages and exception strings."""

    def filter(self, record: logging.LogRecord) -> bool:
        try:
            rendered = record.getMessage()
            redacted = redact_sensitive_text(rendered)
            if redacted != rendered:
                record.msg = redacted
                record.args = ()
        except Exception:
            pass
        return True


class JsonLogFormatter(logging.Formatter):
    """Single-line JSON formatter suitable for Docker/stdout log collectors."""

    def format(self, record: logging.LogRecord) -> str:
        payload: dict[str, object] = {
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "level": record.levelname,
            "logger": record.name,
            "message": redact_sensitive_text(record.getMessage()),
        }
        for attr in ("request_id", "method", "path", "status_code", "duration_ms", "client_ip"):
            val = getattr(record, attr, None)
            if val is not None:
                payload[attr] = val
        if record.exc_info:
            payload["exception"] = redact_sensitive_text(self.formatException(record.exc_info))
        return json.dumps(payload, default=str)


def configure_logging(level: str = "INFO", fmt: str = "json") -> logging.Logger:
    """Configure root and Smart AMS loggers cleanly with secret filtering."""
    resolved_level = getattr(logging, level.strip().upper(), logging.INFO)
    root = logging.getLogger()
    root.setLevel(resolved_level)

    handler = logging.StreamHandler()
    handler.addFilter(SensitiveDataFilter())
    if fmt.strip().lower() == "json":
        handler.setFormatter(JsonLogFormatter())
    else:
        handler.setFormatter(logging.Formatter("%(asctime)s [%(levelname)s] %(name)s: %(message)s"))

    root.handlers.clear()
    root.addHandler(handler)

    app_logger = logging.getLogger("smartams")
    app_logger.setLevel(resolved_level)
    return app_logger
