"""Phase 3 tests: Workload optimization, CSP timetable, CO attainment, predictive ML, and smart library recommendation."""

from collections.abc import Generator
import os
from pathlib import Path
import sys

TEST_DB_PATH = Path(__file__).resolve().parent / "test_smartams_phase3.db"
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


# -------------------------------------------------------------------
# 1. Faculty Workload Optimization
# -------------------------------------------------------------------


def test_workload_optimization_feasible_infeasible_and_rbac(client: TestClient):
    admin_h = _headers(client, "admin", "admin123")
    fac_h = _headers(client, "faculty001", "faculty123")
    stu_h = _student_headers(client, "TSAMS23CSE001", "student123")

    # RBAC: student & regular faculty cannot run executive workload optimization
    assert client.post("/api/v1/ai/workload/optimize", json={"departmentCode": "CSE"}, headers=stu_h).status_code == 403
    assert client.post("/api/v1/ai/workload/optimize", json={"departmentCode": "CSE"}, headers=fac_h).status_code == 403
    assert client.get("/api/v1/ai/workload/constraints", headers=stu_h).status_code == 403

    # Fetch constraints for CSE
    constraints_res = client.get("/api/v1/ai/workload/constraints?departmentCode=CSE", headers=admin_h)
    assert constraints_res.status_code == 200, constraints_res.text
    cse_fac = constraints_res.json()
    assert len(cse_fac) >= 3
    target_fac_id = cse_fac[0]["facultyId"]

    # Invalid constraint: minWeeklyHours > maxWeeklyHours
    bad_update = client.put(
        f"/api/v1/ai/workload/constraints/{target_fac_id}",
        json={"maxWeeklyHours": 6, "minWeeklyHours": 10, "preferredSubjects": [], "unavailableSlots": []},
        headers=admin_h,
    )
    assert bad_update.status_code == 400
    assert client.put(
        "/api/v1/ai/workload/constraints/NON_EXISTENT",
        json={"maxWeeklyHours": 12, "minWeeklyHours": 4, "preferredSubjects": [], "unavailableSlots": []},
        headers=admin_h,
    ).status_code == 404
    assert client.post(
        "/api/v1/ai/workload/optimize",
        json={"departmentCode": "CSE", "sections": [""], "semester": 7, "saveRun": False},
        headers=admin_h,
    ).status_code == 400

    # Feasible optimization: CSE semester 7 across sections A & B
    feasible = client.post(
        "/api/v1/ai/workload/optimize",
        json={"departmentCode": "CSE", "sections": ["A", "B"], "semester": 7, "saveRun": True},
        headers=admin_h,
    )
    assert feasible.status_code == 200, feasible.text
    data = feasible.json()
    assert data["status"] in {"OPTIMAL", "FEASIBLE"}
    assert data["runId"]
    assert data["metrics"]["overloadedCount"] == 0
    assert len(data["allocations"]) > 0
    for fsum in data["facultySummary"]:
        assert fsum["assignedHours"] <= fsum["maxHours"]
        assert fsum["overloaded"] is False

    # Infeasible case: all semesters across A & B exceed total department capacity -> conflict diagnostics, zero overload
    infeasible = client.post(
        "/api/v1/ai/workload/optimize",
        json={"departmentCode": "CSE", "sections": ["A", "B"], "saveRun": False},
        headers=admin_h,
    )
    assert infeasible.status_code == 200, infeasible.text
    inf_data = infeasible.json()
    assert inf_data["status"] == "INFEASIBLE"
    assert len(inf_data["diagnostics"]) >= 1
    assert inf_data["allocations"] == []


# -------------------------------------------------------------------
# 2. CSP Automated Timetable Generation
# -------------------------------------------------------------------


