# THE SMART AMS — Production Deployment & Operations Guide

## 1. System Architecture

THE SMART AMS uses a decoupled full-stack web architecture:

```text
Browser Client
  │
  ▼ HTTPS (TLS terminated at Reverse Proxy / Load Balancer)
Frontend Container (Nginx 1.27 Alpine, port 80)
  ├── Static React 19 + TypeScript SPA (/usr/share/nginx/html)
  └── /api/* reverse proxy ──► Backend Container (FastAPI + Uvicorn, port 8000)
                                 ├── Auth / RBAC / Rate Limiter / Security Headers
                                 ├── Academic, ERP, Analytics & Phase 3 Algorithms
                                 └── SQLAlchemy 2.x + Alembic ──► PostgreSQL 16+ (or 18+)
                                                                  (Persistent Volume: postgres_data)
```

- **Local Development:** Vite dev server (`:5173`) proxies `/api/*` to FastAPI (`:8000`) backed by SQLite (`backend/smartams_dev.db`) or PostgreSQL.
- **Production:** PostgreSQL is mandatory (`ENVIRONMENT=production` rejects SQLite, default secrets, `DEBUG=true`, wildcard CORS, and Swagger docs).
- **Algorithms & Pending Modules:** The 6 intelligence modules (Workload Optimizer, CSP Timetable, CO Attainment, Academic Performance ML, Attendance Shortage Projection, Smart Library Recommendations) preserve full DB persistence; **SLEPA remains pending** until official institutional methodology is provided.

---

## 2. Prerequisites

- **Containerized Deployment (Recommended):** Docker Engine `>= 24.x` and Docker Compose `v2.x`.
- **Direct Host Deployment (Alternative):**
  - Python `3.11+` (`pip`, `venv`)
  - Node.js `22.x` + `npm`
  - PostgreSQL `16+` (verified compatible with PostgreSQL `18.4`)
  - Reverse proxy (Nginx / Caddy / Cloud ALB) terminating TLS (`HTTPS`).

---

## 3. Environment Variables

Configuration templates (zero secrets committed):
- Root Compose / Frontend template: [`.env.example`](../.env.example)
- Staging Compose / Frontend template: [`.env.staging.example`](../.env.staging.example)
- Backend Development template: [`backend/.env.example`](../backend/.env.example)
- Backend Staging template: [`backend/.env.staging.example`](../backend/.env.staging.example)
- Backend Production template: [`backend/.env.production.example`](../backend/.env.production.example)

Generate 3 distinct 48-byte URL-safe cryptographic keys before deploying:

```bash
python -c "import secrets; [print(secrets.token_urlsafe(48)) for _ in range(3)]"
```

| Variable | Required in Prod | Default / Example | Purpose |
|---|---|---|---|
| `ENVIRONMENT` | Yes | `production` | Enforces fail-closed validation, disables Swagger docs & demo auto-seeding |
| `DEBUG` | Yes | `false` | Rejected by startup validator if `true` in `production`/`staging` |
| `DATABASE_URL` | Yes | `postgresql+psycopg://user:pass@postgres:5432/smartams` | SQLAlchemy DSN (SQLite forbidden in `production`) |
| `JWT_SECRET_KEY` | Yes | *(>= 32 random chars)* | Access JWT signing secret |
| `JWT_REFRESH_SECRET_KEY` | Yes | *(>= 32 random chars)* | Refresh JWT signing secret (must differ from access & QR keys) |
| `QR_HMAC_SECRET` | Yes | *(>= 32 random chars)* | Smart ID HMAC verification secret (distinct from JWT secrets) |
| `CORS_ORIGINS` | Yes | `https://ams.yourinstitution.edu` | Exact allowed frontend origin(s); `*` forbidden |
| `ALLOWED_HOSTS` | Recommended | `ams.yourinstitution.edu,api.yourinstitution.edu` | Enforced via `TrustedHostMiddleware` when not `*` |
| `AUTO_SEED` | Yes | `false` | Ignored automatically when `ENVIRONMENT=production` |
| `ENABLE_API_DOCS` | Yes | `false` | Cannot be `true` in `production` |
| `HSTS_ENABLED` | Behind HTTPS | `true` | Adds `Strict-Transport-Security` header (`false` for HTTP local testing) |
| `LOG_LEVEL` / `LOG_FORMAT` | No | `INFO` / `json` | Structured redacted stdout JSON logging |
| `VITE_API_BASE_URL` | Frontend | *(empty string)* | Empty for same-origin `/api` proxy; set origin if API is on a separate subdomain |

