"""Phase 2 tests: Academic CRUD, timetable clashes, attendance sessions, marks/GPA, and ERP persistence."""

from collections.abc import Generator
import os
from pathlib import Path
import sys

TEST_DB_PATH = Path(__file__).resolve().parent / "test_smartams_phase2.db"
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


def test_student_full_crud_and_rbac(client: TestClient):
    admin_h = _headers(client, "admin", "admin123")
    fac_h = _headers(client, "faculty001", "faculty123")

    created = client.post("/api/v1/students", json={
        "name": "Phase2 Test Student", "departmentCode": "CSE", "section": "A", "cgpa": 8.75, "attendance": 90,
    }, headers=admin_h)
    assert created.status_code == 201
    reg = created.json()["registerNo"]

    # Faculty cannot edit student master record
    assert client.patch(f"/api/v1/students/{reg}", json={"cgpa": 9.1}, headers=fac_h).status_code == 403

    # Admin updates student & toggles status
    updated = client.patch(f"/api/v1/students/{reg}", json={"cgpa": 9.15, "status": "inactive"}, headers=admin_h)
    assert updated.status_code == 200
    assert updated.json()["cgpa"] == 9.15
    assert updated.json()["status"] == "inactive"


def test_faculty_subject_and_timetable_clash_detection(client: TestClient):
    admin_h = _headers(client, "admin", "admin123")
    fac_h = _headers(client, "faculty001", "faculty123")

    # Add & delete faculty
    fac_res = client.post("/api/v1/faculty", json={
        "name": "Dr. Test Faculty", "departmentCode": "CSE", "email": "testfac@smartams.edu.in",
    }, headers=admin_h)
    assert fac_res.status_code == 201
    fac_id = fac_res.json()["id"]
    assert client.delete(f"/api/v1/faculty/{fac_id}", headers=admin_h).status_code == 204

    # Add subject
    subj_res = client.post("/api/v1/subjects", json={
        "code": "CS899", "name": "Quantum Computing", "departmentCode": "CSE", "semester": 8, "credits": 3,
    }, headers=admin_h)
    assert subj_res.status_code == 201

    # Timetable clash detection: CSE Y4 S7 A already has Monday P1
    clash = client.post("/api/v1/timetable/slots", json={
        "day": "Monday", "period": 1, "time": "09:00 - 09:50",
        "subject": "Quantum Computing", "subjectCode": "CS899",
        "faculty": "Dr. K. Lavanya", "room": "CSE-399",
        "departmentCode": "CSE", "year": 4, "semester": 7, "section": "A", "type": "regular",
    }, headers=fac_h)
    assert clash.status_code == 409

    # Valid free slot succeeds (IT Y3 S5 A Monday P1, different faculty & room)
    ok_slot = client.post("/api/v1/timetable/slots", json={
        "day": "Monday", "period": 1, "time": "09:00 - 09:50",
        "subject": "Web Programming", "subjectCode": "IT501",
        "faculty": "Dr. K. Lavanya", "room": "IT-201",
        "departmentCode": "IT", "year": 3, "semester": 5, "section": "A", "type": "regular",
    }, headers=fac_h)
    assert ok_slot.status_code == 201

    # Same faculty in another class at Monday P1 triggers 409 faculty clash
    fac_clash = client.post("/api/v1/timetable/slots", json={
        "day": "Monday", "period": 1, "time": "09:00 - 09:50",
        "subject": "Quantum Computing", "subjectCode": "CS899",
        "faculty": "Dr. K. Lavanya", "room": "CSE-399",
        "departmentCode": "ECE", "year": 3, "semester": 5, "section": "A", "type": "regular",
    }, headers=fac_h)
    assert fac_clash.status_code == 409


