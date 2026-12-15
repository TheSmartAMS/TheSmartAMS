"""Academic persistence router: departments, faculty, subjects, timetable, attendance, exams, marks, assignments."""

from datetime import datetime, timezone
import uuid
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.core.deps import (
    ACADEMIC_STAFF_ROLES,
    EXEC_ROLES,
    ensure_student_access,
    get_current_user,
    log_audit,
    require_roles,
)
from app.db.session import get_db
from app.models.entities import (
    AssignmentItem,
    AssignmentSubmission,
    AttendanceRecord,
    AttendanceSession,
    Department,
    ExamSchedule,
    Faculty,
    Student,
    Subject,
    TimetableSlot,
    User,
)
from app.services.notifications import create_notification
from app.routers.smart_id import _resolve_student_from_input
from app.schemas.schemas import (
    AssignmentCreate,
    AssignmentGradeRequest,
    AssignmentViewOut,
    AttendanceMarkRequest,
    AttendanceRecordOut,
    AttendanceSessionCreate,
    AttendanceSessionOut,
    DepartmentCreate,
    DepartmentOut,
    ExamScheduleCreate,
    ExamScheduleOut,
    FacultyCreate,
    FacultyOut,
    StudentOut,
    SubjectCreate,
    SubjectMarksEntry,
    SubjectOut,
    TimetableSlotCreate,
    TimetableSlotDetailOut,
)

router = APIRouter(prefix="/api/v1", tags=["Academics"])


# --- Departments, Faculty, Subjects ---


