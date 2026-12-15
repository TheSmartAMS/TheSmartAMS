"""Phase 4B tests: Research, Events, Clubs, InstitutionSettings, StudentCreate options, targeted notifications & triggers."""

from collections.abc import Generator
import os
from pathlib import Path
import sys

TEST_DB_PATH = Path(__file__).resolve().parent / "test_smartams_phase4b.db"
os.environ["DATABASE_URL"] = f"sqlite:///{TEST_DB_PATH.as_posix()}"

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi.testclient import TestClient  # noqa: E402
import pytest  # noqa: E402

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


def _headers(client: TestClient, username: str, password: str) -> dict[str, str]:
    res = client.post("/api/v1/auth/login", json={"username": username, "password": password})
    assert res.status_code == 200, res.text
    return {"Authorization": f"Bearer {res.json()['accessToken']}"}


def _student_headers(client: TestClient, reg_no: str, password: str) -> dict[str, str]:
    res = client.post("/api/v1/auth/student-login", json={"registrationNumber": reg_no, "password": password})
    assert res.status_code == 200, res.text
    return {"Authorization": f"Bearer {res.json()['accessToken']}"}


def test_student_create_configurable_academic_fields_and_defaults(client: TestClient):
    admin_h = _headers(client, "admin", "admin123")

    # Backward-compatible defaults when omitted
    default_stu = client.post(
        "/api/v1/students",
        json={"name": "Default Cohort", "departmentCode": "CSE", "section": "A"},
        headers=admin_h,
    )
    assert default_stu.status_code == 201, default_stu.text
    d = default_stu.json()
    assert d["year"] == 4
    assert d["semester"] == 7
    assert d["arrearCount"] == 0

    # Explicit year/semester/admissionYear/arrearCount
    custom_stu = client.post(
        "/api/v1/students",
        json={
            "name": "First Year Case",
            "departmentCode": "IT",
            "section": "B",
            "admissionYear": 2026,
            "year": 1,
            "semester": 1,
            "arrearCount": 2,
            "cgpa": 6.5,
            "attendance": 78,
        },
        headers=admin_h,
    )
    assert custom_stu.status_code == 201, custom_stu.text
    c = custom_stu.json()
    assert c["year"] == 1
    assert c["semester"] == 1
    assert c["admissionYear"] == 2026
    assert c["batch"] == "2026-2030"
    assert c["arrearCount"] == 2


def test_research_events_clubs_and_institution_settings_persistence_and_rbac(client: TestClient):
    admin_h = _headers(client, "admin", "admin123")
    fac_h = _headers(client, "faculty001", "faculty123")
    stu_h = _student_headers(client, "TSAMS23CSE001", "student123")

    # Bootstrap contains all Phase 4B datasets
    boot = client.get("/api/v1/bootstrap", headers=stu_h)
    assert boot.status_code == 200
    boot_data = boot.json()
    assert len(boot_data["research"]) >= 8
    assert len(boot_data["events"]) >= 10
    assert len(boot_data["clubs"]) >= 11
    assert boot_data["institutionSettings"]["institutionName"] == "THE SMART AMS"

    # Research CRUD + RBAC
    assert client.post("/api/v1/research", json={"title": "Blocked", "type": "Patent", "author": "Stu", "departmentCode": "CSE", "year": 2026}, headers=stu_h).status_code == 403
    res_add = client.post(
        "/api/v1/research",
        json={"title": "Phase 4B Edge AI Survey", "type": "Publication", "author": "Dr. R. Senthil Kumar", "departmentCode": "CSE", "year": 2026},
        headers=fac_h,
    )
    assert res_add.status_code == 201
    assert any(r["title"] == "Phase 4B Edge AI Survey" for r in client.get("/api/v1/research", headers=stu_h).json())

    # Events: create (exec/HOD only) + student register/unregister
    assert client.post("/api/v1/events", json={"title": "X", "type": "Workshop", "date": "2026-09-01", "venue": "Hall", "organizer": "CSE"}, headers=stu_h).status_code == 403
    ev_create = client.post(
        "/api/v1/events",
        json={"title": "Cloud Native Summit", "type": "Summit", "date": "2026-10-10", "venue": "Auditorium", "organizer": "CSE", "description": "Microservices day"},
        headers=admin_h,
    )
    assert ev_create.status_code == 201
    ev_id = ev_create.json()["id"]

    reg = client.post(f"/api/v1/events/{ev_id}/register", headers=stu_h)
    assert reg.status_code == 200 and reg.json()["registered"] is True and reg.json()["registrationCount"] == 1
    unreg = client.delete(f"/api/v1/events/{ev_id}/register", headers=stu_h)
    assert unreg.status_code == 200 and unreg.json()["registered"] is False and unreg.json()["registrationCount"] == 0

    # Clubs: create + student join/leave
    club_create = client.post(
        "/api/v1/clubs",
        json={"name": "Quantum Computing Club", "category": "Technical", "coordinator": "Dr. M. Priya", "description": "Qiskit & algorithms"},
        headers=admin_h,
    )
    assert club_create.status_code == 201
    club_id = club_create.json()["id"]

    joined = client.post(f"/api/v1/clubs/{club_id}/join", headers=stu_h)
    assert joined.status_code == 200 and joined.json()["joined"] is True and joined.json()["members"] == 1
    left = client.delete(f"/api/v1/clubs/{club_id}/join", headers=stu_h)
    assert left.status_code == 200 and left.json()["joined"] is False and left.json()["members"] == 0

    # Institution Settings: RBAC + persistence
    assert client.put(
        "/api/v1/settings/institution",
        json={"institutionName": "Unauthorized", "academicYear": "2026-2027", "currentSemesterMode": "odd", "attendanceThresholdPct": 75},
        headers=fac_h,
    ).status_code == 403

    updated_set = client.put(
        "/api/v1/settings/institution",
        json={"institutionName": "THE SMART AMS", "academicYear": "2026-2027", "currentSemesterMode": "even", "attendanceThresholdPct": 80},
        headers=admin_h,
    )
    assert updated_set.status_code == 200
    assert updated_set.json()["currentSemesterMode"] == "even"
    assert updated_set.json()["attendanceThresholdPct"] == 80.0
    # Restore default threshold cleanly
    client.put(
        "/api/v1/settings/institution",
        json={"institutionName": "THE SMART AMS", "academicYear": "2026-2027", "currentSemesterMode": "odd", "attendanceThresholdPct": 75},
        headers=admin_h,
    )