def test_csp_timetable_generation_clashes_and_persistence(client: TestClient):
    admin_h = _headers(client, "admin", "admin123")
    stu_h = _student_headers(client, "TSAMS23CSE001", "student123")

    # RBAC check
    assert client.post("/api/v1/ai/timetable/generate", json={"departmentCode": "IT", "year": 3, "semester": 5, "section": "A"}, headers=stu_h).status_code == 403
    assert client.get("/api/v1/ai/timetable/rooms", headers=admin_h).status_code == 200

    # Feasible generation for IT Year 3 Sem 5 Section A with explicit clean courses (including a 2h lab)
    courses = [
        {"subjectCode": "IT501", "subjectName": "Software Engineering", "facultyName": "Prof. CSP Alpha", "weeklyHours": 4, "isLab": False},
        {"subjectCode": "IT502", "subjectName": "Web Technologies", "facultyName": "Prof. CSP Beta", "weeklyHours": 3, "isLab": False},
        {"subjectCode": "IT503L", "subjectName": "Web Tech Lab", "facultyName": "Prof. CSP Beta", "weeklyHours": 2, "isLab": True, "roomType": "lab"},
        {"subjectCode": "IT504", "subjectName": "Information Security", "facultyName": "Prof. CSP Gamma", "weeklyHours": 3, "isLab": False},
    ]
    res = client.post(
        "/api/v1/ai/timetable/generate",
        json={
            "departmentCode": "IT",
            "year": 3,
            "semester": 5,
            "section": "A",
            "courses": courses,
            "studentCount": 55,
            "saveToDb": True,
        },
        headers=admin_h,
    )
    assert res.status_code == 200, res.text
    body = res.json()
    assert body["status"] in {"OPTIMAL", "FEASIBLE"}
    slots = body["slots"]
    assert len(slots) == 12  # 4 + 3 + 2 + 3

    # Verify zero student-group, faculty, and room clashes across generated slots
    group_times = [(s["day"], s["period"]) for s in slots]
    assert len(group_times) == len(set(group_times))
    fac_times = [(s["faculty"], s["day"], s["period"]) for s in slots]
    assert len(fac_times) == len(set(fac_times))
    room_times = [(s["room"], s["day"], s["period"]) for s in slots]
    assert len(room_times) == len(set(room_times))

    # Verify lab hours are scheduled as consecutive periods on the same day in a lab room
    lab_slots = [s for s in slots if s["subjectCode"] == "IT503L"]
    assert len(lab_slots) == 2
    assert lab_slots[0]["day"] == lab_slots[1]["day"]
    assert abs(lab_slots[0]["period"] - lab_slots[1]["period"]) == 1
    assert lab_slots[0]["room"] == lab_slots[1]["room"]
    assert lab_slots[0]["type"] == "laboratory"

    # Verify persistence via Phase 2 timetable endpoint
    persisted = client.get("/api/v1/timetable/slots", headers=admin_h)
    assert persisted.status_code == 200
    it_sec_a = [
        s for s in persisted.json()
        if s["departmentCode"] == "IT" and s["semester"] == 5 and s["section"] == "A"
    ]
    assert len(it_sec_a) == 12

    # Verify cross-section clash avoidance against already-persisted IT Sem 5 Sec A slots
    res_b = client.post(
        "/api/v1/ai/timetable/generate",
        json={
            "departmentCode": "IT",
            "year": 3,
            "semester": 5,
            "section": "B",
            "courses": courses,
            "studentCount": 55,
            "saveToDb": False,
        },
        headers=admin_h,
    )
    assert res_b.status_code == 200, res_b.text
    body_b = res_b.json()
    assert body_b["status"] in {"OPTIMAL", "FEASIBLE"}
    sec_a_fac_times = {(s["faculty"], s["day"], s["period"]) for s in it_sec_a}
    sec_a_room_times = {(s["room"], s["day"], s["period"]) for s in it_sec_a}
    for sb in body_b["slots"]:
        assert (sb["faculty"], sb["day"], sb["period"]) not in sec_a_fac_times
        assert (sb["room"], sb["day"], sb["period"]) not in sec_a_room_times

    # Conflict / Infeasibility test 1: studentCount exceeds max campus room capacity
    too_large = client.post(
        "/api/v1/ai/timetable/generate",
        json={"departmentCode": "IT", "year": 3, "semester": 5, "section": "B", "courses": courses, "studentCount": 300, "saveToDb": False},
        headers=admin_h,
    )
    assert too_large.status_code == 200
    assert too_large.json()["status"] == "INFEASIBLE"
    assert len(too_large.json()["conflicts"]) >= 1

    # Conflict / Infeasibility test 2: impossible weekly hours (> 48 periods available)
    over_hours = client.post(
        "/api/v1/ai/timetable/generate",
        json={
            "departmentCode": "IT",
            "year": 3,
            "semester": 5,
            "section": "C",
            "courses": [
                {"subjectCode": f"X{i}", "subjectName": f"Course {i}", "facultyName": f"Fac {i}", "weeklyHours": 10, "isLab": False}
                for i in range(6)
            ],
            "studentCount": 40,
            "saveToDb": False,
        },
        headers=admin_h,
    )
    assert over_hours.status_code == 200
    assert over_hours.json()["status"] == "INFEASIBLE"
    assert len(over_hours.json()["conflicts"]) >= 1

    # Conflict / Infeasibility test 3: odd weekly hours for a 2-period paired lab course
    odd_lab = client.post(
        "/api/v1/ai/timetable/generate",
        json={
            "departmentCode": "IT",
            "year": 3,
            "semester": 5,
            "section": "D",
            "courses": [
                {"subjectCode": "IT599L", "subjectName": "Odd Lab", "facultyName": "Prof. Odd", "weeklyHours": 3, "isLab": True, "roomType": "lab"},
            ],
            "studentCount": 40,
            "saveToDb": False,
        },
        headers=admin_h,
    )
    assert odd_lab.status_code == 200
    assert odd_lab.json()["status"] == "INFEASIBLE"
    assert any("even number" in c.lower() for c in odd_lab.json()["conflicts"])