@router.get("/departments", response_model=list[DepartmentOut])
def list_departments(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = db.scalars(select(Department).order_by(Department.code)).all()
    return [DepartmentOut.model_validate(d) for d in rows]


@router.post("/departments", response_model=DepartmentOut, status_code=status.HTTP_201_CREATED)
def create_department(
    payload: DepartmentCreate,
    current_user: User = Depends(require_roles(*EXEC_ROLES)),
    db: Session = Depends(get_db),
):
    code = payload.code.strip().upper()
    if db.get(Department, code):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Department code already exists")
    dept = Department(
        code=code,
        name=payload.name.strip(),
        full_name=payload.full_name.strip(),
        hod=payload.hod.strip(),
        programs=payload.programs,
        description=payload.description,
        established=payload.established,
        vision=payload.vision,
        mission=payload.mission,
    )
    db.add(dept)
    log_audit(db, current_user, "Department Created", "Departments", code)
    db.commit()
    db.refresh(dept)
    return DepartmentOut.model_validate(dept)


@router.get("/faculty", response_model=list[FacultyOut])
def list_faculty(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = db.scalars(select(Faculty).order_by(Faculty.id)).all()
    return [FacultyOut.model_validate(f) for f in rows]


@router.post("/faculty", response_model=FacultyOut, status_code=status.HTTP_201_CREATED)
def create_faculty(
    payload: FacultyCreate,
    current_user: User = Depends(require_roles(*(EXEC_ROLES | {"hod"}))),
    db: Session = Depends(get_db),
):
    dept_code = payload.department_code.upper()
    if not db.get(Department, dept_code):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Department not found")
    existing_count = len(db.scalars(select(Faculty.id)).all())
    fac_id = f"FAC{existing_count + 1:03d}"
    while db.get(Faculty, fac_id):
        existing_count += 1
        fac_id = f"FAC{existing_count + 1:03d}"

    fac = Faculty(
        id=fac_id,
        name=payload.name.strip(),
        department_code=dept_code,
        designation=payload.designation,
        email=payload.email.strip(),
        phone=payload.phone.strip(),
        experience=payload.experience,
        qualification=payload.qualification,
        specialization=payload.specialization,
        subjects=payload.subjects,
        join_date=datetime.now(timezone.utc).date().isoformat(),
    )
    db.add(fac)
    log_audit(db, current_user, "Faculty Created", "Faculty", fac_id)
    db.commit()
    db.refresh(fac)
    return FacultyOut.model_validate(fac)


@router.delete("/faculty/{faculty_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_faculty(
    faculty_id: str,
    current_user: User = Depends(require_roles(*(EXEC_ROLES | {"hod"}))),
    db: Session = Depends(get_db),
):
    fac = db.get(Faculty, faculty_id)
    if not fac:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Faculty not found")
    db.delete(fac)
    log_audit(db, current_user, "Faculty Removed", "Faculty", faculty_id)
    db.commit()
    return None


@router.get("/subjects", response_model=list[SubjectOut])
def list_subjects(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = db.scalars(select(Subject).order_by(Subject.code)).all()
    return [SubjectOut.model_validate(s) for s in rows]


@router.post("/subjects", response_model=SubjectOut, status_code=status.HTTP_201_CREATED)
def create_subject(
    payload: SubjectCreate,
    current_user: User = Depends(require_roles(*(EXEC_ROLES | {"hod"}))),
    db: Session = Depends(get_db),
):
    code = payload.code.strip().upper()
    dept_code = payload.department_code.upper()
    if db.get(Subject, code):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Subject code already exists")
    if not db.get(Department, dept_code):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Department not found")
    subj = Subject(
        code=code,
        name=payload.name.strip(),
        department_code=dept_code,
        semester=payload.semester,
        credits=payload.credits,
        faculty_id=payload.faculty_id,
    )
    db.add(subj)
    log_audit(db, current_user, "Subject Created", "Subjects", code)
    db.commit()
    db.refresh(subj)
    return SubjectOut.model_validate(subj)


# --- Timetable ---


@router.get("/timetable/slots", response_model=list[TimetableSlotDetailOut])
def list_timetable_slots(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = db.scalars(select(TimetableSlot).order_by(TimetableSlot.id)).all()
    return [TimetableSlotDetailOut.model_validate(t) for t in rows]


@router.post("/timetable/slots", response_model=TimetableSlotDetailOut, status_code=status.HTTP_201_CREATED)
def create_timetable_slot(
    payload: TimetableSlotCreate,
    current_user: User = Depends(require_roles(*ACADEMIC_STAFF_ROLES)),
    db: Session = Depends(get_db),
):
    dept_code = payload.department_code.upper()
    same_time_slots = db.scalars(
        select(TimetableSlot).where(
            TimetableSlot.day == payload.day,
            TimetableSlot.period == payload.period,
        )
    ).all()

    for s in same_time_slots:
        if (
            s.department_code == dept_code
            and s.year == payload.year
            and s.semester == payload.semester
            and s.section == payload.section
        ):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Class clash: {dept_code} Y{payload.year} S{payload.semester} {payload.section} already has {s.subjectCode if hasattr(s, 'subjectCode') else s.subject_code} on {payload.day} P{payload.period}",
            )
        if payload.faculty not in {"Central Library", "Student Seminar Committee", "Faculty Coordinator"} and s.faculty == payload.faculty:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Faculty clash: {payload.faculty} is already scheduled on {payload.day} P{payload.period}",
            )
        if payload.room != "Library" and s.room == payload.room:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Room clash: {payload.room} is already occupied on {payload.day} P{payload.period}",
            )

    slot = TimetableSlot(
        day=payload.day,
        period=payload.period,
        time=payload.time,
        subject=payload.subject.strip(),
        subject_code=payload.subject_code.strip().upper(),
        faculty=payload.faculty.strip(),
        room=payload.room.strip(),
        department_code=dept_code,
        year=payload.year,
        semester=payload.semester,
        section=payload.section.strip().upper(),
        type=payload.type,
    )
    db.add(slot)
    log_audit(db, current_user, "Timetable Slot Added", "Timetable", f"{dept_code}-{payload.section} {payload.day} P{payload.period}")
    db.commit()
    db.refresh(slot)
    return TimetableSlotDetailOut.model_validate(slot)


@router.delete("/timetable/slots/{slot_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_timetable_slot(
    slot_id: int,
    current_user: User = Depends(require_roles(*ACADEMIC_STAFF_ROLES)),
    db: Session = Depends(get_db),
):
    slot = db.get(TimetableSlot, slot_id)
    if not slot:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Timetable slot not found")
    db.delete(slot)
    db.commit()
    return None


# --- Attendance Sessions & Records ---


def _serialize_session(db: Session, sess: AttendanceSession) -> AttendanceSessionOut:
    recs = db.scalars(
        select(AttendanceRecord)
        .where(AttendanceRecord.session_id == sess.id)
        .order_by(AttendanceRecord.student_reg_no)
    ).all()
    return AttendanceSessionOut(
        id=sess.id,
        department_code=sess.department_code,
        year=sess.year,
        semester=sess.semester,
        section=sess.section,
        subject_code=sess.subject_code,
        faculty_username=sess.faculty_username,
        date=sess.date,
        period=sess.period,
        status=sess.status,
        created_at=sess.created_at,
        ended_at=sess.ended_at,
        records=[AttendanceRecordOut.model_validate(r) for r in recs],
    )


@router.get("/attendance/sessions", response_model=list[AttendanceSessionOut])
def list_attendance_sessions(
    current_user: User = Depends(require_roles(*ACADEMIC_STAFF_ROLES)),
    db: Session = Depends(get_db),
):
    sessions = db.scalars(select(AttendanceSession).order_by(desc(AttendanceSession.created_at))).all()
    return [_serialize_session(db, s) for s in sessions]


@router.post("/attendance/sessions", response_model=AttendanceSessionOut, status_code=status.HTTP_201_CREATED)
def create_attendance_session(
    payload: AttendanceSessionCreate,
    current_user: User = Depends(require_roles(*ACADEMIC_STAFF_ROLES)),
    db: Session = Depends(get_db),
):
    now = datetime.now(timezone.utc)
    dept_code = payload.department_code.upper()
    if not db.get(Department, dept_code):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Department not found")

    sess = AttendanceSession(
        id=f"ATT-{uuid.uuid4().hex[:8].upper()}",
        department_code=dept_code,
        year=payload.year,
        semester=payload.semester,
        section=payload.section.upper(),
        subject_code=payload.subject_code.upper(),
        faculty_username=current_user.username,
        date=payload.date or now.date().isoformat(),
        period=payload.period,
        status="active",
        created_at=now.isoformat(),
    )
    db.add(sess)
    log_audit(db, current_user, "Attendance Session Started", "Attendance", f"{dept_code}-{sess.section} {sess.subject_code}")
    db.commit()
    db.refresh(sess)
    return _serialize_session(db, sess)


@router.post("/attendance/sessions/{session_id}/mark", response_model=AttendanceSessionOut)
def mark_attendance(
    session_id: str,
    payload: AttendanceMarkRequest,
    current_user: User = Depends(require_roles(*ACADEMIC_STAFF_ROLES)),
    db: Session = Depends(get_db),
):
    sess = db.get(AttendanceSession, session_id)
    if not sess:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Attendance session not found")
    if sess.status != "active":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Attendance session is already ended")

    student, token_valid = _resolve_student_from_input(db, payload.token_or_reg)
    if not student or not token_valid:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid Smart ID token or register number")
    if not student.card_active and payload.marked_via == "qr":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Card deactivated for {student.name}")

    now_iso = datetime.now(timezone.utc).isoformat()
    existing = db.scalar(
        select(AttendanceRecord).where(
            AttendanceRecord.session_id == session_id,
            AttendanceRecord.student_reg_no == student.register_no,
        )
    )
    if existing:
        if payload.marked_via == "qr" and existing.status == payload.status:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Attendance already recorded for {student.name}",
            )
        existing.status = payload.status
        existing.marked_via = payload.marked_via
        existing.marked_at = now_iso
    else:
        db.add(AttendanceRecord(
            session_id=session_id,
            student_reg_no=student.register_no,
            student_name=student.name,
            status=payload.status,
            marked_via=payload.marked_via,
            marked_at=now_iso,
        ))

    db.commit()
    return _serialize_session(db, sess)