---

## 4. Docker Build & Startup

1. Copy `.env.example` to `.env` at the project root and populate strong secrets (`POSTGRES_PASSWORD`, `JWT_SECRET_KEY`, `JWT_REFRESH_SECRET_KEY`, `QR_HMAC_SECRET`, `CORS_ORIGINS`, `ALLOWED_HOSTS`):

   ```bash
   cp .env.example .env
   ```

2. Validate Compose syntax and build images:

   ```bash
   docker compose config
   docker compose build
   ```

3. Start PostgreSQL, run Alembic migrations automatically in the backend entrypoint, and launch the Nginx frontend:

   ```bash
   docker compose up -d
   docker compose ps
   docker compose logs -f backend
   ```

- Persistent volumes created automatically:
  - `postgres_data`: PostgreSQL database files.
  - `backend_backups`: Persistent storage for database backups inside `/app/backups`.

---

## 5. PostgreSQL Configuration & Migrations

When running outside Docker or managing PostgreSQL directly:

1. Create dedicated database and least-privilege user:

   ```sql
   CREATE USER smartams_app WITH PASSWORD 'YOUR_STRONG_PASSWORD';
   CREATE DATABASE smartams OWNER smartams_app;
   ```

2. Apply versioned Alembic migrations (**never** rely on `create_all` in production):

   ```bash
   cd backend
   alembic upgrade head
   alembic current
   alembic check
   ```

3. Create institutional accounts cleanly rather than enabling `AUTO_SEED` in production.

---

## 6. Direct Host Production Procedure (Non-Docker)

1. Build frontend bundle:

   ```bash
   npm ci
   npm run build
   ```

2. Serve `dist/` with Nginx using [`deploy/nginx.conf`](../deploy/nginx.conf) (adjust `proxy_pass` and configure TLS/Certbot on `443`).
3. Install backend Python environment & run Uvicorn behind systemd/supervisor:

   ```bash
   cd backend
   python -m venv .venv
   . .venv/bin/activate
   pip install -r requirements.txt
   alembic upgrade head
   uvicorn app.main:app --host 127.0.0.1 --port 8000 --workers 4 --proxy-headers
   ```

---

## 7. Health Checks & Monitoring

| Endpoint | Purpose | Expected Healthy Output | Failure Behavior |
|---|---|---|---|
| `GET /api/v1/health` | Primary DB + service probe | HTTP `200` (`status: ok`, `database: connected`) | HTTP `503` (`database: unavailable`, no DSN leak) |
| `GET /api/v1/health/live` | Process liveness probe | HTTP `200` (`status: alive`) | Process unresponsive |
| `GET /api/v1/health/ready` | DB connectivity + Alembic head check | HTTP `200` (`status: ready`, `migrationRevision`) | HTTP `503` (`status: not_ready`) |
| `GET /nginx-health` | Frontend container Nginx probe | HTTP `200` (`healthy`) | Container unhealthy |

- Every API response includes `X-Request-ID`, correlated with JSON stdout logs (`request_id`, `method`, `path`, `status_code`, `duration_ms`).
- Logs filter out JWT Bearer tokens, `eyJ...` strings, URL credentials, and password fields automatically.

---

## 8. Database Backup & Restore Procedure

### Automated Backup Utility
[`backend/scripts/backup_db.py`](../backend/scripts/backup_db.py) supports both SQLite (`PRAGMA integrity_check`) and PostgreSQL (`pg_dump -Fc` + `pg_restore --list` verification):

```bash
# Inside backend venv or container:
python scripts/backup_db.py --output-dir ./backups
```

### PostgreSQL Manual Backup & Restore