# -------------------------------------------------------------------
# 3. Course Outcome (CO) & PO Attainment Analysis
# -------------------------------------------------------------------


def test_co_attainment_calculation_thresholds_and_validation(client: TestClient):
    fac_h = _headers(client, "faculty001", "faculty123")
    stu_h = _student_headers(client, "TSAMS23CSE001", "student123")

    assert client.get("/api/v1/ai/co-attainment/subjects", headers=stu_h).status_code == 403

    subjects_res = client.get("/api/v1/ai/co-attainment/subjects", headers=fac_h)
    assert subjects_res.status_code == 200
    subj_codes = {s["subjectCode"] for s in subjects_res.json()}
    assert {"CS703", "CS803", "CS801"}.issubset(subj_codes)

    # Default threshold analysis on seeded CS703
    base_res = client.post("/api/v1/ai/co-attainment/analyze", json={"subjectCode": "CS703"}, headers=fac_h)
    assert base_res.status_code == 200, base_res.text
    base = base_res.json()
    assert len(base["cos"]) >= 3
    assert len(base["poAttainment"]) >= 1
    for po in base["poAttainment"]:
        assert 0.0 <= po["attainmentLevel"] <= 3.0

    # Raising student pass threshold to 99% should reduce or equal attainment % monotonically
    strict_res = client.post(
        "/api/v1/ai/co-attainment/analyze",
        json={"subjectCode": "CS703", "targetThresholdPct": 99.0},
        headers=fac_h,
    )
    assert strict_res.status_code == 200
    assert client.post(
        "/api/v1/ai/co-attainment/analyze",
        json={"subjectCode": "CS703", "level1Cutoff": 70.0, "level2Cutoff": 60.0, "level3Cutoff": 50.0},
        headers=fac_h,
    ).status_code == 400
    strict = strict_res.json()
    assert strict["summary"]["avgAttainmentPct"] <= base["summary"]["avgAttainmentPct"]

    # Invalid weights should return 400
    bad_weights = client.post(
        "/api/v1/ai/co-attainment/analyze",
        json={"subjectCode": "CS703", "directWeight": 0.5, "indirectWeight": 0.2},
        headers=fac_h,
    )
    assert bad_weights.status_code == 400

    # Create custom CO + question mapping & verify score bounds check
    up_co = client.post(
        "/api/v1/ai/co-attainment/outcomes",
        json={
            "subjectCode": "CS703",
            "coCode": "CO4",
            "description": "Evaluate distributed gradient optimization",
            "bloomLevel": "Evaluate",
            "targetThresholdPct": 60,
            "targetStudentPct": 60,
            "poMappings": {"PO1": 3, "PO2": 2},
        },
        headers=fac_h,
    )
    assert up_co.status_code == 201

    bad_score = client.post(
        "/api/v1/ai/co-attainment/mappings",
        json={
            "subjectCode": "CS703",
            "assessmentName": "Quiz 3",
            "assessmentType": "assignment",
            "questionNo": "Q1",
            "coCode": "CO4",
            "maxMarks": 10,
            "scores": [{"studentRegNo": "TSAMS23CSE001", "obtainedMarks": 15}],
        },
        headers=fac_h,
    )
    assert bad_score.status_code == 400

    good_map = client.post(
        "/api/v1/ai/co-attainment/mappings",
        json={
            "subjectCode": "CS703",
            "assessmentName": "Quiz 3",
            "assessmentType": "assignment",
            "questionNo": "Q1",
            "coCode": "CO4",
            "maxMarks": 10,
            "scores": [
                {"studentRegNo": "TSAMS23CSE001", "obtainedMarks": 9},
                {"studentRegNo": "TSAMS24CSE002", "obtainedMarks": 8},
            ],
        },
        headers=fac_h,
    )
    assert good_map.status_code == 201


