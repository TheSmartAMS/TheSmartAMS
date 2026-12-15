"""Phase 1 security, JWT, RBAC, Smart ID HMAC, and database tests."""

from collections.abc import Generator
import os
from pathlib import Path
import sys

# Configure isolated test SQLite DB before importing app modules
TEST_DB_PATH = Path(__file__).resolve().parent / "test_smartams.db"
os.environ["DATABASE_URL"] = f"sqlite:///{TEST_DB_PATH.as_posix()}"

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi.testclient import TestClient  # noqa: E402
import pytest  # noqa: E402

from app.core.security import sign_qr_token, verify_qr_token  # noqa: E402
from app.db.base import Base  # noqa: E402
from app.db.seed import seed_database  # noqa: E402
from app.db.session import SessionLocal, engine  # noqa: E402
from app.main import app  # noqa: E402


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
    with TestClient(app) as c:
        yield c


def _login(client: TestClient, username: str, password: str, role: str | None = None) -> dict:
    res = client.post("/api/v1/auth/login", json={"username": username, "password": password, "role": role})
    assert res.status_code == 200, res.text
    return res.json()


def _student_login(client: TestClient, reg_no: str, password: str) -> dict:
    res = client.post("/api/v1/auth/student-login", json={"registrationNumber": reg_no, "password": password})
    assert res.status_code == 200, res.text
    return res.json()