```bash
# Backup (custom compressed archive)
pg_dump -Fc --no-owner -U smartams_app -h localhost -d smartams -f smartams_pg_backup.dump

# Verify archive contents before relying on backup
pg_restore --list smartams_pg_backup.dump

# Restore into clean target database
createdb -U smartams_app smartams_restore
pg_restore --no-owner --clean --if-exists -U smartams_app -d smartams_restore smartams_pg_backup.dump
alembic upgrade head
```

---

## 9. Troubleshooting

- **Backend refuses to start in `production` mode:** Inspect `validate_runtime_settings` log message — usually caused by `DEBUG=true`, SQLite `DATABASE_URL`, wildcard `CORS_ORIGINS=*`, missing/short `<32`-char secret, or identical secrets across JWT Access, JWT Refresh, and QR HMAC keys.
- **`403` or `Invalid Host header`:** Add the public domain/IP (and `backend` if internal healthcheck hits by hostname) to `ALLOWED_HOSTS`.
- **Frontend `/api` requests return `502 Bad Gateway` in Docker:** Confirm `backend` service passes `/api/v1/health/ready` (`docker compose logs backend`) and both containers share `smartams_net`.
- **CORS error on browser login:** Ensure `CORS_ORIGINS` matches the exact scheme, hostname, and port in the browser address bar (no trailing slash).

---

## 10. Rate Limiting Architecture (Single-Worker vs. Multi-Worker)

THE SMART AMS enforces two complementary layers of rate limiting:

1. **Single-Worker Mode (`--workers 1`):**
   - FastAPI's in-memory `SlidingWindowRateLimiter` (`backend/app/core/rate_limit.py`) protects `/api/v1/auth/login`, `/api/v1/auth/student-login`, `/api/v1/auth/refresh` (`AUTH_RATE_LIMIT_MAX_REQUESTS`), and `/api/v1/smart-id/*` (`SCAN_RATE_LIMIT_MAX_REQUESTS`) with bounded memory eviction (`max_buckets=10000`).
2. **Multi-Worker Single-Host / Docker Compose (`--workers > 1`):**
   - `SlidingWindowRateLimiter` is process-local. When running multiple Uvicorn workers on one host or container, [`deploy/nginx.conf`](../deploy/nginx.conf) enforces shared ingress-level `limit_req_zone` throttling returning HTTP `429`:
     - `smartams_auth_limit`: `10r/m` (`burst=10 nodelay`) on `/api/v1/auth/(login|student-login|refresh)`
     - `smartams_scan_limit`: `120r/m` (`burst=30 nodelay`) on `/api/v1/smart-id/(verify|scan)`
     - `smartams_api_limit`: `60r/s` (`burst=40 nodelay`) on `/api/`
3. **Multi-Node High-Availability Clusters:**
   - Replace process-local rate tracking with a shared Redis sliding-window store or distributed WAF/load-balancer rate rules.

---

## 11. Staging Deployment, HTTPS/Domain & Rollback Procedures

### Staging Isolation Requirements
- Use [`.env.staging.example`](../.env.staging.example) (Docker Compose) or [`backend/.env.staging.example`](../backend/.env.staging.example) (direct host) as the starting template.
- Provision a dedicated staging PostgreSQL database (`smartams_staging`) and separate cryptographic keys — **never** connect staging to production databases or reuse production JWT/QR keys.
- Keep `DEBUG=false`, `AUTO_SEED=false`, and `ENABLE_API_DOCS=false` in staging; set `HSTS_ENABLED=false` only when terminating plain HTTP on a local staging host.

### PostgreSQL Connection & Pool Requirements
- Minimum supported engine: PostgreSQL `16+` (verified up to PostgreSQL `18.4`).
- Recommended pool configuration per Uvicorn worker:
  - Staging: `DB_POOL_SIZE=10`, `DB_MAX_OVERFLOW=15`, `DB_POOL_RECYCLE=1800`
  - Production: `DB_POOL_SIZE=15`, `DB_MAX_OVERFLOW=25`, `DB_POOL_RECYCLE=1800`
  - Ensure PostgreSQL `max_connections` exceeds `workers × (DB_POOL_SIZE + DB_MAX_OVERFLOW) + admin_reserve`.