def test_attendance_session_lifecycle_and_student_isolation(client: TestClient):
    fac_h = _headers(client, "faculty001", "faculty123")
    stu_h = _student_headers(client, "TSAMS23CSE001", "student123")

    arjun = client.get("/api/v1/students/TSAMS23CSE001", headers=stu_h).json()

    # Start session
    sess = client.post("/api/v1/attendance/sessions", json={
        "departmentCode": "CSE", "year": 4, "semester": 7, "section": "A", "subjectCode": "CS703", "period": 2,
    }, headers=fac_h)
    assert sess.status_code == 201
    sess_id = sess.json()["id"]

    # Mark via HMAC QR token
    marked = client.post(f"/api/v1/attendance/sessions/{sess_id}/mark", json={
        "tokenOrReg": arjun["cardToken"], "status": "present", "markedVia": "qr",
    }, headers=fac_h)
    assert marked.status_code == 200
    assert any(r["studentRegNo"] == "TSAMS23CSE001" and r["status"] == "present" for r in marked.json()["records"])

    # Duplicate QR scan returns 409
    dup = client.post(f"/api/v1/attendance/sessions/{sess_id}/mark", json={
        "tokenOrReg": arjun["cardToken"], "status": "present", "markedVia": "qr",
    }, headers=fac_h)
    assert dup.status_code == 409

    # End session
    ended = client.post(f"/api/v1/attendance/sessions/{sess_id}/end", headers=fac_h)
    assert ended.status_code == 200
    assert ended.json()["status"] == "completed"

    # Student attendance summary works for own reg, 403 for other student
    summary = client.get("/api/v1/attendance/student/TSAMS23CSE001", headers=stu_h)
    assert summary.status_code == 200
    assert summary.json()["recordedSessions"] >= 2
    assert client.get("/api/v1/attendance/student/TSAMS23CSE002", headers=stu_h).status_code == 403


def test_exams_marks_recalculation_and_assignments(client: TestClient):
    fac_h = _headers(client, "faculty001", "faculty123")
    stu_h = _student_headers(client, "TSAMS23CSE001", "student123")

    # Schedule exam
    ex = client.post("/api/v1/exams", json={
        "title": "Model Exam", "subjectCode": "CS802", "subjectName": "Cyber Security",
        "departmentCode": "CSE", "semester": 8, "examDate": "2026-09-12", "time": "09:00-12:00", "hall": "Hall-A",
    }, headers=fac_h)
    assert ex.status_code == 201

    # Enter failing marks -> arrearCount increases
    fail_res = client.post("/api/v1/results/marks", json={
        "studentRegNo": "TSAMS23CSE001", "semester": 7, "subjectCode": "CS703",
        "subjectName": "Artificial Intelligence", "credits": 4, "internal": 20, "external": 18,
    }, headers=fac_h)
    assert fail_res.status_code == 200
    assert fail_res.json()["arrearCount"] >= 1

    # Update to passing marks -> arrearCount returns to 0
    pass_res = client.post("/api/v1/results/marks", json={
        "studentRegNo": "TSAMS23CSE001", "semester": 7, "subjectCode": "CS703",
        "subjectName": "Artificial Intelligence", "credits": 4, "internal": 38, "external": 54,
    }, headers=fac_h)
    assert pass_res.status_code == 200
    assert pass_res.json()["arrearCount"] == 0

    # Create assignment, student submits, faculty grades
    asg = client.post("/api/v1/assignments", json={
        "title": "Security Audit Lab", "subject": "CS802", "departmentCode": "CSE",
        "semester": 7, "section": "A", "dueDate": "2026-09-15", "maxMarks": 25,
    }, headers=fac_h)
    assert asg.status_code == 201
    asg_id = asg.json()["id"]

    sub = client.post(f"/api/v1/assignments/{asg_id}/submit", headers=stu_h)
    assert sub.status_code == 200
    assert sub.json()["status"] == "submitted"

    graded = client.post(f"/api/v1/assignments/{asg_id}/grade", json={
        "studentRegNo": "TSAMS23CSE001", "obtainedMarks": 24, "remarks": "Well done",
    }, headers=fac_h)
    assert graded.status_code == 200
    assert graded.json()["status"] == "graded"
    assert graded.json()["obtainedMarks"] == 24


