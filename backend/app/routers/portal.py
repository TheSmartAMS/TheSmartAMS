"""Core institutional data & workflow endpoints (bootstrap, drives, library, certificates, notifications, audit)."""

from datetime import date, datetime, timedelta, timezone
import uuid
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.core.deps import (
    ACADEMIC_STAFF_ROLES,
    EXEC_ROLES,
    FEE_STAFF_ROLES,
    LIBRARY_STAFF_ROLES,
    PLACEMENT_STAFF_ROLES,
    get_current_user,
    log_audit,
    require_roles,
)
from app.db.seed import compute_drive_eligibility
from app.db.session import get_db
from app.models.entities import (
    AdmissionApplication,
    AssignmentItem,
    AuditLog,
    Book,
    BookIssue,
    BusRoute,
    CampusEvent,
    Certificate,
    ClubMembership,
    Department,
    EventRegistration,
    ExamSchedule,
    Faculty,
    FeeAccount,
    FeePayment,
    HostelBlock,
    InstitutionSetting,
    InventoryItem,
    LeaveRequest,
    LibraryVisit,
    MaintenanceRequest,
    Notification,
    PlacementDrive,
    ResearchRecord,
    ScanDevice,
    ScanEvent,
    Student,
    StudentClub,
    Subject,
    TimetableSlot,
    User,
)
from app.services.notifications import (
    create_notification,
    list_notifications_for_user,
    mark_all_notifications_read as svc_mark_all_read,
    mark_notification_read as svc_mark_read,
)
from app.routers.academics import _assignment_view, _serialize_session
from app.routers.students import STUDENT_DIRECTORY_ROLES
from app.schemas.schemas import (
    AdmissionOut,
    AuditLogOut,
    BookIssueCreate,
    BookIssueOut,
    BookOut,
    BusRouteOut,
    CertificateCreate,
    CertificateOut,
    CertificateStatusUpdate,
    ClubCreate,
    DepartmentOut,
    EventCreate,
    ExamScheduleOut,
    FacultyOut,
    FeeAccountOut,
    FeePaymentOut,
    HostelBlockOut,
    InstitutionSettingOut,
    InstitutionSettingUpdate,
    InventoryOut,
    LeaveRequestOut,
    MaintenanceOut,
    NotificationCreate,
    NotificationOut,
    PlacementDriveCreate,
    PlacementDriveOut,
    ResearchCreate,
    ResearchOut,
    ScanEventOut,
    StudentOut,
    SubjectOut,
    TimetableSlotDetailOut,
)

router = APIRouter(prefix="/api/v1", tags=["Portal & Operations"])


class AuditLogCreate(BaseModel):
    action: str
    module: str
    target: str | None = None


