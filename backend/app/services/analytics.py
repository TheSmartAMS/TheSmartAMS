"""Database-backed analytics aggregations for role-based dashboards and centralized institutional reports."""

from collections import defaultdict
from datetime import datetime, timezone
import math
import re
from fastapi import HTTPException, status
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.core.deps import (
    EXEC_ROLES,
    FEE_STAFF_ROLES,
    HOSTEL_STAFF_ROLES,
    LIBRARY_STAFF_ROLES,
    PLACEMENT_STAFF_ROLES,
    TRANSPORT_STAFF_ROLES,
)
from app.models.entities import (
    AdmissionApplication,
    AssignmentItem,
    AssignmentSubmission,
    AttendanceRecord,
    AttendanceSession,
    Book,
    BookIssue,
    BusRoute,
    CoAttainmentSnapshot,
    CourseOutcome,
    Department,
    ExamSchedule,
    Faculty,
    FacultyConstraint,
    FeeAccount,
    FeePayment,
    HostelBlock,
    InstitutionSetting,
    LeaveRequest,
    LibraryVisit,
    PlacementDrive,
    ScanDevice,
    ScanEvent,
    Student,
    Subject,
    TimetableSlot,
    User,
    WorkloadAllocation,
)
from app.services.notifications import list_notifications_for_user


def resolve_department_scope(user: User, requested_dept: str | None) -> str | None:
    """Enforce department-level isolation for HOD/faculty/advisors while allowing executives cross-dept filtering."""
    req = requested_dept.strip().upper() if requested_dept and requested_dept.strip() else None
    if user.role in EXEC_ROLES:
        return req

    if user.role in {"hod", "faculty", "class_advisor"}:
        user_dept = (user.department_code or "").strip().upper()
        if not user_dept:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Department assignment is required for analytics access",
            )
        if req and req != user_dept:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Role '{user.role}' cannot access analytics for department '{req}'",
            )
        return user_dept

    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail=f"Role '{user.role}' is not authorized to access cohort analytics",
    )


def _paginate(items: list, page: int, page_size: int) -> dict:
    total = len(items)
    total_pages = max(1, math.ceil(total / page_size)) if total else 1
    safe_page = min(max(1, page), total_pages)
    start = (safe_page - 1) * page_size
    end = start + page_size
    return {
        "items": items[start:end],
        "total": total,
        "page": safe_page,
        "pageSize": page_size,
        "totalPages": total_pages,
    }


def _attendance_threshold(db: Session) -> float:
    setting = db.get(InstitutionSetting, "default")
    return float(setting.attendance_threshold_pct) if setting else 75.0


def _student_latest_exam_pass(stu: Student) -> tuple[bool, str | None]:
    """Determine authoritative pass/fail from latest recorded semester_results; fallback to arrear_count == 0."""
    sems = sorted(stu.semester_results or [], key=lambda r: r.get("semester", 0))
    if sems:
        latest = sems[-1]
        res_str = str(latest.get("result", "")).upper()
        if res_str in {"PASS", "FAIL"}:
            return res_str == "PASS", res_str
    passed = stu.arrear_count == 0
    return passed, ("PASS" if passed else "FAIL")


def _parse_lpa_value(pkg: str | None) -> float | None:
    if not pkg:
        return None
    m = re.search(r"(\d+(?:\.\d+)?)", pkg.replace(",", ""))
    return float(m.group(1)) if m else None