def test_health(client: TestClient):
    res = client.get("/api/v1/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"


def test_auth_login_role_check_and_refresh_rotation(client: TestClient):
    # Wrong password rejected
    bad = client.post("/api/v1/auth/login", json={"username": "admin", "password": "wrong"})
    assert bad.status_code == 401

    # Role mismatch rejected
    mismatch = client.post("/api/v1/auth/login", json={"username": "faculty001", "password": "faculty123", "role": "admin"})
    assert mismatch.status_code == 403

    # Student cannot log into staff login
    stu_staff = client.post("/api/v1/auth/login", json={"username": "student001", "password": "student123"})
    assert stu_staff.status_code == 401

    # Valid login + refresh rotation + logout revocation
    tokens = _login(client, "admin", "admin123", "admin")
    assert tokens["user"]["role"] == "admin"

    refreshed = client.post("/api/v1/auth/refresh", json={"refreshToken": tokens["refreshToken"]})
    assert refreshed.status_code == 200
    new_tokens = refreshed.json()
    assert new_tokens["refreshToken"] != tokens["refreshToken"]

    # Old rotated refresh token cannot be reused
    reuse = client.post("/api/v1/auth/refresh", json={"refreshToken": tokens["refreshToken"]})
    assert reuse.status_code == 401

    # Logout revokes new refresh token
    out = client.post("/api/v1/auth/logout", json={"refreshToken": new_tokens["refreshToken"]})
    assert out.status_code == 204
    after_logout = client.post("/api/v1/auth/refresh", json={"refreshToken": new_tokens["refreshToken"]})
    assert after_logout.status_code == 401


def test_student_and_parent_strict_isolation(client: TestClient):
    stu_auth = _student_login(client, "tsams23cse001", "student123")
    stu_headers = {"Authorization": f"Bearer {stu_auth['accessToken']}"}

    # Student only sees their own record
    lst = client.get("/api/v1/students", headers=stu_headers)
    assert lst.status_code == 200
    assert len(lst.json()) == 1
    assert lst.json()[0]["registerNo"] == "TSAMS23CSE001"

    # Student blocked from another student's profile
    other = client.get("/api/v1/students/TSAMS23CSE002", headers=stu_headers)
    assert other.status_code == 403

    # Parent also strictly isolated to linked student
    parent_auth = _login(client, "parent001", "parent123")
    parent_headers = {"Authorization": f"Bearer {parent_auth['accessToken']}"}
    parent_list = client.get("/api/v1/students", headers=parent_headers)
    assert parent_list.status_code == 200
    assert [s["registerNo"] for s in parent_list.json()] == ["TSAMS23CSE001"]
    assert client.get("/api/v1/students/TSAMS23CSE002", headers=parent_headers).status_code == 403


def test_rbac_across_specialized_roles(client: TestClient):
    lib_auth = _login(client, "library001", "library123")
    lib_headers = {"Authorization": f"Bearer {lib_auth['accessToken']}"}

    # Librarian can issue & return books and stock updates
    before_boot = client.get("/api/v1/bootstrap", headers=lib_headers).json()
    bk2 = next(b for b in before_boot["books"] if b["id"] == "BK002")
    avail_before = bk2["available"]

    issue_res = client.post("/api/v1/library/issues", json={"bookId": "BK002", "studentRegNo": "TSAMS23CSE001"}, headers=lib_headers)
    assert issue_res.status_code == 201
    issue_id = issue_res.json()["id"]

    mid_boot = client.get("/api/v1/bootstrap", headers=lib_headers).json()
    assert next(b for b in mid_boot["books"] if b["id"] == "BK002")["available"] == avail_before - 1

    ret_res = client.post(f"/api/v1/library/issues/{issue_id}/return", headers=lib_headers)
    assert ret_res.status_code == 200
    assert ret_res.json()["status"] == "returned"

    # Librarian blocked from creating students or placement drives
    assert client.post("/api/v1/students", json={"name": "Test", "departmentCode": "CSE"}, headers=lib_headers).status_code == 403
    assert client.post("/api/v1/drives", json={
        "company": "X", "jobRole": "Y", "location": "Z", "package": "5 LPA",
        "minCgpa": 7.0, "maxArrears": 0, "minTenth": 60, "minTwelfth": 60,
        "eligibleDepts": ["CSE"], "batch": "2023-2027", "skills": ["Python"],
        "deadline": "2026-09-01", "driveDate": "2026-09-10", "time": "09:00 AM",
        "venue": "Hall", "vacancies": 5, "process": ["Test"], "hrContact": "HR",
    }, headers=lib_headers).status_code == 403

    # HR Placement can create drives
    hr_auth = _login(client, "hr001", "hr123")
    hr_headers = {"Authorization": f"Bearer {hr_auth['accessToken']}"}
    drive_res = client.post("/api/v1/drives", json={
        "company": "Acme AI", "jobRole": "ML Engineer", "location": "Bengaluru", "package": "₹10 LPA",
        "minCgpa": 7.5, "maxArrears": 0, "minTenth": 60, "minTwelfth": 60,
        "eligibleDepts": ["CSE"], "batch": "2023-2027", "skills": ["Python"],
        "deadline": "2026-09-01", "driveDate": "2026-09-10", "time": "09:00 AM",
        "venue": "Hall 1", "vacancies": 10, "process": ["Coding", "HR"], "hrContact": "HR",
    }, headers=hr_headers)
    assert drive_res.status_code == 201
    assert "TSAMS23CSE001" in drive_res.json()["eligibleStudents"]


def test_hmac_qr_token_and_card_replacement(client: TestClient):
    token = sign_qr_token("TSAMS23CSE001")
    valid, reg = verify_qr_token(token)
    assert valid and reg == "TSAMS23CSE001"

    # Tampered signature fails
    tampered = token[:-1] + ("0" if token[-1] != "0" else "1")
    valid_t, _ = verify_qr_token(tampered)
    assert not valid_t

    stu_auth = _student_login(client, "TSAMS23CSE001", "student123")
    stu_headers = {"Authorization": f"Bearer {stu_auth['accessToken']}"}
    admin_auth = _login(client, "admin", "admin123")
    admin_headers = {"Authorization": f"Bearer {admin_auth['accessToken']}"}

    stu = client.get("/api/v1/students/TSAMS23CSE001", headers=stu_headers).json()
    old_token = stu["cardToken"]

    # Verify old token passes
    v1 = client.post("/api/v1/smart-id/verify", json={
        "tokenOrReg": old_token, "module": "Campus Gate", "location": "Main", "deviceId": "SCAN-GATE-01", "action": "CAMPUS ENTRY",
    }, headers=admin_headers)
    assert v1.status_code == 200 and v1.json()["valid"] is True

    # Deactivate & replace card
    deact = client.post("/api/v1/students/TSAMS23CSE001/card/deactivate", headers=stu_headers)
    assert deact.status_code == 200 and deact.json()["cardActive"] is False

    v_deact = client.post("/api/v1/smart-id/verify", json={
        "tokenOrReg": old_token, "module": "Campus Gate", "location": "Main", "deviceId": "SCAN-GATE-01", "action": "CAMPUS ENTRY",
    }, headers=admin_headers)
    assert v_deact.json()["valid"] is False

    rep = client.post("/api/v1/students/TSAMS23CSE001/card/replace", headers=stu_headers)
    assert rep.status_code == 200
    new_token = rep.json()["cardToken"]
    assert new_token != old_token

    # Old token stays invalid; new token passes
    v_old = client.post("/api/v1/smart-id/verify", json={
        "tokenOrReg": old_token, "module": "Campus Gate", "location": "Main", "deviceId": "SCAN-GATE-01", "action": "CAMPUS ENTRY",
    }, headers=admin_headers)
    assert v_old.json()["valid"] is False

    v_new = client.post("/api/v1/smart-id/verify", json={
        "tokenOrReg": new_token, "module": "Campus Gate", "location": "Main", "deviceId": "SCAN-GATE-01", "action": "CAMPUS ENTRY",
    }, headers=admin_headers)
    assert v_new.json()["valid"] is True


def test_certificate_admin_approval_workflow(client: TestClient):
    stu_auth = _student_login(client, "TSAMS23CSE001", "student123")
    stu_headers = {"Authorization": f"Bearer {stu_auth['accessToken']}"}
    admin_auth = _login(client, "admin", "admin123")
    admin_headers = {"Authorization": f"Bearer {admin_auth['accessToken']}"}

    applied = client.post("/api/v1/certificates", json={"type": "Bonafide Certificate"}, headers=stu_headers)
    assert applied.status_code == 201
    cert_id = applied.json()["id"]

    # Student cannot approve own certificate
    assert client.patch(f"/api/v1/certificates/{cert_id}", json={"status": "approved"}, headers=stu_headers).status_code == 403

    # Admin can approve
    approved = client.patch(f"/api/v1/certificates/{cert_id}", json={"status": "approved"}, headers=admin_headers)
    assert approved.status_code == 200
    assert approved.json()["status"] == "approved"