def test_targeted_notifications_per_user_read_isolation_and_triggers(client: TestClient):
    admin_h = _headers(client, "admin", "admin123")
    fac_h = _headers(client, "faculty001", "faculty123")
    lib_h = _headers(client, "library001", "library123")
    stu_h = _student_headers(client, "TSAMS23CSE001", "student123")

    # Faculty cannot send global institutional broadcasts without target
    assert client.post(
        "/api/v1/notifications",
        json={"title": "Global Campus Holiday", "message": "Tomorrow holiday", "type": "general"},
        headers=fac_h,
    ).status_code == 403

    # Faculty can target students in department
    targeted = client.post(
        "/api/v1/notifications",
        json={
            "title": "CSE Lab Viva Schedule",
            "message": "CSE viva starts at 10 AM.",
            "type": "exam",
            "targetRole": "student",
            "departmentCode": "CSE",
            "priority": "high",
        },
        headers=fac_h,
    )
    assert targeted.status_code == 201
    t_id = targeted.json()["id"]

    # Student sees targeted notice; librarian does not
    assert any(n["id"] == t_id for n in client.get("/api/v1/notifications", headers=stu_h).json())
    assert not any(n["id"] == t_id for n in client.get("/api/v1/notifications", headers=lib_h).json())

    # Admin global broadcast -> per-user read isolation between admin and faculty
    bcast = client.post(
        "/api/v1/notifications",
        json={"title": "NAAC Peer Visit", "message": "Accreditation schedule published.", "type": "general"},
        headers=admin_h,
    )
    assert bcast.status_code == 201
    b_id = bcast.json()["id"]

    # Student marks broadcast as read
    mark = client.patch(f"/api/v1/notifications/{b_id}/read", headers=stu_h)
    assert mark.status_code == 200 and mark.json()["read"] is True

    # Student sees read=True, while faculty & admin still see read=False (per-user isolation)
    stu_item = next(n for n in client.get("/api/v1/notifications", headers=stu_h).json() if n["id"] == b_id)
    fac_item = next(n for n in client.get("/api/v1/notifications", headers=fac_h).json() if n["id"] == b_id)
    assert stu_item["read"] is True
    assert fac_item["read"] is False

    # Automated trigger checks:
    # 1) Leave request approved triggers targeted notification for student
    lr = client.post("/api/v1/leaves", json={"from": "2026-10-01", "to": "2026-10-02", "reason": "Symposium"}, headers=stu_h)
    assert lr.status_code == 201
    assert client.patch(f"/api/v1/leaves/{lr.json()['id']}", json={"status": "approved"}, headers=admin_h).status_code == 200

    # 2) Certificate status -> ready triggers high-priority notification
    cert = client.post("/api/v1/certificates", json={"type": "Bonafide Certificate"}, headers=stu_h)
    assert cert.status_code == 201
    assert client.patch(f"/api/v1/certificates/{cert.json()['id']}", json={"status": "ready"}, headers=admin_h).status_code == 200

    # 3) Book issue triggers library notification
    iss = client.post("/api/v1/library/issues", json={"bookId": "BK003", "studentRegNo": "TSAMS23CSE001"}, headers=lib_h)
    assert iss.status_code == 201

    stu_notifs = client.get("/api/v1/notifications", headers=stu_h).json()
    titles = [n["title"] for n in stu_notifs]
    assert any("Leave Request Approved" in t for t in titles)
    assert any("Certificate Update" in t for t in titles)
    assert any("Book Issued" in t for t in titles)