- When connecting to a managed or remote PostgreSQL server, append `?sslmode=require` (or `verify-full`) to `DATABASE_URL`.

### HTTPS, Domain & TLS Termination
- `deploy/nginx.conf` listens on HTTP port `80` inside the frontend container for reverse-proxy / TLS-offload termination (Cloud ALB, Traefik, or host Nginx + Let's Encrypt/Certbot):
  1. Point your domain (`ams.yourinstitution.edu`) DNS `A`/`AAAA` record to the TLS reverse proxy / load balancer (not directly to raw container ports).
  2. Terminate TLS 1.2/1.3 (`443 ssl http2`), forward `Host`, `X-Real-IP`, `X-Forwarded-For`, and `X-Forwarded-Proto: https` upstream to container port `8080` (or frontend container `80`), and redirect HTTP `:80` to HTTPS `:443`.
  3. Set `CORS_ORIGINS=https://ams.yourinstitution.edu`, `ALLOWED_HOSTS=ams.yourinstitution.edu`, and `HSTS_ENABLED=true` once TLS is active.

### Deployment & Rollback Procedure
**Controlled Deployment Order:**
1. Create and verify a pre-deployment backup (`python scripts/backup_db.py --output-dir ./backups` or `pg_dump -Fc ... && pg_restore --list ...`).
2. Pull the pinned release commit/image and verify `.github/workflows/ci.yml` checks passed.
3. Run schema migrations (`alembic upgrade head && alembic check`).
4. Start/reload services and confirm `GET /api/v1/health/ready` returns HTTP `200` (`"status": "ready"`) and `/nginx-health` returns `200`.

**Rollback Procedure (Zero-Data-Loss):**
1. Stop incoming traffic or scale down application workers (`docker compose stop backend frontend`).
2. If a release introduced schema changes, restore the pre-deployment PostgreSQL archive into a clean target database (`pg_restore --no-owner --clean --if-exists ...`) or revert migrations (`alembic downgrade <previous_revision>`) only when data changes are reversible.
3. Redeploy the previous known-good release tag/image (`git checkout <previous_tag>` / `docker compose up -d`).
4. Re-verify `GET /api/v1/health/ready`, `alembic current`, core record counts, and login flow before reopening traffic.

### Reproducible CI & Docker Verification
Run the automated CI pipeline in GitHub Actions ([`.github/workflows/ci.yml`](../.github/workflows/ci.yml)) via `push`, `pull_request`, or `workflow_dispatch`, or execute the local Docker Compose verification sequence on any Docker-enabled host:

```bash
cp .env.staging.example .env
# Replace placeholder secrets in .env before starting
docker compose config -q
docker compose build
docker compose up -d
curl -fsS http://127.0.0.1:8080/nginx-health
curl -fsS http://127.0.0.1:8080/api/v1/health/ready
curl -s -o /dev/null -w "docs=%{http_code}\n" http://127.0.0.1:8000/docs   # expects 404
docker compose down
```

---

## 12. Production Security Checklist

- [ ] `ENVIRONMENT=production`, `DEBUG=false`, `AUTO_SEED=false`, `ENABLE_API_DOCS=false`.
- [ ] Three unique `>= 32`-character random values set for `JWT_SECRET_KEY`, `JWT_REFRESH_SECRET_KEY`, `QR_HMAC_SECRET`.
- [ ] Production frontend built via `npm run build` (`import.meta.env.DEV === false` strips demo quick-login credentials cleanly).
- [ ] `DATABASE_URL` points to PostgreSQL with strong non-default password and least-privilege DB role.
- [ ] `CORS_ORIGINS` restricted to exact HTTPS origin(s); `ALLOWED_HOSTS` set to production hostnames.
- [ ] TLS (`HTTPS`) enabled at Nginx/load balancer and `HSTS_ENABLED=true`.
- [ ] `.env` and `backend/.env` excluded from git (`git status` shows no secret files tracked).
- [ ] Scheduled daily `pg_dump` backups verified with `pg_restore --list` stored off-instance.
- [ ] Alembic revision confirmed at head (`alembic current` -> `6cbb14cbfaf0 (head)`) with `alembic check` clean.