@router.get("/bootstrap")
def bootstrap_portal(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return role-scoped initial portal state."""
    is_restricted = current_user.role in {"student", "parent"}
    linked_reg = current_user.linked_student_reg_no

    if is_restricted:
        student = db.get(Student, linked_reg) if linked_reg else None
        students_out = [StudentOut.model_validate(student).model_dump(by_alias=True)] if student else []
        book_issues = db.scalars(select(BookIssue).where(BookIssue.student_reg_no == linked_reg)).all() if linked_reg else []
        scan_events = db.scalars(select(ScanEvent).where(ScanEvent.student_reg_no == linked_reg).order_by(desc(ScanEvent.timestamp))).all() if linked_reg else []
        certificates = db.scalars(select(Certificate).where(Certificate.student_reg_no == linked_reg)).all() if linked_reg else []
        leave_requests = db.scalars(select(LeaveRequest).where(LeaveRequest.requester_reg_no == linked_reg)).all() if linked_reg else []
        library_visits = db.scalars(select(LibraryVisit).where(LibraryVisit.student_reg_no == linked_reg)).all() if linked_reg else []
        audit_logs = []
    else:
        students_raw = db.scalars(select(Student).order_by(Student.id)).all() if current_user.role in STUDENT_DIRECTORY_ROLES else []
        students_out = [StudentOut.model_validate(s).model_dump(by_alias=True) for s in students_raw]
        book_issues = db.scalars(select(BookIssue)).all()
        scan_events = db.scalars(select(ScanEvent).order_by(desc(ScanEvent.timestamp))).all()
        certificates = db.scalars(select(Certificate)).all()
        leave_requests = db.scalars(select(LeaveRequest)).all()
        library_visits = db.scalars(select(LibraryVisit)).all()
        audit_logs = db.scalars(select(AuditLog).order_by(desc(AuditLog.timestamp))).all() if current_user.role in (EXEC_ROLES | {"hod"}) else []

    departments = db.scalars(select(Department)).all()
    faculty = db.scalars(select(Faculty)).all()
    subjects = db.scalars(select(Subject)).all()
    books = db.scalars(select(Book)).all()
    drives = db.scalars(select(PlacementDrive)).all()
    timetable = db.scalars(select(TimetableSlot).order_by(TimetableSlot.id)).all()
    notifications = db.scalars(select(Notification)).all()
    scan_devices = db.scalars(select(ScanDevice)).all()
    hostels = db.scalars(select(HostelBlock).order_by(HostelBlock.block)).all()
    buses = db.scalars(select(BusRoute).order_by(BusRoute.bus_no)).all()

    exams_raw = db.scalars(select(ExamSchedule).order_by(ExamSchedule.exam_date)).all()
    if current_user.role == "student" and linked_reg:
        stu = db.get(Student, linked_reg)
        if stu:
            exams_raw = [e for e in exams_raw if e.department_code == stu.department_code]

    assign_raw = db.scalars(select(AssignmentItem).order_by(AssignmentItem.due_date)).all()
    if current_user.role == "student" and linked_reg:
        stu = db.get(Student, linked_reg)
        if stu:
            assign_raw = [a for a in assign_raw if a.department_code == stu.department_code and a.semester == stu.semester and a.section == stu.section]
    assignments_out = [_assignment_view(db, a, linked_reg if current_user.role == "student" else None).model_dump(by_alias=True) for a in assign_raw]

    if is_restricted and linked_reg:
        acct = db.get(FeeAccount, linked_reg)
        fee_accounts = [FeeAccountOut.model_validate(acct).model_dump(by_alias=True)] if acct else []
        fee_payments = [FeePaymentOut.model_validate(p).model_dump(by_alias=True) for p in db.scalars(select(FeePayment).where(FeePayment.student_reg_no == linked_reg)).all()]
    elif current_user.role in FEE_STAFF_ROLES:
        fee_accounts = [FeeAccountOut.model_validate(a).model_dump(by_alias=True) for a in db.scalars(select(FeeAccount)).all()]
        fee_payments = [FeePaymentOut.model_validate(p).model_dump(by_alias=True) for p in db.scalars(select(FeePayment).order_by(desc(FeePayment.paid_at))).all()]
    else:
        fee_accounts = []
        fee_payments = []

    admissions_out = [AdmissionOut.model_validate(a).model_dump(by_alias=True) for a in db.scalars(select(AdmissionApplication)).all()] if current_user.role in EXEC_ROLES else []
    inventory_out = [InventoryOut.model_validate(i).model_dump(by_alias=True) for i in db.scalars(select(InventoryItem)).all()] if current_user.role in EXEC_ROLES else []
    maintenance_out = [MaintenanceOut.model_validate(m).model_dump(by_alias=True) for m in db.scalars(select(MaintenanceRequest)).all()] if current_user.role in EXEC_ROLES else []

    from app.models.entities import AttendanceSession
    att_sessions = [_serialize_session(db, s).model_dump(by_alias=True) for s in db.scalars(select(AttendanceSession).order_by(desc(AttendanceSession.created_at))).all()] if current_user.role in ACADEMIC_STAFF_ROLES else []

    reg_for_student = linked_reg if current_user.role == "student" else None
    events_out = _list_events_payload(db, reg_for_student)
    clubs_out = _list_clubs_payload(db, reg_for_student)
    research_out = [ResearchOut.model_validate(r).model_dump(by_alias=True) for r in db.scalars(select(ResearchRecord).order_by(desc(ResearchRecord.year))).all()]
    settings_row = _get_or_init_settings(db)

    return {
        "students": students_out,
        "departments": [DepartmentOut.model_validate(d).model_dump(by_alias=True) for d in departments],
        "faculty": [FacultyOut.model_validate(f).model_dump(by_alias=True) for f in faculty],
        "subjects": [SubjectOut.model_validate(s).model_dump(by_alias=True) for s in subjects],
        "books": [BookOut.model_validate(b).model_dump(by_alias=True) for b in books],
        "bookIssues": [BookIssueOut.model_validate(i).model_dump(by_alias=True) for i in book_issues],
        "libraryVisits": [{"id": v.id, "studentRegNo": v.student_reg_no, "studentName": v.student_name, "entryTime": v.entry_time, "exitTime": v.exit_time, "duration": v.duration} for v in library_visits],
        "drives": [PlacementDriveOut.model_validate(d).model_dump(by_alias=True) for d in drives],
        "timetable": [TimetableSlotDetailOut.model_validate(t).model_dump(by_alias=True) for t in timetable],
        "scanEvents": [ScanEventOut.model_validate(e).model_dump(by_alias=True) for e in scan_events],
        "scanDevices": [{"id": d.id, "name": d.name, "module": d.module, "location": d.location, "status": d.status, "lastOnline": d.last_online, "operator": d.operator} for d in scan_devices],
        "notifications": list_notifications_for_user(db, current_user),
        "auditLogs": [AuditLogOut.model_validate(a).model_dump(by_alias=True) for a in audit_logs],
        "certificates": [CertificateOut.model_validate(c).model_dump(by_alias=True) for c in certificates],
        "leaveRequests": [LeaveRequestOut.model_validate(l).model_dump(by_alias=True) for l in leave_requests],
        "hostels": [HostelBlockOut.model_validate(h).model_dump(by_alias=True) for h in hostels],
        "buses": [BusRouteOut.model_validate(b).model_dump(by_alias=True) for b in buses],
        "exams": [ExamScheduleOut.model_validate(e).model_dump(by_alias=True) for e in exams_raw],
        "assignments": assignments_out,
        "feeAccounts": fee_accounts,
        "feePayments": fee_payments,
        "admissions": admissions_out,
        "inventory": inventory_out,
        "maintenance": maintenance_out,
        "attendanceSessions": att_sessions,
        "research": research_out,
        "events": events_out,
        "clubs": clubs_out,
        "institutionSettings": InstitutionSettingOut.model_validate(settings_row).model_dump(by_alias=True),
    }


def _get_or_init_settings(db: Session) -> InstitutionSetting:
    row = db.get(InstitutionSetting, "default")
    if row:
        return row
    row = InstitutionSetting(
        id="default",
        institution_name="THE SMART AMS",
        academic_year="2026-2027",
        current_semester_mode="odd",
        attendance_threshold_pct=75.0,
        updated_at=datetime.now(timezone.utc).isoformat(),
        updated_by="system",
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


def _list_events_payload(db: Session, student_reg_no: str | None) -> list[dict]:
    events = db.scalars(select(CampusEvent).order_by(CampusEvent.date)).all()
    regs = db.scalars(select(EventRegistration)).all()
    counts: dict[str, int] = {}
    joined_ids: set[str] = set()
    for r in regs:
        counts[r.event_id] = counts.get(r.event_id, 0) + 1
        if student_reg_no and r.student_reg_no == student_reg_no.upper():
            joined_ids.add(r.event_id)
    return [
        {
            "id": e.id,
            "title": e.title,
            "type": e.type,
            "date": e.date,
            "venue": e.venue,
            "description": e.description,
            "organizer": e.organizer,
            "status": e.status,
            "registrationCount": counts.get(e.id, 0),
            "registered": e.id in joined_ids,
        }
        for e in events
    ]


def _list_clubs_payload(db: Session, student_reg_no: str | None) -> list[dict]:
    clubs = db.scalars(select(StudentClub).order_by(StudentClub.id)).all()
    mems = db.scalars(select(ClubMembership)).all()
    extra_counts: dict[str, int] = {}
    joined_ids: set[str] = set()
    for m in mems:
        extra_counts[m.club_id] = extra_counts.get(m.club_id, 0) + 1
        if student_reg_no and m.student_reg_no == student_reg_no.upper():
            joined_ids.add(m.club_id)
    return [
        {
            "id": c.id,
            "name": c.name,
            "category": c.category,
            "coordinator": c.coordinator,
            "members": c.members_count + extra_counts.get(c.id, 0),
            "description": c.description,
            "joined": c.id in joined_ids,
        }
        for c in clubs
    ]


@router.post("/drives", response_model=PlacementDriveOut, status_code=status.HTTP_201_CREATED)
def create_drive(
    payload: PlacementDriveCreate,
    current_user: User = Depends(require_roles(*PLACEMENT_STAFF_ROLES)),
    db: Session = Depends(get_db),
):
    now = datetime.now(timezone.utc)
    drive = PlacementDrive(
        id=f"PD{int(now.timestamp() * 1000)}",
        company=payload.company,
        logo_color=payload.logo_color,
        job_role=payload.job_role,
        description=payload.description,
        location=payload.location,
        package=payload.package,
        stipend=payload.stipend,
        min_cgpa=payload.min_cgpa,
        max_arrears=payload.max_arrears,
        min_tenth=payload.min_tenth,
        min_twelfth=payload.min_twelfth,
        eligible_depts=payload.eligible_depts,
        batch=payload.batch,
        skills=payload.skills,
        deadline=payload.deadline,
        drive_date=payload.drive_date,
        time=payload.time,
        venue=payload.venue,
        vacancies=payload.vacancies,
        process=payload.process,
        hr_contact=payload.hr_contact,
        status=payload.status,
    )
    students = list(db.scalars(select(Student)).all())
    compute_drive_eligibility(drive, students)
    db.add(drive)
    db.add(AuditLog(
        id=f"A{int(now.timestamp() * 1000)}",
        user=current_user.username,
        role=current_user.role,
        action=f"Placement Drive {'Published' if payload.status == 'published' else 'Saved as Draft'}",
        module="Placement",
        target=drive.company,
        timestamp=now.isoformat(),
    ))
    db.commit()
    db.refresh(drive)
    return PlacementDriveOut.model_validate(drive)


@router.post("/library/issues", response_model=BookIssueOut, status_code=status.HTTP_201_CREATED)
def issue_book(
    payload: BookIssueCreate,
    current_user: User = Depends(require_roles(*LIBRARY_STAFF_ROLES)),
    db: Session = Depends(get_db),
):
    book = db.get(Book, payload.book_id)
    student = db.get(Student, payload.student_reg_no.upper())
    if not book or not student:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Book or student not found")
    if book.available <= 0:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No copies available")

    now = datetime.now(timezone.utc)
    today = now.date()
    due = today + timedelta(days=15)
    issue = BookIssue(
        id=f"BI{int(now.timestamp() * 1000)}",
        book_id=book.id,
        book_title=book.title,
        student_reg_no=student.register_no,
        student_name=student.name,
        issue_date=today.isoformat(),
        due_date=due.isoformat(),
        fine=0,
        status="issued",
    )
    book.available -= 1
    db.add(issue)
    db.add(AuditLog(
        id=f"A{int(now.timestamp() * 1000)}",
        user=current_user.username,
        role=current_user.role,
        action="Book Issued",
        module="Library",
        target=f"{book.id} → {student.register_no}",
        timestamp=now.isoformat(),
    ))
    create_notification(
        db,
        title=f"Book Issued — {book.title}",
        message=f'"{book.title}" has been issued to your account. Due date: {due.isoformat()}.',
        notif_type="library",
        target_reg_no=student.register_no,
        created_by=current_user.username,
    )
    db.commit()
    db.refresh(issue)
    return BookIssueOut.model_validate(issue)


@router.post("/library/issues/{issue_id}/return", response_model=BookIssueOut)
def return_book(
    issue_id: str,
    current_user: User = Depends(require_roles(*LIBRARY_STAFF_ROLES)),
    db: Session = Depends(get_db),
):
    issue = db.get(BookIssue, issue_id)
    if not issue:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Book issue record not found")
    if issue.status == "returned":
        return BookIssueOut.model_validate(issue)

    today = datetime.now(timezone.utc).date()
    due_dt = date.fromisoformat(issue.due_date)
    overdue_days = max(0, (today - due_dt).days)
    issue.return_date = today.isoformat()
    issue.fine = overdue_days * 5
    issue.status = "returned"

    book = db.get(Book, issue.book_id)
    if book and book.available < book.copies:
        book.available += 1

    db.add(AuditLog(
        id=f"A{int(datetime.now(timezone.utc).timestamp() * 1000)}",
        user=current_user.username,
        role=current_user.role,
        action="Book Returned",
        module="Library",
        target=f"{issue.book_id} ← {issue.student_reg_no}",
        timestamp=datetime.now(timezone.utc).isoformat(),
    ))
    if issue.fine > 0:
        create_notification(
            db,
            title=f"Overdue Library Fine — {issue.book_title}",
            message=f'Returned "{issue.book_title}" with overdue fine ₹{issue.fine}. Please clear dues at the library counter.',
            notif_type="library",
            target_reg_no=issue.student_reg_no,
            priority="high",
            created_by=current_user.username,
        )
    db.commit()
    db.refresh(issue)
    return BookIssueOut.model_validate(issue)


@router.post("/certificates", response_model=CertificateOut, status_code=status.HTTP_201_CREATED)
def apply_certificate(
    payload: CertificateCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.role != "student" or not current_user.linked_student_reg_no:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only students can request certificates")

    now = datetime.now(timezone.utc)
    cert = Certificate(
        id=f"C{int(now.timestamp() * 1000)}",
        student_reg_no=current_user.linked_student_reg_no,
        type=payload.type.strip(),
        status="submitted",
        applied_date=now.date().isoformat(),
    )
    db.add(cert)
    db.commit()
    db.refresh(cert)
    return CertificateOut.model_validate(cert)


@router.patch("/certificates/{cert_id}", response_model=CertificateOut)
def update_certificate_status(
    cert_id: str,
    payload: CertificateStatusUpdate,
    current_user: User = Depends(require_roles(*EXEC_ROLES)),
    db: Session = Depends(get_db),
):
    cert = db.get(Certificate, cert_id)
    if not cert:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Certificate not found")
    cert.status = payload.status
    db.add(AuditLog(
        id=f"A{int(datetime.now(timezone.utc).timestamp() * 1000)}",
        user=current_user.username,
        role=current_user.role,
        action=f"Certificate Status → {payload.status}",
        module="Certificates",
        target=cert.id,
        timestamp=datetime.now(timezone.utc).isoformat(),
    ))
    create_notification(
        db,
        title=f"Certificate Update — {cert.type}",
        message=f"Your request for {cert.type} is now marked '{payload.status}'.",
        notif_type="general",
        target_reg_no=cert.student_reg_no,
        priority="high" if payload.status == "ready" else "normal",
        created_by=current_user.username,
    )
    db.commit()
    db.refresh(cert)
    return CertificateOut.model_validate(cert)


# --- Targeted Notifications ---


@router.get("/notifications", response_model=list[NotificationOut])
def list_notifications(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return [NotificationOut.model_validate(n) for n in list_notifications_for_user(db, current_user)]


@router.post("/notifications", response_model=NotificationOut, status_code=status.HTTP_201_CREATED)
def publish_notification(
    payload: NotificationCreate,
    current_user: User = Depends(require_roles(*(ACADEMIC_STAFF_ROLES | {"hr_placement", "librarian", "hostel_warden", "transport_manager"}))),
    db: Session = Depends(get_db),
):
    # Global broadcasts require executive or HOD authority
    is_global_broadcast = not (payload.target_role or payload.target_reg_no or payload.department_code)
    if is_global_broadcast and current_user.role not in (EXEC_ROLES | {"hod"}):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only executive administration or HODs may send institutional-wide broadcasts",
        )
    notif = create_notification(
        db,
        title=payload.title,
        message=payload.message,
        notif_type=payload.type,
        target_role=payload.target_role,
        target_reg_no=payload.target_reg_no,
        department_code=payload.department_code,
        priority=payload.priority,
        created_by=current_user.username,
    )
    log_audit(db, current_user, "Notification Published", "Notifications", notif.title)
    db.commit()
    db.refresh(notif)
    return NotificationOut.model_validate({
        "id": notif.id,
        "title": notif.title,
        "message": notif.message,
        "type": notif.type,
        "date": notif.date,
        "read": False,
        "target_role": notif.target_role,
        "target_reg_no": notif.target_reg_no,
        "department_code": notif.department_code,
        "priority": notif.priority or "normal",
        "created_by": notif.created_by,
    })


@router.patch("/notifications/{notif_id}/read", response_model=NotificationOut)
def mark_single_notification_read(
    notif_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    updated = svc_mark_read(db, current_user, notif_id)
    if not updated:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Notification not found")
    return NotificationOut.model_validate(updated)


@router.post("/notifications/read-all", status_code=status.HTTP_204_NO_CONTENT)
def mark_all_notifications_read(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    svc_mark_all_read(db, current_user)
    return None


# --- Research, Campus Events, Clubs & Institution Settings ---


@router.get("/research", response_model=list[ResearchOut])
def list_research(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = db.scalars(select(ResearchRecord).order_by(desc(ResearchRecord.year))).all()
    return [ResearchOut.model_validate(r) for r in rows]


@router.post("/research", response_model=ResearchOut, status_code=status.HTTP_201_CREATED)
def create_research(
    payload: ResearchCreate,
    current_user: User = Depends(require_roles(*ACADEMIC_STAFF_ROLES)),
    db: Session = Depends(get_db),
):
    dept = payload.department_code.strip().upper()
    if not db.get(Department, dept):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Department not found")
    row = ResearchRecord(
        id=f"RES{uuid.uuid4().hex[:8].upper()}",
        title=payload.title.strip(),
        type=payload.type,
        author=payload.author.strip(),
        department_code=dept,
        year=payload.year,
        created_at=datetime.now(timezone.utc).isoformat(),
    )
    db.add(row)
    log_audit(db, current_user, "Research Entry Added", "Research", row.title)
    db.commit()
    db.refresh(row)
    return ResearchOut.model_validate(row)


@router.get("/events")
def list_events(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    reg_no = current_user.linked_student_reg_no if current_user.role == "student" else None
    return _list_events_payload(db, reg_no)


@router.post("/events", status_code=status.HTTP_201_CREATED)
def create_event(
    payload: EventCreate,
    current_user: User = Depends(require_roles(*(EXEC_ROLES | {"hod"}))),
    db: Session = Depends(get_db),
):
    ev = CampusEvent(
        id=f"E{uuid.uuid4().hex[:8].upper()}",
        title=payload.title.strip(),
        type=payload.type.strip(),
        date=payload.date.strip(),
        venue=payload.venue.strip(),
        description=payload.description.strip(),
        organizer=payload.organizer.strip(),
        status=payload.status,
    )
    db.add(ev)
    log_audit(db, current_user, "Campus Event Created", "Events", ev.title)
    create_notification(
        db,
        title=f"Upcoming Event — {ev.title}",
        message=f"{ev.title} scheduled on {ev.date} at {ev.venue} (Organized by {ev.organizer}).",
        notif_type="general",
        target_role="student",
        created_by=current_user.username,
    )
    db.commit()
    return {
        "id": ev.id, "title": ev.title, "type": ev.type, "date": ev.date,
        "venue": ev.venue, "description": ev.description, "organizer": ev.organizer,
        "status": ev.status, "registrationCount": 0, "registered": False,
    }


@router.post("/events/{event_id}/register")
def register_for_event(
    event_id: str,
    current_user: User = Depends(require_roles("student")),
    db: Session = Depends(get_db),
):
    ev = db.get(CampusEvent, event_id)
    if not ev or not current_user.linked_student_reg_no:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Event or student profile not found")
    reg_no = current_user.linked_student_reg_no.upper()
    existing = db.scalar(
        select(EventRegistration).where(
            EventRegistration.event_id == event_id,
            EventRegistration.student_reg_no == reg_no,
        )
    )
    if not existing:
        db.add(EventRegistration(
            event_id=event_id,
            student_reg_no=reg_no,
            registered_at=datetime.now(timezone.utc).isoformat(),
        ))
        db.commit()
    return next(e for e in _list_events_payload(db, reg_no) if e["id"] == event_id)


@router.delete("/events/{event_id}/register")
def unregister_from_event(
    event_id: str,
    current_user: User = Depends(require_roles("student")),
    db: Session = Depends(get_db),
):
    ev = db.get(CampusEvent, event_id)
    if not ev or not current_user.linked_student_reg_no:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Event or student profile not found")
    reg_no = current_user.linked_student_reg_no.upper()
    existing = db.scalar(
        select(EventRegistration).where(
            EventRegistration.event_id == event_id,
            EventRegistration.student_reg_no == reg_no,
        )
    )
    if existing:
        db.delete(existing)
        db.commit()
    return next(e for e in _list_events_payload(db, reg_no) if e["id"] == event_id)


@router.get("/clubs")
def list_clubs(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    reg_no = current_user.linked_student_reg_no if current_user.role == "student" else None
    return _list_clubs_payload(db, reg_no)


@router.post("/clubs", status_code=status.HTTP_201_CREATED)
def create_club(
    payload: ClubCreate,
    current_user: User = Depends(require_roles(*(EXEC_ROLES | {"hod"}))),
    db: Session = Depends(get_db),
):
    club = StudentClub(
        id=f"CL{uuid.uuid4().hex[:8].upper()}",
        name=payload.name.strip(),
        category=payload.category.strip(),
        coordinator=payload.coordinator.strip(),
        members_count=0,
        description=payload.description.strip(),
    )
    db.add(club)
    log_audit(db, current_user, "Student Club Created", "Clubs", club.name)
    db.commit()
    return {
        "id": club.id, "name": club.name, "category": club.category,
        "coordinator": club.coordinator, "members": 0, "description": club.description, "joined": False,
    }


@router.post("/clubs/{club_id}/join")
def join_club(
    club_id: str,
    current_user: User = Depends(require_roles("student")),
    db: Session = Depends(get_db),
):
    club = db.get(StudentClub, club_id)
    if not club or not current_user.linked_student_reg_no:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Club or student profile not found")
    reg_no = current_user.linked_student_reg_no.upper()
    existing = db.scalar(
        select(ClubMembership).where(
            ClubMembership.club_id == club_id,
            ClubMembership.student_reg_no == reg_no,
        )
    )
    if not existing:
        db.add(ClubMembership(
            club_id=club_id,
            student_reg_no=reg_no,
            joined_at=datetime.now(timezone.utc).isoformat(),
        ))
        db.commit()
    return next(c for c in _list_clubs_payload(db, reg_no) if c["id"] == club_id)


@router.delete("/clubs/{club_id}/join")
def leave_club(
    club_id: str,
    current_user: User = Depends(require_roles("student")),
    db: Session = Depends(get_db),
):
    club = db.get(StudentClub, club_id)
    if not club or not current_user.linked_student_reg_no:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Club or student profile not found")
    reg_no = current_user.linked_student_reg_no.upper()
    existing = db.scalar(
        select(ClubMembership).where(
            ClubMembership.club_id == club_id,
            ClubMembership.student_reg_no == reg_no,
        )
    )
    if existing:
        db.delete(existing)
        db.commit()
    return next(c for c in _list_clubs_payload(db, reg_no) if c["id"] == club_id)


@router.get("/settings/institution", response_model=InstitutionSettingOut)
def get_institution_settings(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return InstitutionSettingOut.model_validate(_get_or_init_settings(db))


@router.put("/settings/institution", response_model=InstitutionSettingOut)
def update_institution_settings(
    payload: InstitutionSettingUpdate,
    current_user: User = Depends(require_roles(*EXEC_ROLES)),
    db: Session = Depends(get_db),
):
    row = _get_or_init_settings(db)
    row.institution_name = payload.institution_name.strip()
    row.academic_year = payload.academic_year.strip()
    row.current_semester_mode = payload.current_semester_mode
    row.attendance_threshold_pct = payload.attendance_threshold_pct
    row.updated_at = datetime.now(timezone.utc).isoformat()
    row.updated_by = current_user.username
    log_audit(db, current_user, "Institution Settings Updated", "Settings", f"{row.institution_name} ({row.academic_year})")
    db.commit()
    db.refresh(row)
    return InstitutionSettingOut.model_validate(row)


@router.post("/audit-logs", response_model=AuditLogOut, status_code=status.HTTP_201_CREATED)
def create_audit_log(
    payload: AuditLogCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    now = datetime.now(timezone.utc)
    entry = AuditLog(
        id=f"A{int(now.timestamp() * 1000)}",
        user=current_user.username,
        role=current_user.role,
        action=payload.action,
        module=payload.module,
        target=payload.target,
        timestamp=now.isoformat(),
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return AuditLogOut.model_validate(entry)
