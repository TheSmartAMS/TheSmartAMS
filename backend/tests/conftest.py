"""Shared pytest fixtures to isolate stateful in-memory singletons between tests."""

from collections.abc import Generator
from pathlib import Path
import sys

BACKEND_ROOT = str(Path(__file__).resolve().parents[1])
if BACKEND_ROOT not in sys.path:
    sys.path.insert(0, BACKEND_ROOT)

import pytest  # noqa: E402
from app.core.rate_limit import rate_limiter  # noqa: E402


@pytest.fixture(autouse=True)
def reset_rate_limiter_per_test() -> Generator[None, None, None]:
    rate_limiter.reset()
    yield
    rate_limiter.reset()