def get_attendance_analytics(
    db: Session,
    department_code: str | None = None,
    semester: int | None = None,
    page: int = 1,
    page_size: int = 50,
) -> dict:
    threshold = _attendance_threshold(db)
    stu_query = select(Student).order_by(Student.attendance.asc(), Student.register_no.asc())
    if department_code:
        stu_query = stu_query.where(Student.department_code == department_code.upper())
    if semester is not None:
        stu_query = stu_query.where(Student.semester == semester)
    students = list(db.scalars(stu_query).all())

    sess_query = select(AttendanceSession).order_by(AttendanceSession.date.asc())
    if department_code:
        sess_query = sess_query.where(AttendanceSession.department_code == department_code.upper())
    if semester is not None:
        sess_query = sess_query.where(AttendanceSession.semester == semester)
    sessions = list(db.scalars(sess_query).all())

    sess_ids = [s.id for s in sessions]
    records = list(
        db.scalars(select(AttendanceRecord).where(AttendanceRecord.session_id.in_(sess_ids))).all()
    ) if sess_ids else []
    recs_by_session: dict[str, list[AttendanceRecord]] = defaultdict(list)
    for r in records:
        recs_by_session[r.session_id].append(r)

    total_students = len(students)
    avg_att = round(sum(s.attendance for s in students) / total_students, 2) if total_students else None
    shortage_students = [s for s in students if s.attendance < threshold]
    critical_students = [s for s in students if s.attendance < 65]

    present_records = sum(1 for r in records if r.status in {"present", "late"})
    session_present_rate = round((present_records / len(records)) * 100.0, 2) if records else None

    dept_buckets: dict[str, list[Student]] = defaultdict(list)
    sem_buckets: dict[int, list[Student]] = defaultdict(list)
    for s in students:
        dept_buckets[s.department_code].append(s)
        sem_buckets[s.semester].append(s)

    by_dept = [
        {
            "departmentCode": d,
            "studentCount": len(rows),
            "avgAttendancePct": round(sum(x.attendance for x in rows) / len(rows), 2),
            "shortageCount": sum(1 for x in rows if x.attendance < threshold),
        }
        for d, rows in sorted(dept_buckets.items())
    ]
    by_sem = [
        {
            "semester": sem,
            "studentCount": len(rows),
            "avgAttendancePct": round(sum(x.attendance for x in rows) / len(rows), 2),
            "shortageCount": sum(1 for x in rows if x.attendance < threshold),
        }
        for sem, rows in sorted(sem_buckets.items())
    ]

    date_buckets: dict[str, dict[str, int]] = defaultdict(lambda: {"sessions": 0, "marked": 0, "present": 0})
    for sess in sessions:
        b = date_buckets[sess.date]
        b["sessions"] += 1
        srecs = recs_by_session.get(sess.id, [])
        b["marked"] += len(srecs)
        b["present"] += sum(1 for r in srecs if r.status in {"present", "late"})

    session_trend = [
        {
            "date": dt,
            "sessionsCount": vals["sessions"],
            "markedRecords": vals["marked"],
            "presentRatePct": round((vals["present"] / vals["marked"]) * 100.0, 1) if vals["marked"] else None,
        }
        for dt, vals in sorted(date_buckets.items())
    ]

    shortage_rows = [
        {
            "registerNo": s.register_no,
            "name": s.name,
            "departmentCode": s.department_code,
            "semester": s.semester,
            "section": s.section,
            "attendancePct": s.attendance,
            "deficitPct": round(max(0.0, threshold - s.attendance), 1),
            "severity": "CRITICAL" if s.attendance < 65 else "SHORTAGE",
        }
        for s in shortage_students
    ]

    return {
        "thresholdPct": threshold,
        "authoritativeSource": "students.attendance (updated on AttendanceSession completion) + attendance_sessions / attendance_records",
        "departmentScope": department_code.upper() if department_code else "ALL",
        "semesterScope": semester,
        "summary": {
            "totalStudents": total_students,
            "avgAttendancePct": avg_att,
            "aboveThresholdCount": total_students - len(shortage_students),
            "belowThresholdCount": len(shortage_students),
            "criticalBelow65Count": len(critical_students),
            "sessionsConductedCount": len(sessions),
            "sessionRecordsCount": len(records),
            "sessionPresentRatePct": session_present_rate,
        },
        "byDepartment": by_dept,
        "bySemester": by_sem,
        "sessionTrend": session_trend,
        "shortageList": _paginate(shortage_rows, page, page_size),
    }


