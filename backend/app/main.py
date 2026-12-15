"""FastAPI application entrypoint for THE SMART AMS."""

from contextlib import asynccontextmanager
import re
import time
import uuid
from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.core.config import get_settings, validate_runtime_settings
from app.core.logging_config import configure_logging
from app.core.rate_limit import rate_limiter
from app.db.base import Base
from app.db.seed import seed_database
from app.db.session import SessionLocal, engine
from app.routers import academics, analytics, auth, erp, intelligence, portal, smart_id, students

settings = get_settings()
logger = configure_logging(settings.LOG_LEVEL, settings.LOG_FORMAT)

AUTH_RATE_LIMITED_PATHS = {"/api/v1/auth/login", "/api/v1/auth/student-login", "/api/v1/auth/refresh"}
SCAN_RATE_LIMITED_PATHS = {"/api/v1/smart-id/verify", "/api/v1/smart-id/scan"}
SAFE_REQUEST_ID_RE = re.compile(r"^[A-Za-z0-9\-_.]{8,64}$")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    validate_runtime_settings(settings)
    env = settings.ENVIRONMENT.strip().lower()
    logger.info(
        "Starting %s (env=%s, db=%s, docs=%s, rate_limiter=process-local)",
        settings.APP_NAME,
        env,
        settings.masked_database_url,
        settings.docs_enabled,
    )
    if env == "production":
        logger.info(
            "Deployment note: enforce Nginx ingress limit_req or Redis rate limiting when running multiple Uvicorn workers."
        )
    # In production/staging, schema migrations must run via `alembic upgrade head` before boot.
    if env not in {"production", "staging"}:
        Base.metadata.create_all(bind=engine)
    if settings.AUTO_SEED:
        if env == "production":
            logger.warning("AUTO_SEED=true ignored in production environment; manage production accounts securely.")
        else:
            with SessionLocal() as db:
                seed_database(db)
    yield
    logger.info("Shutting down %s", settings.APP_NAME)


app = FastAPI(
    title=settings.APP_NAME,
    version="1.0.0",
    docs_url="/docs" if settings.docs_enabled else None,
    redoc_url="/redoc" if settings.docs_enabled else None,
    openapi_url="/openapi.json" if settings.docs_enabled else None,
    lifespan=lifespan,
)


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    req_id = getattr(request.state, "request_id", uuid.uuid4().hex[:12])
    logger.exception(
        "Unhandled server exception on %s %s",
        request.method,
        request.url.path,
        extra={"request_id": req_id, "method": request.method, "path": request.url.path, "status_code": 500},
    )
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"detail": "Internal server error", "requestId": req_id},
        headers={"X-Request-ID": req_id},
    )


@app.middleware("http")
async def security_and_rate_limit_middleware(request: Request, call_next):
    raw_req_id = request.headers.get("X-Request-ID", "").strip()
    req_id = raw_req_id if SAFE_REQUEST_ID_RE.match(raw_req_id) else uuid.uuid4().hex[:16]
    request.state.request_id = req_id
    started = time.perf_counter()

    path = request.url.path
    client_ip = request.client.host if request.client else "unknown"
    forwarded_for = request.headers.get("X-Forwarded-For", "").split(",")[0].strip()
    client_key = forwarded_for or client_ip

    if settings.RATE_LIMIT_ENABLED and request.method == "POST":
        if path in AUTH_RATE_LIMITED_PATHS:
            allowed, retry_after = rate_limiter.check(
                client_key,
                "auth",
                settings.AUTH_RATE_LIMIT_MAX_REQUESTS,
                settings.AUTH_RATE_LIMIT_WINDOW_SECONDS,
            )
            if not allowed:
                return JSONResponse(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    content={"detail": "Too many authentication requests. Please try again later."},
                    headers={"Retry-After": str(retry_after), "X-Request-ID": req_id},
                )
        elif path in SCAN_RATE_LIMITED_PATHS:
            allowed, retry_after = rate_limiter.check(
                client_key,
                "scan",
                settings.SCAN_RATE_LIMIT_MAX_REQUESTS,
                settings.SCAN_RATE_LIMIT_WINDOW_SECONDS,
            )
            if not allowed:
                return JSONResponse(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    content={"detail": "Scan rate limit exceeded. Please slow down."},
                    headers={"Retry-After": str(retry_after), "X-Request-ID": req_id},
                )

    response = await call_next(request)
    duration_ms = round((time.perf_counter() - started) * 1000.0, 2)

    response.headers.setdefault("X-Request-ID", req_id)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    response.headers.setdefault("Permissions-Policy", "camera=(self), microphone=(), geolocation=()")
    if settings.HSTS_ENABLED:
        response.headers.setdefault("Strict-Transport-Security", "max-age=31536000; includeSubDomains")
    if path.startswith("/api/v1/auth/"):
        response.headers.setdefault("Cache-Control", "no-store")

    if not path.startswith("/api/v1/health") or response.status_code >= 400:
        logger.info(
            "%s %s -> %s (%.2fms)",
            request.method,
            path,
            response.status_code,
            duration_ms,
            extra={
                "request_id": req_id,
                "method": request.method,
                "path": path,
                "status_code": response.status_code,
                "duration_ms": duration_ms,
                "client_ip": client_key,
            },
        )
    return response


if "*" not in settings.allowed_host_list:
    app.add_middleware(TrustedHostMiddleware, allowed_hosts=settings.allowed_host_list)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "X-Request-ID"],
)

app.include_router(auth.router)
app.include_router(students.router)
app.include_router(smart_id.router)
app.include_router(academics.router)
app.include_router(erp.router)
app.include_router(intelligence.router)
app.include_router(portal.router)
app.include_router(analytics.router)


@app.get("/api/v1/health", tags=["Health"])
def health_check():
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        return {
            "status": "ok",
            "service": settings.APP_NAME,
            "environment": settings.ENVIRONMENT,
            "database": "connected",
        }
    except SQLAlchemyError:
        return JSONResponse(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            content={
                "status": "degraded",
                "service": settings.APP_NAME,
                "environment": settings.ENVIRONMENT,
                "database": "unavailable",
            },
        )


@app.get("/api/v1/health/live", tags=["Health"])
def liveness_check():
    return {"status": "alive", "service": settings.APP_NAME}


@app.get("/api/v1/health/ready", tags=["Health"])
def readiness_check():
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
            revision = None
            try:
                revision = conn.execute(text("SELECT version_num FROM alembic_version LIMIT 1")).scalar()
            except SQLAlchemyError:
                revision = None
        return {
            "status": "ready",
            "service": settings.APP_NAME,
            "database": "connected",
            "migrationRevision": revision or "untracked",
        }
    except SQLAlchemyError:
        return JSONResponse(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            content={
                "status": "not_ready",
                "service": settings.APP_NAME,
                "database": "unavailable",
            },
        )
