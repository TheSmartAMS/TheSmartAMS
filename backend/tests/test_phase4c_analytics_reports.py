"""Phase 4C tests: Unified role-based dashboards, DB-backed analytics, strict RBAC, pagination, and Excel/PDF/CSV exports."""

from collections.abc import Generator
import csv
import io
import os
from pathlib import Path
import sys

TEST_DB_PATH = Path(__file__).resolve().parent / "test_smartams_phase4c.db"
os.environ["DATABASE_URL"] = f"sqlite:///{TEST_DB_PATH.as_posix()}"

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi.testclient import TestClient  # noqa: E402
from openpyxl import load_workbook  # noqa: E402
import pytest  # noqa: E402
from sqlalchemy import select  # noqa: E402

from app.core.security import hash_password  # noqa: E402
from app.db.base import Base  # noqa: E402
from app.db.seed import seed_database  # noqa: E402
from app.db.session import SessionLocal, engine  # noqa: E402
from app.main import app  # noqa: E402
from app.models.entities import FeeAccount, Student, User  # noqa: E402


@pytest.fixture(scope="module", autouse=True)
def setup_test_db() -> Generator[None, None, None]:
    if TEST_DB_PATH.exists():
        TEST_DB_PATH.unlink()
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        seed_database(db)
        # Seed additional Phase 4C RBAC roles not in DEMO_USERS_SEED
        extra_users = [
            User(
                id="U_HOD_CSE",
                username="hod_cse",
                email="hod.cse@smartams.edu",
                password_hash=hash_password("hod12345"),
                role="hod",
                name="Dr. HOD CSE",
                department_code="CSE",
            ),
            User(
                id="U_ACCT_01",
                username="accountant01",
                email="accounts@smartams.edu",
                password_hash=hash_password("acct12345"),
                role="accountant",
                name="Chief Accountant",
                department_code="ADMIN",
            ),
            User(
                id="U_SEC_01",
                username="security01",
                email="security@smartams.edu",
                password_hash=hash_password("sec12345"),
                role="security",
                name="Campus Security Chief",
                department_code="ADMIN",
            ),
        ]
        for u in extra_users:
            if not db.scalar(select(User).where(User.username == u.username)):
                db.add(u)
        db.commit()

    yield
    engine.dispose()
    if TEST_DB_PATH.exists():
        TEST_DB_PATH.unlink()


@pytest.fixture(scope="module")
def client() -> Generator[TestClient, None, None]:
    with TestClient(app) as c:
        yield c


def _login(client: TestClient, username: str, password: str) -> dict[str, str]:
    res = client.post("/api/v1/auth/login", json={"username": username, "password": password})
    assert res.status_code == 200, res.text
    return {"Authorization": f"Bearer {res.json()['accessToken']}"}


def _student_login(client: TestClient, reg_no: str, password: str) -> dict[str, str]:
    res = client.post("/api/v1/auth/student-login", json={"registrationNumber": reg_no, "password": password})
    assert res.status_code == 200, res.text
    return {"Authorization": f"Bearer {res.json()['accessToken']}"}


def test_role_dashboards_db_truth(client: TestClient):
    # Admin (executive scope = ALL)
    admin_h = _login(client, "admin", "admin123")
    res_admin = client.get("/api/v1/analytics/dashboard", headers=admin_h)
    assert res_admin.status_code == 200, res_admin.text
    d_admin = res_admin.json()
    assert d_admin["role"] == "admin"
    assert d_admin["departmentScope"] == "ALL"
    assert d_admin["academicSummary"]["totalStudents"] >= 100
    assert "attendanceSummary" in d_admin and "feeSummary" in d_admin and "coSummary" in d_admin and "workloadSummary" in d_admin

    # HOD (locked to CSE even if IT requested on cohort endpoints; dashboard scoped to CSE)
    hod_h = _login(client, "hod_cse", "hod12345")
    res_hod = client.get("/api/v1/analytics/dashboard", headers=hod_h)
    assert res_hod.status_code == 200, res_hod.text
    d_hod = res_hod.json()
    assert d_hod["role"] == "hod"
    assert d_hod["departmentScope"] == "CSE"
    assert d_hod["academicSummary"]["totalStudents"] > 0
    assert d_hod["academicSummary"]["totalStudents"] < d_admin["academicSummary"]["totalStudents"]

    # Faculty (CSE)
    fac_h = _login(client, "faculty001", "faculty123")
    res_fac = client.get("/api/v1/analytics/dashboard", headers=fac_h)
    assert res_fac.status_code == 200
    d_fac = res_fac.json()
    assert d_fac["role"] == "faculty"
    assert d_fac["departmentScope"] == "CSE"
    assert "todaysTimetable" in d_fac and "attendanceSummary" in d_fac and "academicSummary" in d_fac

    # Student & Parent (linked student only)
    stu_h = _student_login(client, "TSAMS23CSE001", "student123")
    res_stu = client.get("/api/v1/analytics/dashboard", headers=stu_h)
    assert res_stu.status_code == 200
    d_stu = res_stu.json()
    assert d_stu["role"] == "student"
    assert d_stu["dataAvailable"] is True
    assert d_stu["linkedStudent"]["registerNo"] == "TSAMS23CSE001"

    par_h = _login(client, "parent001", "parent123")
    res_par = client.get("/api/v1/analytics/dashboard", headers=par_h)
    assert res_par.status_code == 200
    assert res_par.json()["linkedStudent"]["registerNo"] == "TSAMS23CSE001"

    # Accountant, Security, Librarian, Warden, Transport, HR
    for uname, pwd, expected_key in [
        ("accountant01", "acct12345", "fees"),
        ("security01", "sec12345", "recentEvents"),
        ("library001", "library123", "summary"),
        ("warden001", "warden123", "blocks"),
        ("transport001", "transport123", "routes"),
        ("hr001", "hr123", "summary"),
    ]:
        h = _login(client, uname, pwd)
        r = client.get("/api/v1/analytics/dashboard", headers=h)
        assert r.status_code == 200, f"{uname}: {r.text}"
        assert expected_key in r.json(), f"{uname} missing {expected_key}: {r.json().keys()}"


