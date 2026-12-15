"""Cross-platform database backup and verification utility (SQLite & PostgreSQL)."""

import argparse
from datetime import datetime, timezone
from pathlib import Path
import shutil
import sqlite3
import subprocess
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app.core.config import get_settings  # noqa: E402


def backup_sqlite(db_path: Path, out_dir: Path) -> Path:
    if not db_path.exists():
        raise FileNotFoundError(f"SQLite database not found: {db_path}")
    out_dir.mkdir(parents=True, exist_ok=True)
    ts = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    dest = out_dir / f"smartams_sqlite_{ts}.db"

    src = sqlite3.connect(db_path)
    dst = sqlite3.connect(dest)
    try:
        src.backup(dst)
        chk = dst.execute("PRAGMA integrity_check").fetchone()[0]
        if chk != "ok":
            raise RuntimeError(f"SQLite backup integrity check failed: {chk}")
    finally:
        src.close()
        dst.close()
    return dest


def backup_postgres(database_url: str, out_dir: Path, pg_bin_dir: str | None = None) -> Path:
    pg_dump_cmd = str(Path(pg_bin_dir) / "pg_dump") if pg_bin_dir else (shutil.which("pg_dump") or "pg_dump")
    pg_restore_cmd = str(Path(pg_bin_dir) / "pg_restore") if pg_bin_dir else (shutil.which("pg_restore") or "pg_restore")

    out_dir.mkdir(parents=True, exist_ok=True)
    ts = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    dest = out_dir / f"smartams_pg_{ts}.dump"

    # Strip SQLAlchemy "+psycopg" driver suffix for libpq CLI tools
    libpq_url = database_url.replace("postgresql+psycopg://", "postgresql://", 1)
    subprocess.run([pg_dump_cmd, "-Fc", "--no-owner", "-f", str(dest), libpq_url], check=True)
    # Verify archive readability
    subprocess.run([pg_restore_cmd, "--list", str(dest)], check=True, stdout=subprocess.DEVNULL)
    return dest


def main() -> int:
    parser = argparse.ArgumentParser(description="Back up and verify THE SMART AMS database.")
    parser.add_argument("--output-dir", default="backups", help="Directory to write verified backups.")
    parser.add_argument("--pg-bin", default=None, help="Optional PostgreSQL bin directory containing pg_dump/pg_restore.")
    args = parser.parse_args()

    settings = get_settings()
    out_dir = Path(args.output_dir).resolve()
    url = settings.DATABASE_URL

    if url.startswith("sqlite:///"):
        raw_path = url.replace("sqlite:///", "", 1)
        db_path = (Path(__file__).resolve().parents[1] / raw_path).resolve() if not Path(raw_path).is_absolute() else Path(raw_path)
        dest = backup_sqlite(db_path, out_dir)
    elif url.startswith("postgresql"):
        dest = backup_postgres(url, out_dir, pg_bin_dir=args.pg_bin)
    else:
        raise ValueError(f"Unsupported database URL scheme: {settings.masked_database_url}")

    print(f"Verified backup created: {dest}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