def get_academic_analytics(
    db: Session,
    department_code: str | None = None,
    semester: int | None = None,
    page: int = 1,
    page_size: int = 50,
) -> dict:
    stu_query = select(Student).order_by(Student.cgpa.desc(), Student.register_no.asc())
    if department_code:
        stu_query = stu_query.where(Student.department_code == department_code.upper())
    if semester is not None:
        stu_query = stu_query.where(Student.semester == semester)
    students = list(db.scalars(stu_query).all())

    fac_query = select(Faculty)
    if department_code:
        fac_query = fac_query.where(Faculty.department_code == department_code.upper())
    faculty_list = list(db.scalars(fac_query).all())
    fac_by_dept: dict[str, int] = defaultdict(int)
    for f in faculty_list:
        fac_by_dept[f.department_code] += 1

    exam_query = select(ExamSchedule)
    if department_code:
        exam_query = exam_query.where(ExamSchedule.department_code == department_code.upper())
    if semester is not None:
        exam_query = exam_query.where(ExamSchedule.semester == semester)
    exams = list(db.scalars(exam_query).all())

    total_students = len(students)
    evaluated_from_results = sum(1 for s in students if s.semester_results)
    pass_count = 0
    student_rows = []
    dept_buckets: dict[str, list[Student]] = defaultdict(list)
    sem_buckets: dict[int, list[Student]] = defaultdict(list)
    bands = {"9.0-10.0": 0, "8.0-8.99": 0, "7.0-7.99": 0, "6.0-6.99": 0, "< 6.0": 0}

    for s in students:
        passed, latest_res = _student_latest_exam_pass(s)
        if passed:
            pass_count += 1
        dept_buckets[s.department_code].append(s)
        sem_buckets[s.semester].append(s)
        if s.cgpa >= 9.0:
            bands["9.0-10.0"] += 1
        elif s.cgpa >= 8.0:
            bands["8.0-8.99"] += 1
        elif s.cgpa >= 7.0:
            bands["7.0-7.99"] += 1
        elif s.cgpa >= 6.0:
            bands["6.0-6.99"] += 1
        else:
            bands["< 6.0"] += 1

        student_rows.append({
            "registerNo": s.register_no,
            "name": s.name,
            "departmentCode": s.department_code,
            "year": s.year,
            "semester": s.semester,
            "section": s.section,
            "cgpa": s.cgpa,
            "attendancePct": s.attendance,
            "arrearCount": s.arrear_count,
            "latestResult": latest_res,
            "placementStatus": s.placement_status,
        })

    by_dept = []
    for d, rows in sorted(dept_buckets.items()):
        d_pass = sum(1 for x in rows if _student_latest_exam_pass(x)[0])
        by_dept.append({
            "departmentCode": d,
            "studentCount": len(rows),
            "facultyCount": fac_by_dept.get(d, 0),
            "avgCgpa": round(sum(x.cgpa for x in rows) / len(rows), 2),
            "avgAttendancePct": round(sum(x.attendance for x in rows) / len(rows), 2),
            "passPct": round((d_pass / len(rows)) * 100.0, 2),
            "arrearsCount": sum(1 for x in rows if x.arrear_count > 0),
            "placedCount": sum(1 for x in rows if x.placement_status == "placed"),
        })

    by_sem = []
    for sem, rows in sorted(sem_buckets.items()):
        s_pass = sum(1 for x in rows if _student_latest_exam_pass(x)[0])
        by_sem.append({
            "semester": sem,
            "studentCount": len(rows),
            "avgCgpa": round(sum(x.cgpa for x in rows) / len(rows), 2),
            "avgAttendancePct": round(sum(x.attendance for x in rows) / len(rows), 2),
            "passPct": round((s_pass / len(rows)) * 100.0, 2),
            "arrearsCount": sum(1 for x in rows if x.arrear_count > 0),
        })

    return {
        "authoritativeSource": "students.semester_results + students.cgpa + exam_schedules",
        "departmentScope": department_code.upper() if department_code else "ALL",
        "semesterScope": semester,
        "summary": {
            "totalStudents": total_students,
            "evaluatedFromResultsCount": evaluated_from_results,
            "avgCgpa": round(sum(s.cgpa for s in students) / total_students, 2) if total_students else None,
            "passCount": pass_count,
            "failCount": total_students - pass_count,
            "passPercentage": round((pass_count / total_students) * 100.0, 2) if total_students else None,
            "studentsWithArrears": sum(1 for s in students if s.arrear_count > 0),
            "totalExamsScheduled": len(exams),
            "upcomingExamsCount": sum(1 for e in exams if e.status == "upcoming"),
            "completedExamsCount": sum(1 for e in exams if e.status == "completed"),
        },
        "byDepartment": by_dept,
        "bySemester": by_sem,
        "cgpaDistribution": [{"band": k, "count": v} for k, v in bands.items()],
        "studentPerformance": _paginate(student_rows, page, page_size),
    }