@router.post("/attendance/sessions/{session_id}/end", response_model=AttendanceSessionOut)
def end_attendance_session(
    session_id: str,
    current_user: User = Depends(require_roles(*ACADEMIC_STAFF_ROLES)),
    db: Session = Depends(get_db),
):
    sess = db.get(AttendanceSession, session_id)
    if not sess:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Attendance session not found")
    if sess.status == "completed":
        return _serialize_session(db, sess)

    now_iso = datetime.now(timezone.utc).isoformat()
    class_students = db.scalars(
        select(Student).where(
            Student.department_code == sess.department_code,
            Student.section == sess.section,
        )
    ).all()

    marked_map = {
        r.student_reg_no: r
        for r in db.scalars(select(AttendanceRecord).where(AttendanceRecord.session_id == session_id)).all()
    }
    for s in class_students:
        if s.register_no not in marked_map:
            db.add(AttendanceRecord(
                session_id=session_id,
                student_reg_no=s.register_no,
                student_name=s.name,
                status="absent",
                marked_via="manual",
                marked_at=now_iso,
            ))

    sess.status = "completed"
    sess.ended_at = now_iso
    db.flush()

    # Recompute attendance percentage incrementally from session history
    for s in class_students:
        all_recs = db.scalars(select(AttendanceRecord).where(AttendanceRecord.student_reg_no == s.register_no)).all()
        if all_recs:
            present_cnt = sum(1 for r in all_recs if r.status in {"present", "late"})
            session_pct = round((present_cnt / len(all_recs)) * 100)
            # Blend historical baseline with live session records as session count grows
            weight = min(1.0, len(all_recs) / 10.0)
            s.attendance = max(0, min(100, round((1 - weight) * s.attendance + weight * session_pct)))

    log_audit(db, current_user, "Attendance Session Completed", "Attendance", session_id)
    db.commit()
    return _serialize_session(db, sess)