# -------------------------------------------------------------------
# 4. Predictive ML (Academic Performance & Attendance Shortage)
# -------------------------------------------------------------------


def test_predictive_ml_explainability_synthetic_disclosure_and_shortage_math(client: TestClient):
    fac_h = _headers(client, "faculty001", "faculty123")
    stu1_h = _student_headers(client, "TSAMS23CSE001", "student123")
    parent_h = _headers(client, "parent001", "parent123")

    # Student can access own prediction, parent can access linked ward, student cannot access peer
    r_self = client.get("/api/v1/ai/predictions/student/TSAMS23CSE001", headers=stu1_h)
    assert r_self.status_code == 200, r_self.text
    assert client.get("/api/v1/ai/predictions/student/TSAMS23CSE002", headers=stu1_h).status_code == 403
    assert client.get("/api/v1/ai/predictions/student/TSAMS23CSE001", headers=parent_h).status_code == 200

    pred = r_self.json()
    assert pred["dataSource"] == "real_student_records"
    assert pred["modelMetadata"]["isSyntheticModel"] is True
    assert pred["modelMetadata"]["isInstitutionallyValidated"] is False
    assert pred["modelMetadata"]["realTrainingStatus"] == "insufficient_historical_outcome_data"
    assert pred["modelMetadata"]["trainingDataSource"] == "synthetic_cohort_bootstrap"
    assert pred["modelMetadata"]["syntheticValidation"]["cvFolds"] == 5
    assert pred["modelMetadata"]["syntheticValidation"]["isSyntheticOnly"] is True
    assert pred["modelMetadata"]["validation"]["gpaR2"] > 0.5
    assert "LogisticRisk" not in pred["modelMetadata"]["models"]["attendanceProjection"]
    assert pred["attendancePrediction"]["riskMethod"] == "deterministic_rule_based"
    # Seeded DB includes ATT-SEED-001 for CSE Sem 7 Sec A -> derived from DB sessions
    assert pred["attendancePrediction"]["sessionCountSource"] == "attendance_sessions"
    assert pred["attendancePrediction"]["actualSessionsRecorded"] >= 1

    # Calibration reporting must honestly expose cohort bias against current CGPA without hiding output
    cal = pred["modelMetadata"]["institutionalCalibration"]
    assert cal["cohortSampleCount"] >= 107
    assert cal["realInstitutionalOutcomePairs"] == 0
    assert cal["isInstitutionallyValidated"] is False
    assert cal["meanPredictedVsCurrentCgpaDelta"] > 0.0
    assert 4.0 <= pred["academicPrediction"]["predictedNextGpa"] <= 10.0
    assert len(pred["academicPrediction"]["topFactors"]) >= 3

    # Student cannot override conducted/remaining class counts (only authorized academic staff may adjust)
    assert client.get(
        "/api/v1/ai/predictions/student/TSAMS23CSE001?conducted_classes=45&remaining_classes=15",
        headers=stu1_h,
    ).status_code == 403

    # Create a low-attendance student (55%) in IT Sem 7 Sec B (no sessions recorded -> estimated defaults)
    admin_h = _headers(client, "admin", "admin123")
    low_stu = client.post(
        "/api/v1/students",
        json={"name": "Shortage Case", "departmentCode": "IT", "section": "B", "cgpa": 5.8, "attendance": 55},
        headers=admin_h,
    )
    assert low_stu.status_code == 201
    low_reg = low_stu.json()["registerNo"]

    est_res = client.get(f"/api/v1/ai/predictions/student/{low_reg}", headers=fac_h)
    assert est_res.status_code == 200
    est_att = est_res.json()["attendancePrediction"]
    assert est_att["sessionCountSource"] == "estimated_default"
    assert est_att["isEstimated"] is True
    assert est_att["conductedClasses"] == 45
    assert est_att["remainingClasses"] == 15

    # Log actual AttendanceSession records for IT Sem 7 Sec B and verify automatic session derivation
    from app.db.session import SessionLocal as AuditSessionLocal
    from app.models.entities import AttendanceSession as AttSessionModel
    with AuditSessionLocal() as db:
        for i in range(12):
            db.add(AttSessionModel(
                id=f"ATT-REG-{i}",
                department_code="IT",
                year=4,
                semester=7,
                section="B",
                subject_code="IT601",
                faculty_username="faculty001",
                date=f"2026-08-{i+1:02d}",
                period=1,
                status="completed",
                created_at=f"2026-08-{i+1:02d}T09:00:00+00:00",
                ended_at=f"2026-08-{i+1:02d}T09:50:00+00:00",
            ))
        db.commit()

    derived_res = client.get(f"/api/v1/ai/predictions/student/{low_reg}", headers=fac_h)
    assert derived_res.status_code == 200
    drv_att = derived_res.json()["attendancePrediction"]
    assert drv_att["sessionCountSource"] == "attendance_sessions"
    assert drv_att["conductedClasses"] == 12
    assert drv_att["actualSessionsRecorded"] == 12

    # Boundary tests: with 50 conducted and 5 remaining: max achievable = (28 + 5) / 55 = 60% < 75% -> canReach75 False
    imp_res = client.get(
        f"/api/v1/ai/predictions/student/{low_reg}?conducted_classes=50&remaining_classes=5",
        headers=fac_h,
    )
    assert imp_res.status_code == 200
    att_p = imp_res.json()["attendancePrediction"]
    assert att_p["sessionCountSource"] == "user_specified"
    assert att_p["shortageRisk"] == "HIGH"
    assert att_p["canReach75"] is False
    assert att_p["classesNeededFor75"] > 5
    assert imp_res.json()["academicPrediction"]["riskLevel"] == "HIGH"

    # Zero remaining classes boundary
    zero_rem = client.get(
        f"/api/v1/ai/predictions/student/{low_reg}?conducted_classes=60&remaining_classes=0",
        headers=fac_h,
    )
    assert zero_rem.status_code == 200
    z_att = zero_rem.json()["attendancePrediction"]
    assert z_att["remainingClasses"] == 0
    assert z_att["maxAchievablePct"] == z_att["projectedAttendancePct"]
    assert z_att["canReach75"] is False

    # Cohort predictions accessible to academic staff, forbidden for student
    assert client.get("/api/v1/ai/predictions/cohort", headers=stu1_h).status_code == 403
    cohort_res = client.get("/api/v1/ai/predictions/cohort?departmentCode=CSE&limit=30", headers=fac_h)
    assert cohort_res.status_code == 200
    cohort = cohort_res.json()
    assert cohort["count"] > 0
    assert all(4.0 <= p["academicPrediction"]["predictedNextGpa"] <= 10.0 for p in cohort["predictions"])
    assert "highAcademicRisk" in cohort["summary"]
    assert "highAttendanceShortageRisk" in cohort["summary"]


