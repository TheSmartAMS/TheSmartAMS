"""Password hashing (Argon2id), JWT access/refresh tokens, and HMAC Smart ID QR signing."""

from datetime import datetime, timedelta, timezone
import hashlib
import hmac
import secrets
import uuid
from typing import Any

from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError, VerificationError, InvalidHashError
import jwt

from app.core.config import get_settings

_password_hasher = PasswordHasher()


def hash_password(plain_password: str) -> str:
    """Hash a password using Argon2id."""
    return _password_hasher.hash(plain_password)


def verify_password(plain_password: str, password_hash: str) -> bool:
    """Verify a plaintext password against an Argon2id hash."""
    try:
        return _password_hasher.verify(password_hash, plain_password)
    except (VerifyMismatchError, VerificationError, InvalidHashError):
        return False


def create_access_token(
    subject: str,
    role: str,
    extra_claims: dict[str, Any] | None = None,
) -> str:
    settings = get_settings()
    now = datetime.now(timezone.utc)
    payload: dict[str, Any] = {
        "sub": subject,
        "role": role,
        "type": "access",
        "iat": now,
        "exp": now + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES),
    }
    if extra_claims:
        payload.update(extra_claims)
    return jwt.encode(payload, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)


def create_refresh_token(subject: str) -> tuple[str, str, datetime]:
    """Create a refresh JWT and return (token, jti, expires_at)."""
    settings = get_settings()
    now = datetime.now(timezone.utc)
    expires_at = now + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
    jti = uuid.uuid4().hex
    payload: dict[str, Any] = {
        "sub": subject,
        "jti": jti,
        "type": "refresh",
        "iat": now,
        "exp": expires_at,
    }
    token = jwt.encode(payload, settings.JWT_REFRESH_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)
    return token, jti, expires_at


def decode_access_token(token: str) -> dict[str, Any]:
    settings = get_settings()
    payload = jwt.decode(token, settings.JWT_SECRET_KEY, algorithms=[settings.JWT_ALGORITHM])
    if payload.get("type") != "access":
        raise jwt.InvalidTokenError("Invalid access token type")
    return payload


def decode_refresh_token(token: str) -> dict[str, Any]:
    settings = get_settings()
    payload = jwt.decode(token, settings.JWT_REFRESH_SECRET_KEY, algorithms=[settings.JWT_ALGORITHM])
    if payload.get("type") != "refresh":
        raise jwt.InvalidTokenError("Invalid refresh token type")
    return payload


def _qr_hmac_digest(register_no: str, nonce: str, version: int = 1) -> str:
    settings = get_settings()
    message = f"SMARTAMS::V{version}::{register_no.upper()}::{nonce}".encode("utf-8")
    secret = settings.QR_HMAC_SECRET.encode("utf-8")
    return hmac.new(secret, message, hashlib.sha256).hexdigest()[:16].upper()


def sign_qr_token(register_no: str, nonce: str | None = None, version: int = 1) -> str:
    """Generate an HMAC-SHA256 signed Smart ID token bound to a student register number."""
    token_nonce = (nonce or secrets.token_hex(4)).upper()
    sig = _qr_hmac_digest(register_no, token_nonce, version)
    return f"SMARTID-V{version}-{register_no.upper()}-{token_nonce}-{sig}"


def verify_qr_token(token: str, expected_register_no: str | None = None) -> tuple[bool, str | None]:
    """Verify an HMAC-signed Smart ID QR token and return (valid, register_no)."""
    parts = token.strip().split("-")
    if len(parts) != 5 or parts[0] != "SMARTID" or not parts[1].startswith("V"):
        return False, None
    try:
        version = int(parts[1][1:])
    except ValueError:
        return False, None

    reg_no, nonce, provided_sig = parts[2], parts[3], parts[4]
    if expected_register_no and reg_no.upper() != expected_register_no.upper():
        return False, None

    expected_sig = _qr_hmac_digest(reg_no, nonce, version)
    if not hmac.compare_digest(provided_sig.upper(), expected_sig):
        return False, None
    return True, reg_no.upper()