def test_analytics_and_reports_rbac_isolation(client: TestClient):
    hod_h = _login(client, "hod_cse", "hod12345")
    fac_h = _login(client, "faculty001", "faculty123")
    stu_h = _student_login(client, "TSAMS23CSE001", "student123")
    par_h = _login(client, "parent001", "parent123")
    acct_h = _login(client, "accountant01", "acct12345")
    lib_h = _login(client, "library001", "library123")

    # Cross-department forbidden for HOD & faculty
    for h in (hod_h, fac_h):
        assert client.get("/api/v1/analytics/academics?departmentCode=IT", headers=h).status_code == 403
        assert client.get("/api/v1/analytics/attendance?departmentCode=ECE", headers=h).status_code == 403
        assert client.get("/api/v1/analytics/co-attainment?departmentCode=MECH", headers=h).status_code == 403

    # Faculty cannot access HOD/Exec workload analytics or report catalog/exports
    assert client.get("/api/v1/analytics/workload", headers=fac_h).status_code == 403
    assert client.get("/api/v1/reports/catalog", headers=fac_h).status_code == 403
    assert client.get("/api/v1/reports/export?reportType=academic_performance&format=xlsx", headers=fac_h).status_code == 403

    # HOD allowed own dept export, forbidden cross-dept export
    assert client.get("/api/v1/reports/export?reportType=academic_performance&format=csv&departmentCode=CSE", headers=hod_h).status_code == 200
    assert client.get("/api/v1/reports/export?reportType=academic_performance&format=csv&departmentCode=IT", headers=hod_h).status_code == 403

    # Student, Parent, Librarian forbidden from cohort analytics and reports
    for h in (stu_h, par_h, lib_h):
        assert client.get("/api/v1/analytics/academics", headers=h).status_code == 403
        assert client.get("/api/v1/analytics/attendance", headers=h).status_code == 403
        assert client.get("/api/v1/analytics/fees", headers=h).status_code == 403
        assert client.get("/api/v1/reports/export?reportType=fee_reconciliation&format=csv", headers=h).status_code == 403

    # Accountant allowed fees & fee_reconciliation ONLY; forbidden from academic/shortage/CO/workload/institutional reports
    assert client.get("/api/v1/analytics/fees", headers=acct_h).status_code == 200
    cat_res = client.get("/api/v1/reports/catalog", headers=acct_h)
    assert cat_res.status_code == 200
    assert [item["id"] for item in cat_res.json()] == ["fee_reconciliation"]
    assert client.get("/api/v1/reports/export?reportType=fee_reconciliation&format=xlsx", headers=acct_h).status_code == 200

    assert client.get("/api/v1/analytics/academics", headers=acct_h).status_code == 403
    for blocked in ("attendance_shortage", "academic_performance", "faculty_workload", "co_attainment", "institutional_summary"):
        res = client.get(f"/api/v1/reports/export?reportType={blocked}&format=csv", headers=acct_h)
        assert res.status_code == 403, f"Expected 403 for accountant on {blocked}, got {res.status_code}"