def test_erp_fees_hostel_transport_leaves_admissions_maintenance(client: TestClient):
    admin_h = _headers(client, "admin", "admin123")
    stu_h = _student_headers(client, "TSAMS23CSE001", "student123")
    warden_h = _headers(client, "warden001", "warden123")
    trans_h = _headers(client, "transport001", "transport123")
    lib_h = _headers(client, "library001", "library123")

    # Student fee payment + overpay validation
    overpay = client.post("/api/v1/fees/TSAMS23CSE001/pay", json={
        "component": "lab", "amount": 50000, "mode": "UPI",
    }, headers=stu_h)
    assert overpay.status_code == 400

    pay_ok = client.post("/api/v1/fees/TSAMS23CSE001/pay", json={
        "component": "lab", "amount": 3000, "mode": "UPI",
    }, headers=stu_h)
    assert pay_ok.status_code == 200
    assert pay_ok.json()["labPaid"] == 9000

    # Leave request & admin approval
    lr = client.post("/api/v1/leaves", json={"from": "2026-09-01", "to": "2026-09-02", "reason": "Hackathon"}, headers=stu_h)
    assert lr.status_code == 201
    lr_id = lr.json()["id"]
    assert client.patch(f"/api/v1/leaves/{lr_id}", json={"status": "approved"}, headers=stu_h).status_code == 403
    lr_ok = client.patch(f"/api/v1/leaves/{lr_id}", json={"status": "approved"}, headers=admin_h)
    assert lr_ok.status_code == 200 and lr_ok.json()["status"] == "approved"

    # Hostel allocation & Transport assignment
    alloc = client.post("/api/v1/hostel/allocate", json={"studentRegNo": "TSAMS23CSE002", "block": "Block-B", "room": "204"}, headers=warden_h)
    assert alloc.status_code == 200

    bus_res = client.post("/api/v1/transport/assign", json={"studentRegNo": "TSAMS23CSE002", "busNo": "BUS-02", "stop": "Perundurai"}, headers=trans_h)
    assert bus_res.status_code == 200

    # Library add book
    bk = client.post("/api/v1/books", json={
        "title": "Designing Data-Intensive Applications", "author": "Martin Kleppmann",
        "isbn": "978-1449373320", "category": "Data Science", "copies": 4, "shelf": "B-09",
    }, headers=lib_h)
    assert bk.status_code == 201

    # Admissions, Inventory, Maintenance
    adm = client.post("/api/v1/admissions", json={
        "applicantName": "Priya Nair", "email": "priya@example.com", "phone": "+919800011122",
        "departmentCode": "CSE", "program": "B.E. CSE", "tenthMarks": 94, "twelfthMarks": 93,
    }, headers=admin_h)
    assert adm.status_code == 201
    adm_up = client.patch(f"/api/v1/admissions/{adm.json()['id']}", json={"status": "admitted"}, headers=admin_h)
    assert adm_up.status_code == 200 and adm_up.json()["status"] == "admitted"

    inv = client.post("/api/v1/inventory", json={
        "name": "Smart Board", "category": "Classroom", "assetId": "AST-SB-01", "location": "Room 301", "quantity": 2,
    }, headers=admin_h)
    assert inv.status_code == 201

    mnt = client.post("/api/v1/maintenance", json={
        "category": "Network", "description": "Switch port check", "location": "CSE Lab",
    }, headers=admin_h)
    assert mnt.status_code == 201
    mnt_up = client.patch(f"/api/v1/maintenance/{mnt.json()['id']}", json={"status": "completed"}, headers=admin_h)
    assert mnt_up.status_code == 200 and mnt_up.json()["status"] == "completed"