def get_workload_analytics(
    db: Session,
    department_code: str | None = None,
    page: int = 1,
    page_size: int = 50,
) -> dict:
    fac_query = select(Faculty).order_by(Faculty.department_code, Faculty.id)
    if department_code:
        fac_query = fac_query.where(Faculty.department_code == department_code.upper())
    faculties = list(db.scalars(fac_query).all())
    fids = [f.id for f in faculties]

    c_map = {
        c.faculty_id: c
        for c in db.scalars(select(FacultyConstraint).where(FacultyConstraint.faculty_id.in_(fids))).all()
    } if fids else {}

    slots_query = select(TimetableSlot)
    if department_code:
        slots_query = slots_query.where(TimetableSlot.department_code == department_code.upper())
    slots = list(db.scalars(slots_query).all())
    scheduled_by_name: dict[str, int] = defaultdict(int)
    for sl in slots:
        scheduled_by_name[sl.faculty] += 1

    # Latest optimization run per department (if any exist)
    alloc_query = select(WorkloadAllocation).order_by(desc(WorkloadAllocation.created_at), WorkloadAllocation.id.desc())
    if department_code:
        alloc_query = alloc_query.where(WorkloadAllocation.department_code == department_code.upper())
    all_allocs = list(db.scalars(alloc_query).all())

    latest_run_by_dept: dict[str, str] = {}
    alloc_hours_by_fid: dict[str, int] = defaultdict(int)
    alloc_courses_by_fid: dict[str, int] = defaultdict(int)
    for a in all_allocs:
        if a.department_code not in latest_run_by_dept:
            latest_run_by_dept[a.department_code] = a.run_id
        if latest_run_by_dept[a.department_code] == a.run_id:
            alloc_hours_by_fid[a.faculty_id] += a.weekly_hours
            alloc_courses_by_fid[a.faculty_id] += 1

    rows = []
    for f in faculties:
        c = c_map.get(f.id)
        max_h = c.max_weekly_hours if c else 16
        min_h = c.min_weekly_hours if c else 4
        sched_h = scheduled_by_name.get(f.name, 0)
        opt_h = alloc_hours_by_fid.get(f.id)
        effective_h = opt_h if opt_h is not None else sched_h
        rows.append({
            "facultyId": f.id,
            "facultyName": f.name,
            "departmentCode": f.department_code,
            "designation": f.designation,
            "specialization": f.specialization,
            "minWeeklyHours": min_h,
            "maxWeeklyHours": max_h,
            "scheduledPeriods": sched_h,
            "latestOptimizedHours": opt_h,
            "latestOptimizedCourses": alloc_courses_by_fid.get(f.id, 0),
            "utilizationPct": round((effective_h / max_h) * 100.0, 1) if max_h else 0.0,
            "overloaded": effective_h > max_h,
        })

    total_fac = len(rows)
    return {
        "authoritativeSource": "faculty + faculty_constraints + timetable_slots + workload_allocations",
        "departmentScope": department_code.upper() if department_code else "ALL",
        "summary": {
            "totalFaculty": total_fac,
            "constrainedCount": len(c_map),
            "avgMaxWeeklyHours": round(sum(r["maxWeeklyHours"] for r in rows) / total_fac, 1) if total_fac else None,
            "avgScheduledPeriods": round(sum(r["scheduledPeriods"] for r in rows) / total_fac, 1) if total_fac else None,
            "optimizationRunsDepartments": latest_run_by_dept,
            "overloadedCount": sum(1 for r in rows if r["overloaded"]),
        },
        "facultyWorkload": _paginate(rows, page, page_size),
    }


def get_co_and_exam_analytics(
    db: Session,
    department_code: str | None = None,
    page: int = 1,
    page_size: int = 50,
) -> dict:
    exam_query = select(ExamSchedule).order_by(ExamSchedule.exam_date)
    if department_code:
        exam_query = exam_query.where(ExamSchedule.department_code == department_code.upper())
    exams = list(db.scalars(exam_query).all())

    snap_query = select(CoAttainmentSnapshot).order_by(CoAttainmentSnapshot.subject_code, CoAttainmentSnapshot.co_code)
    if department_code:
        snap_query = snap_query.where(CoAttainmentSnapshot.department_code == department_code.upper())
    snapshots = list(db.scalars(snap_query).all())

    co_query = select(CourseOutcome)
    co_rows = list(db.scalars(co_query).all())
    subj_map = {s.code: s for s in db.scalars(select(Subject)).all()}
    if department_code:
        dept = department_code.upper()
        co_rows = [co for co in co_rows if subj_map.get(co.subject_code) and subj_map[co.subject_code].department_code == dept]

    level_counts = {"level0": 0, "level1": 0, "level2": 0, "level3": 0}
    snap_items = []
    for sn in snapshots:
        level_counts[f"level{sn.attainment_level}"] = level_counts.get(f"level{sn.attainment_level}", 0) + 1
        subj = subj_map.get(sn.subject_code)
        snap_items.append({
            "id": sn.id,
            "subjectCode": sn.subject_code,
            "subjectName": subj.name if subj else sn.subject_code,
            "departmentCode": sn.department_code,
            "coCode": sn.co_code,
            "targetThresholdPct": sn.target_threshold_pct,
            "directAttainmentPct": sn.direct_attainment_pct,
            "indirectAttainmentPct": sn.indirect_attainment_pct,
            "finalAttainmentPct": sn.final_attainment_pct,
            "attainmentLevel": sn.attainment_level,
            "studentsAboveThreshold": sn.students_above_threshold,
            "totalStudents": sn.total_students,
            "computedAt": sn.computed_at,
        })

    return {
        "authoritativeSource": "exam_schedules + course_outcomes + co_attainment_snapshots (SLEPA pending)",
        "departmentScope": department_code.upper() if department_code else "ALL",
        "examSummary": {
            "total": len(exams),
            "upcoming": sum(1 for e in exams if e.status == "upcoming"),
            "ongoing": sum(1 for e in exams if e.status == "ongoing"),
            "completed": sum(1 for e in exams if e.status == "completed"),
            "schedules": [
                {
                    "id": e.id, "title": e.title, "subjectCode": e.subject_code,
                    "subjectName": e.subject_name, "departmentCode": e.department_code,
                    "semester": e.semester, "examDate": e.exam_date, "status": e.status, "maxMarks": e.max_marks,
                }
                for e in exams
            ],
        },
        "coSummary": {
            "outcomesConfiguredCount": len(co_rows),
            "subjectsConfiguredCount": len({c.subject_code for c in co_rows}),
            "snapshotsComputedCount": len(snapshots),
            "avgFinalAttainmentPct": round(sum(s.final_attainment_pct for s in snapshots) / len(snapshots), 2) if snapshots else None,
            "levelDistribution": level_counts,
        },
        "coSnapshots": _paginate(snap_items, page, page_size),
    }