def test_metrics_match_database_records_and_empty_filter_safety(client: TestClient):
    admin_h = _login(client, "admin", "admin123")

    with SessionLocal() as db:
        students = list(db.scalars(select(Student)).all())
        fee_accounts = list(db.scalars(select(FeeAccount)).all())

    expected_total = len(students)
    expected_avg_cgpa = round(sum(s.cgpa for s in students) / expected_total, 2)
    expected_shortage = sum(1 for s in students if s.attendance < 75.0)
    expected_billed = sum(
        a.tuition_total + a.exam_total + a.library_total + a.lab_total + a.hostel_total + a.transport_total
        for a in fee_accounts
    )
    expected_collected = sum(
        a.tuition_paid + a.exam_paid + a.library_paid + a.lab_paid + a.hostel_paid + a.transport_paid
        for a in fee_accounts
    )

    acad = client.get("/api/v1/analytics/academics", headers=admin_h).json()
    assert acad["summary"]["totalStudents"] == expected_total
    assert acad["summary"]["avgCgpa"] == expected_avg_cgpa

    att = client.get("/api/v1/analytics/attendance", headers=admin_h).json()
    assert att["summary"]["totalStudents"] == expected_total
    assert att["summary"]["belowThresholdCount"] == expected_shortage

    fees = client.get("/api/v1/analytics/fees", headers=admin_h).json()
    assert fees["summary"]["accountsCount"] == len(fee_accounts)
    assert fees["summary"]["totalBilled"] == expected_billed
    assert fees["summary"]["totalCollected"] == expected_collected
    assert fees["summary"]["totalPending"] == max(0, expected_billed - expected_collected)

    # Empty filter safety: no fabricated averages or fallback metrics
    empty_acad = client.get("/api/v1/analytics/academics?departmentCode=NONE", headers=admin_h).json()
    assert empty_acad["summary"]["totalStudents"] == 0
    assert empty_acad["summary"]["avgCgpa"] is None
    assert empty_acad["summary"]["passPercentage"] is None
    assert empty_acad["studentPerformance"]["items"] == []


def test_analytics_pagination_disjoint_pages(client: TestClient):
    admin_h = _login(client, "admin", "admin123")
    p1 = client.get("/api/v1/analytics/academics?page=1&pageSize=10", headers=admin_h).json()["studentPerformance"]
    p2 = client.get("/api/v1/analytics/academics?page=2&pageSize=10", headers=admin_h).json()["studentPerformance"]

    assert p1["page"] == 1
    assert p1["pageSize"] == 10
    assert p1["total"] >= 100
    assert len(p1["items"]) == 10
    assert p2["page"] == 2
    assert len(p2["items"]) == 10
    regs1 = {r["registerNo"] for r in p1["items"]}
    regs2 = {r["registerNo"] for r in p2["items"]}
    assert regs1.isdisjoint(regs2)


def test_exports_xlsx_pdf_csv_and_formula_injection_protection(client: TestClient):
    admin_h = _login(client, "admin", "admin123")

    # 1. Verify Excel (.xlsx) & PDF (.pdf) across all 6 report types
    for report_type in (
        "attendance_shortage",
        "academic_performance",
        "faculty_workload",
        "co_attainment",
        "fee_reconciliation",
        "institutional_summary",
    ):
        xlsx_res = client.get(f"/api/v1/reports/export?reportType={report_type}&format=xlsx", headers=admin_h)
        assert xlsx_res.status_code == 200, f"{report_type} xlsx failed: {xlsx_res.text}"
        assert "spreadsheetml" in xlsx_res.headers["content-type"]
        wb = load_workbook(io.BytesIO(xlsx_res.content))
        assert "Report Data" in wb.sheetnames
        assert "Summary KPIs" in wb.sheetnames
        assert wb["Report Data"].max_row >= 4

        pdf_res = client.get(f"/api/v1/reports/export?reportType={report_type}&format=pdf", headers=admin_h)
        assert pdf_res.status_code == 200, f"{report_type} pdf failed: {pdf_res.text}"
        assert pdf_res.headers["content-type"] == "application/pdf"
        assert pdf_res.content.startswith(b"%PDF-")
        assert len(pdf_res.content) > 1000

    # 2. Verify CSV formula-injection neutralization (=, +, -, @)
    create_res = client.post(
        "/api/v1/students",
        json={"name": "=SUM(1,1)", "departmentCode": "CSE", "section": "Z", "cgpa": 8.5, "attendance": 90},
        headers=admin_h,
    )
    assert create_res.status_code == 201, create_res.text
    inj_reg = create_res.json()["registerNo"]

    with SessionLocal() as db:
        acct = db.get(FeeAccount, inj_reg)
        if acct:
            acct.student_name = '+HYPERLINK("http://evil")'
        else:
            db.add(
                FeeAccount(
                    student_reg_no=inj_reg,
                    student_name='+HYPERLINK("http://evil")',
                    department_code="CSE",
                )
            )
        db.commit()

    try:
        csv_acad = client.get(
            "/api/v1/reports/export?reportType=academic_performance&format=csv&departmentCode=CSE",
            headers=admin_h,
        )
        assert csv_acad.status_code == 200
        rows_acad = list(csv.reader(io.StringIO(csv_acad.content.decode("utf-8-sig"))))
        matched_acad = [r for r in rows_acad[1:] if r[0] == inj_reg]
        assert len(matched_acad) == 1
        assert matched_acad[0][1] == "'=SUM(1,1)"

        csv_fee = client.get(
            "/api/v1/reports/export?reportType=fee_reconciliation&format=csv&departmentCode=CSE",
            headers=admin_h,
        )
        assert csv_fee.status_code == 200
        rows_fee = list(csv.reader(io.StringIO(csv_fee.content.decode("utf-8-sig"))))
        matched_fee = [r for r in rows_fee[1:] if r[0] == inj_reg]
        assert len(matched_fee) == 1
        assert matched_fee[0][1].startswith("'+HYPERLINK")
    finally:
        client.delete(f"/api/v1/students/{inj_reg}", headers=admin_h)