# -------------------------------------------------------------------
# 5. Smart Library Book Recommendation
# -------------------------------------------------------------------


def test_smart_library_recommendations_relevance_and_exclusion(client: TestClient):
    stu1_h = _student_headers(client, "TSAMS23CSE001", "student123")
    lib_h = _headers(client, "library001", "library123")

    # Student 1 cannot view Student 2's personalized recommendations
    assert client.get("/api/v1/ai/library/recommendations/TSAMS23CSE002", headers=stu1_h).status_code == 403

    rec_res = client.get("/api/v1/ai/library/recommendations/TSAMS23CSE001?top_n=5", headers=stu1_h)
    assert rec_res.status_code == 200, rec_res.text
    body = rec_res.json()
    assert len(body["recommendations"]) <= 5
    assert len(body["recommendations"]) >= 1

    # Librarian can query any student's recommendations
    assert client.get("/api/v1/ai/library/recommendations/TSAMS23CSE001", headers=lib_h).status_code == 200

    # Seeded active book issue BK001 AND already-returned BK005 for TSAMS23CSE001 must both be excluded
    rec_ids = [r["bookId"] for r in body["recommendations"]]
    assert "BK001" not in rec_ids
    assert "BK005" not in rec_ids

    # Sorted descending by matchScore and includes human-readable reasons
    scores = [r["matchScore"] for r in body["recommendations"]]
    assert scores == sorted(scores, reverse=True)
    for item in body["recommendations"]:
        assert len(item["reasons"]) >= 1

    # Generic token regression: MECH student (Engineering Thermodynamics) must NOT match Software Engineering books as coursework
    from app.db.session import SessionLocal as AuditSessionLocal
    from app.models.entities import Student as StudentModel
    with AuditSessionLocal() as db:
        mech_stu = db.scalars(__import__("sqlalchemy").select(StudentModel).where(StudentModel.department_code == "MECH")).first()
        assert mech_stu is not None
        mech_reg = mech_stu.register_no

    mech_rec = client.get(f"/api/v1/ai/library/recommendations/{mech_reg}?top_n=8", headers=lib_h)
    assert mech_rec.status_code == 200
    for item in mech_rec.json()["recommendations"]:
        if item["category"] == "Software Engineering":
            assert not any("Supports MECH course" in r for r in item["reasons"])