def get_fee_analytics(
    db: Session,
    department_code: str | None = None,
    page: int = 1,
    page_size: int = 50,
) -> dict:
    acct_query = select(FeeAccount).order_by(FeeAccount.student_reg_no)
    if department_code:
        acct_query = acct_query.where(FeeAccount.department_code == department_code.upper())
    accounts = list(db.scalars(acct_query).all())

    reg_set = {a.student_reg_no for a in accounts}
    pay_query = select(FeePayment).order_by(desc(FeePayment.paid_at), desc(FeePayment.id))
    payments = list(db.scalars(pay_query).all())
    if department_code:
        payments = [p for p in payments if p.student_reg_no in reg_set]

    comp_totals: dict[str, dict[str, int]] = {
        c: {"total": 0, "paid": 0, "pending": 0}
        for c in ("tuition", "exam", "library", "lab", "hostel", "transport")
    }
    dept_totals: dict[str, dict[str, int]] = defaultdict(lambda: {"billed": 0, "collected": 0, "pending": 0, "accounts": 0})
    total_billed = 0
    total_collected = 0
    acct_rows = []

    for a in accounts:
        billed = a.tuition_total + a.exam_total + a.library_total + a.lab_total + a.hostel_total + a.transport_total
        paid = a.tuition_paid + a.exam_paid + a.library_paid + a.lab_paid + a.hostel_paid + a.transport_paid
        pending = max(0, billed - paid)
        total_billed += billed
        total_collected += paid

        dbkt = dept_totals[a.department_code]
        dbkt["billed"] += billed
        dbkt["collected"] += paid
        dbkt["pending"] += pending
        dbkt["accounts"] += 1

        for comp in comp_totals:
            t_val = getattr(a, f"{comp}_total")
            p_val = getattr(a, f"{comp}_paid")
            comp_totals[comp]["total"] += t_val
            comp_totals[comp]["paid"] += p_val
            comp_totals[comp]["pending"] += max(0, t_val - p_val)

        acct_rows.append({
            "studentRegNo": a.student_reg_no,
            "studentName": a.student_name,
            "departmentCode": a.department_code,
            "totalBilled": billed,
            "totalPaid": paid,
            "pendingAmount": pending,
            "status": "Paid" if pending == 0 else "Due",
        })

    total_pending = max(0, total_billed - total_collected)
    return {
        "authoritativeSource": "fee_accounts + fee_payments",
        "departmentScope": department_code.upper() if department_code else "ALL",
        "summary": {
            "accountsCount": len(accounts),
            "paymentsCount": len(payments),
            "totalBilled": total_billed,
            "totalCollected": total_collected,
            "totalPending": total_pending,
            "collectionRatePct": round((total_collected / total_billed) * 100.0, 2) if total_billed else None,
            "defaultersCount": sum(1 for r in acct_rows if r["pendingAmount"] > 0),
        },
        "componentBreakdown": [
            {"component": k, **v} for k, v in comp_totals.items()
        ],
        "byDepartment": [
            {"departmentCode": k, **v} for k, v in sorted(dept_totals.items())
        ],
        "recentPayments": [
            {
                "id": p.id, "studentRegNo": p.student_reg_no, "component": p.component,
                "amount": p.amount, "mode": p.mode, "transactionId": p.transaction_id, "paidAt": p.paid_at,
            }
            for p in payments[:15]
        ],
        "accounts": _paginate(acct_rows, page, page_size),
    }