@router.get("/attendance/student/{reg_no}")
def student_attendance_summary(
    reg_no: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    ensure_student_access(current_user, reg_no)
    student = db.get(Student, reg_no.upper())
    if not student:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student not found")

    rows = db.execute(
        select(AttendanceRecord, AttendanceSession)
        .join(AttendanceSession, AttendanceRecord.session_id == AttendanceSession.id)
        .where(AttendanceRecord.student_reg_no == student.register_no)
        .order_by(desc(AttendanceSession.date))
    ).all()

    by_subject: dict[str, dict] = {}
    for rec, sess in rows:
        bucket = by_subject.setdefault(sess.subject_code, {"subjectCode": sess.subject_code, "total": 0, "present": 0})
        bucket["total"] += 1
        if rec.status in {"present", "late"}:
            bucket["present"] += 1

    subject_breakdown = [
        {
            "subjectCode": code,
            "total": b["total"],
            "present": b["present"],
            "percentage": round((b["present"] / b["total"]) * 100) if b["total"] else 0,
        }
        for code, b in by_subject.items()
    ]

    return {
        "registerNo": student.register_no,
        "overallPercentage": student.attendance,
        "recordedSessions": len(rows),
        "subjects": subject_breakdown,
    }


# --- Exams & Marks Entry ---


@router.get("/exams", response_model=list[ExamScheduleOut])
def list_exams(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = db.scalars(select(ExamSchedule).order_by(ExamSchedule.exam_date)).all()
    if current_user.role == "student" and current_user.linked_student_reg_no:
        stu = db.get(Student, current_user.linked_student_reg_no)
        if stu:
            rows = [r for r in rows if r.department_code == stu.department_code]
    return [ExamScheduleOut.model_validate(r) for r in rows]


@router.post("/exams", response_model=ExamScheduleOut, status_code=status.HTTP_201_CREATED)
def create_exam(
    payload: ExamScheduleCreate,
    current_user: User = Depends(require_roles(*ACADEMIC_STAFF_ROLES)),
    db: Session = Depends(get_db),
):
    dept_code = payload.department_code.upper()
    if not db.get(Department, dept_code):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Department not found")
    ex = ExamSchedule(
        id=f"EX{uuid.uuid4().hex[:8].upper()}",
        title=payload.title.strip(),
        subject_code=payload.subject_code.strip().upper(),
        subject_name=payload.subject_name.strip(),
        department_code=dept_code,
        semester=payload.semester,
        exam_date=payload.exam_date,
        time=payload.time,
        hall=payload.hall,
        mode=payload.mode,
        max_marks=payload.max_marks,
        status="upcoming",
    )
    db.add(ex)
    log_audit(db, current_user, "Exam Scheduled", "Exams", f"{ex.subject_code} ({ex.exam_date})")
    db.commit()
    db.refresh(ex)
    return ExamScheduleOut.model_validate(ex)


def _compute_grade(total: int, passed: bool) -> str:
    if not passed:
        return "U"
    if total >= 90:
        return "O"
    if total >= 80:
        return "A+"
    if total >= 70:
        return "A"
    if total >= 60:
        return "B+"
    if total >= 50:
        return "B"
    return "U"


def _grade_points(total: int, passed: bool) -> float:
    if not passed:
        return 0.0
    if total >= 90:
        return 10.0
    if total >= 80:
        return 9.0
    if total >= 70:
        return 8.0
    if total >= 60:
        return 7.0
    if total >= 50:
        return 6.0
    return 0.0


@router.post("/results/marks", response_model=StudentOut)
def upsert_student_marks(
    payload: SubjectMarksEntry,
    current_user: User = Depends(require_roles(*ACADEMIC_STAFF_ROLES)),
    db: Session = Depends(get_db),
):
    student = db.get(Student, payload.student_reg_no.upper())
    if not student:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student not found")

    total = payload.internal + payload.external
    passed = total >= 50 and payload.external >= 25
    grade = _compute_grade(total, passed)
    result_str = "PASS" if passed else "FAIL"

    sem_results = [dict(sem, subjects=[dict(sub) for sub in sem.get("subjects", [])]) for sem in (student.semester_results or [])]
    target_sem = next((s for s in sem_results if s["semester"] == payload.semester), None)
    if target_sem is None:
        target_sem = {"semester": payload.semester, "subjects": [], "gpa": 0.0, "credits": 0, "result": "PASS"}
        sem_results.append(target_sem)

    subj_entry = {
        "code": payload.subject_code.upper(),
        "name": payload.subject_name,
        "credits": payload.credits,
        "internal": payload.internal,
        "external": payload.external,
        "total": total,
        "grade": grade,
        "result": result_str,
    }
    existing_idx = next((i for i, sub in enumerate(target_sem["subjects"]) if sub["code"] == subj_entry["code"]), None)
    if existing_idx is not None:
        target_sem["subjects"][existing_idx] = subj_entry
    else:
        target_sem["subjects"].append(subj_entry)

    total_credits = sum(sub["credits"] for sub in target_sem["subjects"])
    weighted_points = sum(sub["credits"] * _grade_points(sub["total"], sub["result"] == "PASS") for sub in target_sem["subjects"])
    target_sem["credits"] = total_credits
    target_sem["gpa"] = round(weighted_points / total_credits, 2) if total_credits else 0.0
    target_sem["result"] = "FAIL" if any(sub["result"] == "FAIL" for sub in target_sem["subjects"]) else "PASS"

    sem_results.sort(key=lambda s: s["semester"])
    student.semester_results = sem_results

    valid_sems = [s for s in sem_results if s.get("credits", 0) > 0]
    if valid_sems:
        student.cgpa = round(sum(s["gpa"] for s in valid_sems) / len(valid_sems), 2)
    student.arrear_count = sum(
        1 for sem in sem_results for sub in sem.get("subjects", []) if sub.get("result") == "FAIL"
    )

    log_audit(db, current_user, "Marks Updated", "Results", f"{student.register_no} · {subj_entry['code']}")
    db.commit()
    db.refresh(student)
    return StudentOut.model_validate(student)


# --- Assignments ---


def _assignment_view(db: Session, item: AssignmentItem, student_reg_no: str | None) -> AssignmentViewOut:
    subs = db.scalars(select(AssignmentSubmission).where(AssignmentSubmission.assignment_id == item.id)).all()
    student_sub = next((s for s in subs if student_reg_no and s.student_reg_no == student_reg_no), None)
    return AssignmentViewOut(
        id=item.id,
        title=item.title,
        subject=item.subject,
        department_code=item.department_code,
        semester=item.semester,
        section=item.section,
        due_date=item.due_date,
        faculty=item.faculty,
        max_marks=item.max_marks,
        description=item.description,
        status=student_sub.status if student_sub else ("submitted" if (not student_reg_no and len(subs) > 0) else "pending"),
        obtained_marks=student_sub.obtained_marks if student_sub else None,
        submission_count=len(subs),
    )


@router.get("/assignments", response_model=list[AssignmentViewOut])
def list_assignments(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    items = db.scalars(select(AssignmentItem).order_by(AssignmentItem.due_date)).all()
    reg_no = current_user.linked_student_reg_no if current_user.role == "student" else None
    if reg_no:
        stu = db.get(Student, reg_no)
        if stu:
            items = [
                a for a in items
                if a.department_code == stu.department_code and a.semester == stu.semester and a.section == stu.section
            ]
    return [_assignment_view(db, a, reg_no) for a in items]


@router.post("/assignments", response_model=AssignmentViewOut, status_code=status.HTTP_201_CREATED)
def create_assignment(
    payload: AssignmentCreate,
    current_user: User = Depends(require_roles(*ACADEMIC_STAFF_ROLES)),
    db: Session = Depends(get_db),
):
    item = AssignmentItem(
        id=f"ASG{uuid.uuid4().hex[:8].upper()}",
        title=payload.title.strip(),
        subject=payload.subject.strip().upper(),
        department_code=payload.department_code.upper(),
        semester=payload.semester,
        section=payload.section.upper(),
        due_date=payload.due_date,
        faculty=current_user.name,
        max_marks=payload.max_marks,
        description=payload.description,
    )
    db.add(item)
    log_audit(db, current_user, "Assignment Created", "Assignments", item.title)
    create_notification(
        db,
        title=f"New Assignment — {item.subject}",
        message=f"{item.title} (Max {item.max_marks} marks) posted for {item.department_code} Sem {item.semester} Sec {item.section}. Due {item.due_date}.",
        notif_type="assignment",
        target_role="student",
        department_code=item.department_code,
        created_by=current_user.username,
    )
    db.commit()
    db.refresh(item)
    return _assignment_view(db, item, None)


@router.post("/assignments/{assignment_id}/submit", response_model=AssignmentViewOut)
def submit_assignment(
    assignment_id: str,
    current_user: User = Depends(require_roles("student")),
    db: Session = Depends(get_db),
):
    item = db.get(AssignmentItem, assignment_id)
    if not item or not current_user.linked_student_reg_no:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assignment or student not found")

    existing = db.scalar(
        select(AssignmentSubmission).where(
            AssignmentSubmission.assignment_id == assignment_id,
            AssignmentSubmission.student_reg_no == current_user.linked_student_reg_no,
        )
    )
    if existing:
        return _assignment_view(db, item, current_user.linked_student_reg_no)

    db.add(AssignmentSubmission(
        assignment_id=assignment_id,
        student_reg_no=current_user.linked_student_reg_no,
        status="submitted",
        submitted_at=datetime.now(timezone.utc).isoformat(),
    ))
    db.commit()
    return _assignment_view(db, item, current_user.linked_student_reg_no)


@router.post("/assignments/{assignment_id}/grade", response_model=AssignmentViewOut)
def grade_assignment(
    assignment_id: str,
    payload: AssignmentGradeRequest,
    current_user: User = Depends(require_roles(*ACADEMIC_STAFF_ROLES)),
    db: Session = Depends(get_db),
):
    item = db.get(AssignmentItem, assignment_id)
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assignment not found")
    reg_no = payload.student_reg_no.upper()
    sub = db.scalar(
        select(AssignmentSubmission).where(
            AssignmentSubmission.assignment_id == assignment_id,
            AssignmentSubmission.student_reg_no == reg_no,
        )
    )
    if not sub:
        sub = AssignmentSubmission(
            assignment_id=assignment_id,
            student_reg_no=reg_no,
            status="graded",
            obtained_marks=payload.obtained_marks,
            submitted_at=datetime.now(timezone.utc).isoformat(),
            remarks=payload.remarks,
        )
        db.add(sub)
    else:
        sub.status = "graded"
        sub.obtained_marks = payload.obtained_marks
        sub.remarks = payload.remarks

    log_audit(db, current_user, "Assignment Graded", "Assignments", f"{assignment_id} → {reg_no}")
    create_notification(
        db,
        title=f"Assignment Graded — {item.subject}",
        message=f"You scored {payload.obtained_marks}/{item.max_marks} in {item.title}.",
        notif_type="assignment",
        target_reg_no=reg_no,
        created_by=current_user.username,
    )
    db.commit()
    return _assignment_view(db, item, reg_no)