def build_dashboard_summary(db: Session, user: User, department_code: str | None = None) -> dict:
    """Return strictly role-scoped, database-truth dashboard payload for the authenticated user."""
    role = user.role
    today_iso = datetime.now(timezone.utc).date().isoformat()
    threshold = _attendance_threshold(db)

    # 1. Student & Parent: strictly linked student only
    if role in {"student", "parent"}:
        reg = (user.linked_student_reg_no or "").upper()
        stu = db.get(Student, reg) if reg else None
        if not stu:
            return {"role": role, "linkedStudent": None, "dataAvailable": False}

        scans = list(db.scalars(select(ScanEvent).where(ScanEvent.student_reg_no == reg).order_by(desc(ScanEvent.timestamp))).all())
        today_scans = [s for s in scans if s.timestamp[:10] == today_iso]
        att_recs = list(
            db.execute(
                select(AttendanceRecord, AttendanceSession)
                .join(AttendanceSession, AttendanceRecord.session_id == AttendanceSession.id)
                .where(AttendanceRecord.student_reg_no == reg)
                .order_by(desc(AttendanceSession.date))
            ).all()
        )
        fee_acct = db.get(FeeAccount, reg)
        fee_payments = list(db.scalars(select(FeePayment).where(FeePayment.student_reg_no == reg).order_by(desc(FeePayment.paid_at))).all())
        issues = list(db.scalars(select(BookIssue).where(BookIssue.student_reg_no == reg)).all())
        visits_today = [v for v in db.scalars(select(LibraryVisit).where(LibraryVisit.student_reg_no == reg)).all() if v.entry_time[:10] == today_iso]
        leaves = list(db.scalars(select(LeaveRequest).where(LeaveRequest.requester_reg_no == reg)).all())

        fee_summary = None
        if fee_acct:
            billed = fee_acct.tuition_total + fee_acct.exam_total + fee_acct.library_total + fee_acct.lab_total + fee_acct.hostel_total + fee_acct.transport_total
            paid = fee_acct.tuition_paid + fee_acct.exam_paid + fee_acct.library_paid + fee_acct.lab_paid + fee_acct.hostel_paid + fee_acct.transport_paid
            fee_summary = {"totalBilled": billed, "totalPaid": paid, "pendingAmount": max(0, billed - paid)}

        subject_att_map: dict[str, dict[str, int]] = defaultdict(lambda: {"total": 0, "present": 0})
        for rec, sess in att_recs:
            subject_att_map[sess.subject_code]["total"] += 1
            if rec.status in {"present", "late"}:
                subject_att_map[sess.subject_code]["present"] += 1

        return {
            "role": role,
            "dataAvailable": True,
            "thresholdPct": threshold,
            "linkedStudent": {"registerNo": stu.register_no, "name": stu.name, "departmentCode": stu.department_code, "semester": stu.semester},
            "todayStatus": {
                "scansTodayCount": len(today_scans),
                "latestScan": (
                    {"module": scans[0].module, "action": scans[0].action, "location": scans[0].location, "timestamp": scans[0].timestamp, "status": scans[0].status}
                    if scans else None
                ),
                "libraryVisitsToday": len(visits_today),
                "busAssigned": stu.bus_no,
                "hostelBlock": stu.hostel_block,
                "activeBookIssuesCount": sum(1 for i in issues if i.status == "issued"),
            },
            "attendanceSummary": {
                "overallPct": stu.attendance,
                "sessionsRecorded": len(att_recs),
                "sessionsPresent": sum(1 for rec, _ in att_recs if rec.status in {"present", "late"}),
                "bySubject": [
                    {"subjectCode": sc, "total": v["total"], "present": v["present"], "pct": round((v["present"] / v["total"]) * 100.0, 1)}
                    for sc, v in sorted(subject_att_map.items())
                ],
            },
            "feeSummary": fee_summary,
            "recentPaymentsCount": len(fee_payments),
            "leaveRequestsCount": len(leaves),
            "unreadNotificationsCount": sum(1 for n in list_notifications_for_user(db, user) if not n["read"]),
        }

    # 2. Accountant
    if role == "accountant":
        fees = get_fee_analytics(db, department_code=None, page=1, page_size=15)
        return {"role": role, "fees": fees}

    # 3. Security
    if role == "security":
        devices = list(db.scalars(select(ScanDevice).order_by(ScanDevice.id)).all())
        events = list(db.scalars(select(ScanEvent).order_by(desc(ScanEvent.timestamp)).limit(25)).all())
        today_events = [e for e in events if e.timestamp[:10] == today_iso]
        return {
            "role": role,
            "summary": {
                "totalDevices": len(devices),
                "onlineDevices": sum(1 for d in devices if d.status == "online"),
                "offlineDevices": sum(1 for d in devices if d.status != "online"),
                "todayScansCount": len(today_events),
                "invalidScansCount": sum(1 for e in events if e.status != "success"),
            },
            "devices": [{"id": d.id, "name": d.name, "module": d.module, "location": d.location, "status": d.status, "lastOnline": d.last_online, "operator": d.operator} for d in devices],
            "recentEvents": [{"id": e.id, "studentRegNo": e.student_reg_no, "studentName": e.student_name, "module": e.module, "location": e.location, "action": e.action, "status": e.status, "timestamp": e.timestamp} for e in events],
        }

    # 4. Specialized ERP roles (Librarian, Hostel Warden, Transport Manager, Placement)
    if role in LIBRARY_STAFF_ROLES - EXEC_ROLES:
        books = list(db.scalars(select(Book)).all())
        issues = list(db.scalars(select(BookIssue)).all())
        visits = list(db.scalars(select(LibraryVisit)).all())
        return {
            "role": role,
            "summary": {
                "totalBooks": len(books),
                "totalCopies": sum(b.copies for b in books),
                "availableCopies": sum(b.available for b in books),
                "activeIssued": sum(1 for i in issues if i.status == "issued"),
                "overdueCount": sum(1 for i in issues if i.status == "overdue"),
                "returnedCount": sum(1 for i in issues if i.status == "returned"),
                "visitsToday": sum(1 for v in visits if v.entry_time[:10] == today_iso),
            },
        }

    if role in HOSTEL_STAFF_ROLES - EXEC_ROLES:
        blocks = list(db.scalars(select(HostelBlock).order_by(HostelBlock.block)).all())
        hostel_students = list(db.scalars(select(Student).where(Student.hostel_block.is_not(None))).all())
        hostel_scans_today = [
            e for e in db.scalars(select(ScanEvent).where(ScanEvent.module == "Hostel")).all()
            if e.timestamp[:10] == today_iso
        ]
        approved_leaves = len(db.scalars(select(LeaveRequest).where(LeaveRequest.role == "student", LeaveRequest.status == "approved")).all())
        return {
            "role": role,
            "summary": {
                "hostelStudents": len(hostel_students),
                "totalCapacity": sum(b.capacity for b in blocks),
                "totalOccupied": sum(b.occupied for b in blocks),
                "todayCheckins": len(hostel_scans_today),
                "approvedStudentLeaves": approved_leaves,
            },
            "blocks": [{"block": b.block, "type": b.type, "capacity": b.capacity, "occupied": b.occupied, "warden": b.warden} for b in blocks],
        }

    if role in TRANSPORT_STAFF_ROLES - EXEC_ROLES:
        routes = list(db.scalars(select(BusRoute).order_by(BusRoute.bus_no)).all())
        bus_students = list(db.scalars(select(Student).where(Student.bus_no.is_not(None))).all())
        bus_scans_today = {
            e.student_reg_no for e in db.scalars(select(ScanEvent).where(ScanEvent.module == "Transport")).all()
            if e.timestamp[:10] == today_iso and e.status == "success"
        }
        return {
            "role": role,
            "summary": {
                "totalBuses": len(routes),
                "studentsAssigned": len(bus_students),
                "boardedToday": len(bus_scans_today),
                "totalCapacity": sum(r.capacity for r in routes),
                "totalOccupied": sum(r.occupied for r in routes),
            },
            "routes": [{"busNo": r.bus_no, "route": r.route, "driver": r.driver, "capacity": r.capacity, "occupied": r.occupied} for r in routes],
        }

    if role in (PLACEMENT_STAFF_ROLES | {"hr_manager"}) - EXEC_ROLES:
        students = list(db.scalars(select(Student)).all())
        final_yr = [s for s in students if s.year >= 3]
        placed = [s for s in final_yr if s.placement_status == "placed"]
        drives = list(db.scalars(select(PlacementDrive)).all())
        pkgs = [v for v in ([_parse_lpa_value(d.package) for d in drives] + [_parse_lpa_value(s.placement_package) for s in placed]) if v is not None]
        return {
            "role": role,
            "summary": {
                "finalYearCount": len(final_yr),
                "placedCount": len(placed),
                "placementRatePct": round((len(placed) / len(final_yr)) * 100.0, 1) if final_yr else None,
                "activeDrivesCount": sum(1 for d in drives if d.status == "published"),
                "withArrearsCount": sum(1 for s in final_yr if s.arrear_count > 0),
                "highestPackageLpa": max(pkgs) if pkgs else None,
                "avgPackageLpa": round(sum(pkgs) / len(pkgs), 2) if pkgs else None,
            },
        }

    # 5. Executive, HOD, Faculty, Class Advisor
    dept_scope = resolve_department_scope(user, department_code)
    acad = get_academic_analytics(db, department_code=dept_scope, page=1, page_size=10)
    att = get_attendance_analytics(db, department_code=dept_scope, page=1, page_size=10)

    if role in {"faculty", "class_advisor"}:
        weekday = datetime.now().strftime("%A")
        slots = list(
            db.scalars(
                select(TimetableSlot)
                .where(TimetableSlot.department_code == dept_scope)
                .order_by(TimetableSlot.day, TimetableSlot.period)
            ).all()
        )
        my_slots = [sl for sl in slots if sl.faculty == user.name] or slots
        todays_slots = [sl for sl in my_slots if sl.day == weekday]
        subjects = list(db.scalars(select(Subject).where(Subject.department_code == dept_scope)).all())
        assigns = list(db.scalars(select(AssignmentItem).where(AssignmentItem.department_code == dept_scope)).all())
        return {
            "role": role,
            "departmentScope": dept_scope,
            "todayWeekday": weekday,
            "academicSummary": acad["summary"],
            "attendanceSummary": att["summary"],
            "shortageWatchlist": att["shortageList"]["items"][:8],
            "summary": {
                "departmentStudents": acad["summary"]["totalStudents"],
                "departmentSubjects": len(subjects),
                "todaysClassesCount": len(todays_slots),
                "weeklyScheduledCount": len(my_slots),
                "assignmentsCount": len(assigns),
            },
            "todaysTimetable": [
                {"period": sl.period, "time": sl.time, "subjectCode": sl.subject_code, "subject": sl.subject, "room": sl.room, "section": f"{sl.department_code}-{sl.section or ''}", "day": sl.day}
                for sl in (todays_slots or my_slots[:6])
            ],
        }

    # Executive & HOD unified summary
    workload = get_workload_analytics(db, department_code=dept_scope, page=1, page_size=10)
    co_exam = get_co_and_exam_analytics(db, department_code=dept_scope, page=1, page_size=10)
    fees = get_fee_analytics(db, department_code=dept_scope, page=1, page_size=10)

    adm_query = select(AdmissionApplication)
    if dept_scope:
        adm_query = adm_query.where(AdmissionApplication.department_code == dept_scope)
    admissions = list(db.scalars(adm_query).all())
    adm_by_dept: dict[str, int] = defaultdict(int)
    for a in admissions:
        adm_by_dept[a.department_code] += 1

    hostels = list(db.scalars(select(HostelBlock).order_by(HostelBlock.block)).all())
    scans = list(db.scalars(select(ScanEvent).order_by(desc(ScanEvent.timestamp)).limit(10)).all())
    depts_total = len(db.scalars(select(Department.code)).all())
    faculty_total = workload["summary"]["totalFaculty"]

    return {
        "role": role,
        "departmentScope": dept_scope or "ALL",
        "departmentsCount": 1 if dept_scope else depts_total,
        "facultyCount": faculty_total,
        "academicSummary": acad["summary"],
        "byDepartment": acad["byDepartment"],
        "bySemester": acad["bySemester"],
        "cgpaDistribution": acad["cgpaDistribution"],
        "attendanceSummary": att["summary"],
        "attendanceThresholdPct": att["thresholdPct"],
        "sessionTrend": att["sessionTrend"],
        "shortageWatchlist": att["shortageList"]["items"][:8],
        "workloadSummary": workload["summary"],
        "coSummary": co_exam["coSummary"],
        "examSummary": {k: v for k, v in co_exam["examSummary"].items() if k != "schedules"},
        "feeSummary": fees["summary"],
        "feeByDepartment": fees["byDepartment"],
        "admissionsByDepartment": [{"departmentCode": k, "count": v} for k, v in sorted(adm_by_dept.items())],
        "admissionsCount": len(admissions),
        "hostelBlocks": [{"name": b.block, "occupied": b.occupied, "capacity": max(0, b.capacity - b.occupied)} for b in hostels],
        "recentScans": [
            {"id": s.id, "studentName": s.student_name, "module": s.module, "action": s.action, "status": s.status, "timestamp": s.timestamp}
            for s in scans
        ],
    }
