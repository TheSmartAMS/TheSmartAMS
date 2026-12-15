"""Core relational database models for THE SMART AMS (Phase 1)."""

from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    JSON,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column
from app.db.base import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    username: Mapped[str] = mapped_column(String(64), unique=True, index=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(String(32), index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    email: Mapped[str] = mapped_column(String(160), unique=True, index=True, nullable=False)
    phone: Mapped[str | None] = mapped_column(String(32), nullable=True)
    avatar_color: Mapped[str | None] = mapped_column(String(16), nullable=True)
    linked_student_reg_no: Mapped[str | None] = mapped_column(String(32), index=True, nullable=True)
    department_code: Mapped[str | None] = mapped_column(String(16), index=True, nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


class RefreshToken(Base):
    __tablename__ = "refresh_tokens"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    jti: Mapped[str] = mapped_column(String(64), unique=True, index=True, nullable=False)
    user_id: Mapped[str] = mapped_column(String(32), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    revoked: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


class Department(Base):
    __tablename__ = "departments"

    code: Mapped[str] = mapped_column(String(16), primary_key=True)
    name: Mapped[str] = mapped_column(String(32), nullable=False)
    full_name: Mapped[str] = mapped_column(String(128), nullable=False)
    hod: Mapped[str] = mapped_column(String(120), nullable=False)
    hod_id: Mapped[str | None] = mapped_column(String(32), nullable=True)
    faculty_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    student_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    programs: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    description: Mapped[str] = mapped_column(Text, default="", nullable=False)
    established: Mapped[int] = mapped_column(Integer, nullable=False)
    vision: Mapped[str] = mapped_column(Text, default="", nullable=False)
    mission: Mapped[str] = mapped_column(Text, default="", nullable=False)


class Faculty(Base):
    __tablename__ = "faculty"

    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    department_code: Mapped[str] = mapped_column(String(16), ForeignKey("departments.code"), index=True, nullable=False)
    designation: Mapped[str] = mapped_column(String(64), nullable=False)
    email: Mapped[str] = mapped_column(String(160), unique=True, nullable=False)
    phone: Mapped[str] = mapped_column(String(32), nullable=False)
    experience: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    qualification: Mapped[str] = mapped_column(String(64), nullable=False)
    specialization: Mapped[str] = mapped_column(String(120), nullable=False)
    subjects: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    join_date: Mapped[str] = mapped_column(String(32), nullable=False)


class Subject(Base):
    __tablename__ = "subjects"

    code: Mapped[str] = mapped_column(String(24), primary_key=True)
    name: Mapped[str] = mapped_column(String(128), nullable=False)
    department_code: Mapped[str] = mapped_column(String(16), ForeignKey("departments.code"), index=True, nullable=False)
    semester: Mapped[int] = mapped_column(Integer, nullable=False)
    credits: Mapped[int] = mapped_column(Integer, nullable=False)
    faculty_id: Mapped[str | None] = mapped_column(String(32), ForeignKey("faculty.id"), nullable=True)


class Student(Base):
    __tablename__ = "students"
    __table_args__ = (
        Index("ix_students_dept_sem_sec", "department_code", "semester", "section"),
    )

    register_no: Mapped[str] = mapped_column(String(32), primary_key=True)
    id: Mapped[str] = mapped_column(String(32), unique=True, index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(120), index=True, nullable=False)
    department_code: Mapped[str] = mapped_column(String(16), ForeignKey("departments.code"), index=True, nullable=False)
    department_name: Mapped[str] = mapped_column(String(128), nullable=False)
    batch: Mapped[str] = mapped_column(String(16), index=True, nullable=False)
    admission_year: Mapped[int] = mapped_column(Integer, nullable=False)
    year: Mapped[int] = mapped_column(Integer, nullable=False)
    semester: Mapped[int] = mapped_column(Integer, nullable=False)
    section: Mapped[str] = mapped_column(String(8), nullable=False)
    cgpa: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    attendance: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    arrear_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    status: Mapped[str] = mapped_column(String(16), default="active", nullable=False)
    email: Mapped[str] = mapped_column(String(160), unique=True, nullable=False)
    phone: Mapped[str] = mapped_column(String(32), nullable=False)
    blood_group: Mapped[str] = mapped_column(String(8), nullable=False)
    gender: Mapped[str] = mapped_column(String(16), nullable=False)
    dob: Mapped[str] = mapped_column(String(32), nullable=False)
    address: Mapped[str] = mapped_column(Text, nullable=False)
    parent_name: Mapped[str] = mapped_column(String(120), nullable=False)
    parent_phone: Mapped[str] = mapped_column(String(32), nullable=False)
    guardian_relation: Mapped[str] = mapped_column(String(32), nullable=False)
    photo_color: Mapped[str] = mapped_column(String(16), default="#3366ff", nullable=False)
    placement_status: Mapped[str] = mapped_column(String(24), default="not_placed", nullable=False)
    placement_company: Mapped[str | None] = mapped_column(String(120), nullable=True)
    placement_package: Mapped[str | None] = mapped_column(String(32), nullable=True)
    tenth_marks: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    twelfth_marks: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    diploma_marks: Mapped[float | None] = mapped_column(Float, nullable=True)
    skills: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    certifications: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    projects: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    internships: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    achievements: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    semester_results: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    hostel_block: Mapped[str | None] = mapped_column(String(32), nullable=True)
    hostel_room: Mapped[str | None] = mapped_column(String(16), nullable=True)
    bus_no: Mapped[str | None] = mapped_column(String(16), nullable=True)
    bus_route: Mapped[str | None] = mapped_column(String(120), nullable=True)
    bus_stop: Mapped[str | None] = mapped_column(String(120), nullable=True)
    card_token: Mapped[str] = mapped_column(String(128), unique=True, index=True, nullable=False)
    card_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    readiness_score: Mapped[dict | None] = mapped_column(JSON, nullable=True)


class Book(Base):
    __tablename__ = "books"

    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    author: Mapped[str] = mapped_column(String(160), nullable=False)
    isbn: Mapped[str] = mapped_column(String(32), nullable=False)
    category: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    copies: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    available: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    shelf: Mapped[str] = mapped_column(String(16), nullable=False)
    tags: Mapped[list | None] = mapped_column(JSON, nullable=True)


class BookIssue(Base):
    __tablename__ = "book_issues"
    __table_args__ = (
        Index("ix_book_issues_reg_status", "student_reg_no", "status"),
    )

    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    book_id: Mapped[str] = mapped_column(String(32), ForeignKey("books.id"), index=True, nullable=False)
    book_title: Mapped[str] = mapped_column(String(200), nullable=False)
    student_reg_no: Mapped[str] = mapped_column(String(32), ForeignKey("students.register_no"), index=True, nullable=False)
    student_name: Mapped[str] = mapped_column(String(120), nullable=False)
    issue_date: Mapped[str] = mapped_column(String(32), nullable=False)
    due_date: Mapped[str] = mapped_column(String(32), nullable=False)
    return_date: Mapped[str | None] = mapped_column(String(32), nullable=True)
    fine: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    status: Mapped[str] = mapped_column(String(16), default="issued", nullable=False)


class LibraryVisit(Base):
    __tablename__ = "library_visits"

    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    student_reg_no: Mapped[str] = mapped_column(String(32), ForeignKey("students.register_no"), index=True, nullable=False)
    student_name: Mapped[str] = mapped_column(String(120), nullable=False)
    entry_time: Mapped[str] = mapped_column(String(64), nullable=False)
    exit_time: Mapped[str | None] = mapped_column(String(64), nullable=True)
    duration: Mapped[str | None] = mapped_column(String(32), nullable=True)


class PlacementDrive(Base):
    __tablename__ = "placement_drives"

    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    company: Mapped[str] = mapped_column(String(120), nullable=False)
    logo_color: Mapped[str] = mapped_column(String(16), nullable=False)
    job_role: Mapped[str] = mapped_column(String(120), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    location: Mapped[str] = mapped_column(String(120), nullable=False)
    package: Mapped[str] = mapped_column(String(32), nullable=False)
    stipend: Mapped[str | None] = mapped_column(String(32), nullable=True)
    min_cgpa: Mapped[float] = mapped_column(Float, nullable=False)
    max_arrears: Mapped[int] = mapped_column(Integer, nullable=False)
    min_tenth: Mapped[float] = mapped_column(Float, nullable=False)
    min_twelfth: Mapped[float] = mapped_column(Float, nullable=False)
    eligible_depts: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    batch: Mapped[str] = mapped_column(String(16), nullable=False)
    skills: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    deadline: Mapped[str] = mapped_column(String(32), nullable=False)
    drive_date: Mapped[str] = mapped_column(String(32), nullable=False)
    time: Mapped[str] = mapped_column(String(32), nullable=False)
    venue: Mapped[str] = mapped_column(String(120), nullable=False)
    vacancies: Mapped[int] = mapped_column(Integer, nullable=False)
    process: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    hr_contact: Mapped[str] = mapped_column(String(120), nullable=False)
    status: Mapped[str] = mapped_column(String(16), default="published", nullable=False)
    eligible_students: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    not_eligible_students: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    applicants: Mapped[list] = mapped_column(JSON, default=list, nullable=False)


class TimetableSlot(Base):
    __tablename__ = "timetable_slots"
    __table_args__ = (
        Index("ix_timetable_dept_sem_sec", "department_code", "semester", "section"),
        Index("ix_timetable_day_period", "day", "period"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    day: Mapped[str] = mapped_column(String(16), index=True, nullable=False)
    period: Mapped[int] = mapped_column(Integer, nullable=False)
    time: Mapped[str] = mapped_column(String(32), nullable=False)
    subject: Mapped[str] = mapped_column(String(120), nullable=False)
    subject_code: Mapped[str] = mapped_column(String(24), nullable=False)
    faculty: Mapped[str] = mapped_column(String(120), nullable=False)
    room: Mapped[str] = mapped_column(String(64), nullable=False)
    department_code: Mapped[str | None] = mapped_column(String(16), index=True, nullable=True)
    year: Mapped[int | None] = mapped_column(Integer, nullable=True)
    semester: Mapped[int | None] = mapped_column(Integer, nullable=True)
    section: Mapped[str | None] = mapped_column(String(8), nullable=True)
    type: Mapped[str | None] = mapped_column(String(24), nullable=True)


class ScanDevice(Base):
    __tablename__ = "scan_devices"

    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    module: Mapped[str] = mapped_column(String(64), nullable=False)
    location: Mapped[str] = mapped_column(String(120), nullable=False)
    status: Mapped[str] = mapped_column(String(16), default="online", nullable=False)
    last_online: Mapped[str] = mapped_column(String(64), nullable=False)
    operator: Mapped[str] = mapped_column(String(120), nullable=False)


class ScanEvent(Base):
    __tablename__ = "scan_events"
    __table_args__ = (
        Index("ix_scan_events_reg_ts", "student_reg_no", "timestamp"),
    )

    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    student_reg_no: Mapped[str] = mapped_column(String(32), index=True, nullable=False)
    student_name: Mapped[str] = mapped_column(String(120), nullable=False)
    module: Mapped[str] = mapped_column(String(64), nullable=False)
    location: Mapped[str] = mapped_column(String(120), nullable=False)
    device_id: Mapped[str] = mapped_column(String(32), nullable=False)
    timestamp: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    action: Mapped[str] = mapped_column(String(64), nullable=False)
    details: Mapped[str | None] = mapped_column(String(200), nullable=True)
    status: Mapped[str] = mapped_column(String(16), nullable=False)


class LeaveRequest(Base):
    __tablename__ = "leave_requests"

    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    requester_reg_no: Mapped[str | None] = mapped_column(String(32), index=True, nullable=True)
    requester_name: Mapped[str] = mapped_column(String(120), nullable=False)
    role: Mapped[str] = mapped_column(String(32), nullable=False)
    from_date: Mapped[str] = mapped_column(String(32), nullable=False)
    to_date: Mapped[str] = mapped_column(String(32), nullable=False)
    reason: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[str] = mapped_column(String(16), default="pending", nullable=False)
    applied_date: Mapped[str] = mapped_column(String(32), nullable=False)


class Notification(Base):
    __tablename__ = "notifications"
    __table_args__ = (
        Index("ix_notifications_targets", "target_role", "department_code", "target_reg_no"),
    )

    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    title: Mapped[str] = mapped_column(String(160), nullable=False)
    message: Mapped[str] = mapped_column(Text, nullable=False)
    type: Mapped[str] = mapped_column(String(32), nullable=False)
    date: Mapped[str] = mapped_column(String(32), nullable=False)
    read: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    target_role: Mapped[str | None] = mapped_column(String(32), index=True, nullable=True)
    target_reg_no: Mapped[str | None] = mapped_column(String(32), index=True, nullable=True)
    department_code: Mapped[str | None] = mapped_column(String(16), index=True, nullable=True)
    priority: Mapped[str | None] = mapped_column(String(16), default="normal", nullable=True)
    created_by: Mapped[str | None] = mapped_column(String(64), nullable=True)


class NotificationRead(Base):
    __tablename__ = "notification_reads"
    __table_args__ = (
        UniqueConstraint("notification_id", "user_id", name="uq_notification_user_read"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    notification_id: Mapped[str] = mapped_column(String(32), ForeignKey("notifications.id", ondelete="CASCADE"), index=True, nullable=False)
    user_id: Mapped[str] = mapped_column(String(32), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    read_at: Mapped[str] = mapped_column(String(64), nullable=False)


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    user: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    role: Mapped[str] = mapped_column(String(32), nullable=False)
    action: Mapped[str] = mapped_column(String(160), nullable=False)
    module: Mapped[str] = mapped_column(String(64), nullable=False)
    target: Mapped[str | None] = mapped_column(String(160), nullable=True)
    timestamp: Mapped[str] = mapped_column(String(64), index=True, nullable=False)


class Certificate(Base):
    __tablename__ = "certificates"

    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    student_reg_no: Mapped[str] = mapped_column(String(32), ForeignKey("students.register_no"), index=True, nullable=False)
    type: Mapped[str] = mapped_column(String(120), nullable=False)
    status: Mapped[str] = mapped_column(String(24), default="submitted", nullable=False)
    applied_date: Mapped[str] = mapped_column(String(32), nullable=False)


# --- Phase 2: Core Academic & Campus ERP Persistence Models ---


class AttendanceSession(Base):
    __tablename__ = "attendance_sessions"
    __table_args__ = (
        Index("ix_att_sess_cohort_status", "department_code", "semester", "section", "status"),
    )

    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    department_code: Mapped[str] = mapped_column(String(16), ForeignKey("departments.code"), index=True, nullable=False)
    year: Mapped[int] = mapped_column(Integer, default=4, nullable=False)
    semester: Mapped[int] = mapped_column(Integer, default=7, nullable=False)
    section: Mapped[str] = mapped_column(String(8), nullable=False)
    subject_code: Mapped[str] = mapped_column(String(24), index=True, nullable=False)
    faculty_username: Mapped[str] = mapped_column(String(64), nullable=False)
    date: Mapped[str] = mapped_column(String(32), index=True, nullable=False)
    period: Mapped[int] = mapped_column(Integer, nullable=False)
    status: Mapped[str] = mapped_column(String(16), default="active", nullable=False)
    created_at: Mapped[str] = mapped_column(String(64), nullable=False)
    ended_at: Mapped[str | None] = mapped_column(String(64), nullable=True)


class AttendanceRecord(Base):
    __tablename__ = "attendance_records"
    __table_args__ = (
        UniqueConstraint("session_id", "student_reg_no", name="uq_attendance_session_student"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    session_id: Mapped[str] = mapped_column(String(32), ForeignKey("attendance_sessions.id", ondelete="CASCADE"), index=True, nullable=False)
    student_reg_no: Mapped[str] = mapped_column(String(32), ForeignKey("students.register_no", ondelete="CASCADE"), index=True, nullable=False)
    student_name: Mapped[str] = mapped_column(String(120), nullable=False)
    status: Mapped[str] = mapped_column(String(16), default="present", nullable=False)
    marked_via: Mapped[str] = mapped_column(String(16), default="manual", nullable=False)
    marked_at: Mapped[str] = mapped_column(String(64), nullable=False)


class ExamSchedule(Base):
    __tablename__ = "exam_schedules"

    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    title: Mapped[str] = mapped_column(String(160), nullable=False)
    subject_code: Mapped[str] = mapped_column(String(24), index=True, nullable=False)
    subject_name: Mapped[str] = mapped_column(String(128), nullable=False)
    department_code: Mapped[str] = mapped_column(String(16), ForeignKey("departments.code"), index=True, nullable=False)
    semester: Mapped[int] = mapped_column(Integer, nullable=False)
    exam_date: Mapped[str] = mapped_column(String(32), nullable=False)
    time: Mapped[str] = mapped_column(String(32), nullable=False)
    hall: Mapped[str] = mapped_column(String(64), nullable=False)
    mode: Mapped[str] = mapped_column(String(16), default="Offline", nullable=False)
    max_marks: Mapped[int] = mapped_column(Integer, default=100, nullable=False)
    status: Mapped[str] = mapped_column(String(16), default="upcoming", nullable=False)


class AssignmentItem(Base):
    __tablename__ = "assignments"

    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    subject: Mapped[str] = mapped_column(String(32), index=True, nullable=False)
    department_code: Mapped[str] = mapped_column(String(16), ForeignKey("departments.code"), index=True, nullable=False)
    semester: Mapped[int] = mapped_column(Integer, nullable=False)
    section: Mapped[str] = mapped_column(String(8), nullable=False)
    due_date: Mapped[str] = mapped_column(String(32), nullable=False)
    faculty: Mapped[str] = mapped_column(String(120), nullable=False)
    max_marks: Mapped[int] = mapped_column(Integer, default=20, nullable=False)
    description: Mapped[str] = mapped_column(Text, default="", nullable=False)


class AssignmentSubmission(Base):
    __tablename__ = "assignment_submissions"
    __table_args__ = (
        UniqueConstraint("assignment_id", "student_reg_no", name="uq_assignment_student"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    assignment_id: Mapped[str] = mapped_column(String(32), ForeignKey("assignments.id", ondelete="CASCADE"), index=True, nullable=False)
    student_reg_no: Mapped[str] = mapped_column(String(32), ForeignKey("students.register_no", ondelete="CASCADE"), index=True, nullable=False)
    status: Mapped[str] = mapped_column(String(16), default="submitted", nullable=False)
    obtained_marks: Mapped[int | None] = mapped_column(Integer, nullable=True)
    submitted_at: Mapped[str] = mapped_column(String(64), nullable=False)
    remarks: Mapped[str | None] = mapped_column(Text, nullable=True)


class FeeAccount(Base):
    __tablename__ = "fee_accounts"

    student_reg_no: Mapped[str] = mapped_column(String(32), ForeignKey("students.register_no", ondelete="CASCADE"), primary_key=True)
    student_name: Mapped[str] = mapped_column(String(120), nullable=False)
    department_code: Mapped[str] = mapped_column(String(16), index=True, nullable=False)
    tuition_total: Mapped[int] = mapped_column(Integer, default=85000, nullable=False)
    tuition_paid: Mapped[int] = mapped_column(Integer, default=85000, nullable=False)
    exam_total: Mapped[int] = mapped_column(Integer, default=5000, nullable=False)
    exam_paid: Mapped[int] = mapped_column(Integer, default=5000, nullable=False)
    library_total: Mapped[int] = mapped_column(Integer, default=2000, nullable=False)
    library_paid: Mapped[int] = mapped_column(Integer, default=2000, nullable=False)
    lab_total: Mapped[int] = mapped_column(Integer, default=9000, nullable=False)
    lab_paid: Mapped[int] = mapped_column(Integer, default=6000, nullable=False)
    hostel_total: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    hostel_paid: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    transport_total: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    transport_paid: Mapped[int] = mapped_column(Integer, default=0, nullable=False)


class FeePayment(Base):
    __tablename__ = "fee_payments"

    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    student_reg_no: Mapped[str] = mapped_column(String(32), ForeignKey("students.register_no", ondelete="CASCADE"), index=True, nullable=False)
    component: Mapped[str] = mapped_column(String(32), nullable=False)
    amount: Mapped[int] = mapped_column(Integer, nullable=False)
    mode: Mapped[str] = mapped_column(String(32), default="UPI", nullable=False)
    transaction_id: Mapped[str] = mapped_column(String(64), unique=True, nullable=False)
    paid_at: Mapped[str] = mapped_column(String(64), nullable=False)


class HostelBlock(Base):
    __tablename__ = "hostel_blocks"

    block: Mapped[str] = mapped_column(String(32), primary_key=True)
    type: Mapped[str] = mapped_column(String(16), nullable=False)
    capacity: Mapped[int] = mapped_column(Integer, nullable=False)
    occupied: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    warden: Mapped[str] = mapped_column(String(120), nullable=False)


class BusRoute(Base):
    __tablename__ = "bus_routes"

    bus_no: Mapped[str] = mapped_column(String(16), primary_key=True)
    driver: Mapped[str] = mapped_column(String(120), nullable=False)
    route: Mapped[str] = mapped_column(String(120), nullable=False)
    stops: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    capacity: Mapped[int] = mapped_column(Integer, nullable=False)
    occupied: Mapped[int] = mapped_column(Integer, default=0, nullable=False)


class AdmissionApplication(Base):
    __tablename__ = "admission_applications"

    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    applicant_name: Mapped[str] = mapped_column(String(120), nullable=False)
    email: Mapped[str] = mapped_column(String(160), nullable=False)
    phone: Mapped[str] = mapped_column(String(32), nullable=False)
    department_code: Mapped[str] = mapped_column(String(16), nullable=False)
    program: Mapped[str] = mapped_column(String(64), nullable=False)
    tenth_marks: Mapped[float] = mapped_column(Float, default=80.0, nullable=False)
    twelfth_marks: Mapped[float] = mapped_column(Float, default=80.0, nullable=False)
    status: Mapped[str] = mapped_column(String(24), default="pending", nullable=False)
    applied_date: Mapped[str] = mapped_column(String(32), nullable=False)


class InventoryItem(Base):
    __tablename__ = "inventory_items"

    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    category: Mapped[str] = mapped_column(String(64), nullable=False)
    asset_id: Mapped[str] = mapped_column(String(64), unique=True, nullable=False)
    location: Mapped[str] = mapped_column(String(120), nullable=False)
    condition: Mapped[str] = mapped_column(String(24), default="good", nullable=False)
    quantity: Mapped[int] = mapped_column(Integer, default=1, nullable=False)


class MaintenanceRequest(Base):
    __tablename__ = "maintenance_requests"

    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    category: Mapped[str] = mapped_column(String(64), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    location: Mapped[str] = mapped_column(String(120), nullable=False)
    status: Mapped[str] = mapped_column(String(24), default="open", nullable=False)
    reported_date: Mapped[str] = mapped_column(String(32), nullable=False)
    assigned_to: Mapped[str | None] = mapped_column(String(120), nullable=True)


# --- Phase 3: Optimization, Attainment & Intelligence Persistence Models ---


class CampusRoom(Base):
    __tablename__ = "campus_rooms"

    code: Mapped[str] = mapped_column(String(32), primary_key=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    room_type: Mapped[str] = mapped_column(String(24), default="classroom", nullable=False)
    capacity: Mapped[int] = mapped_column(Integer, default=60, nullable=False)
    department_code: Mapped[str | None] = mapped_column(String(16), nullable=True)


class FacultyConstraint(Base):
    __tablename__ = "faculty_constraints"

    faculty_id: Mapped[str] = mapped_column(String(32), ForeignKey("faculty.id", ondelete="CASCADE"), primary_key=True)
    max_weekly_hours: Mapped[int] = mapped_column(Integer, default=16, nullable=False)
    min_weekly_hours: Mapped[int] = mapped_column(Integer, default=4, nullable=False)
    preferred_subjects: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    unavailable_slots: Mapped[list] = mapped_column(JSON, default=list, nullable=False)


class WorkloadAllocation(Base):
    __tablename__ = "workload_allocations"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    run_id: Mapped[str] = mapped_column(String(32), index=True, nullable=False)
    department_code: Mapped[str] = mapped_column(String(16), index=True, nullable=False)
    faculty_id: Mapped[str] = mapped_column(String(32), ForeignKey("faculty.id", ondelete="CASCADE"), nullable=False)
    faculty_name: Mapped[str] = mapped_column(String(120), nullable=False)
    subject_code: Mapped[str] = mapped_column(String(24), nullable=False)
    subject_name: Mapped[str] = mapped_column(String(128), nullable=False)
    section: Mapped[str] = mapped_column(String(8), nullable=False)
    weekly_hours: Mapped[int] = mapped_column(Integer, nullable=False)
    is_lab: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    affinity_score: Mapped[float] = mapped_column(Float, default=1.0, nullable=False)
    created_at: Mapped[str] = mapped_column(String(64), nullable=False)


class CourseOutcome(Base):
    __tablename__ = "course_outcomes"

    id: Mapped[str] = mapped_column(String(48), primary_key=True)
    subject_code: Mapped[str] = mapped_column(String(24), ForeignKey("subjects.code", ondelete="CASCADE"), index=True, nullable=False)
    co_code: Mapped[str] = mapped_column(String(16), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    bloom_level: Mapped[str] = mapped_column(String(24), default="Understand", nullable=False)
    target_threshold_pct: Mapped[float] = mapped_column(Float, default=60.0, nullable=False)
    target_student_pct: Mapped[float] = mapped_column(Float, default=60.0, nullable=False)
    po_mappings: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)


class CoAssessmentMapping(Base):
    __tablename__ = "co_assessment_mappings"
    __table_args__ = (
        Index("ix_co_mappings_subj_co", "subject_code", "co_code"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    subject_code: Mapped[str] = mapped_column(String(24), ForeignKey("subjects.code", ondelete="CASCADE"), index=True, nullable=False)
    assessment_name: Mapped[str] = mapped_column(String(64), nullable=False)
    assessment_type: Mapped[str] = mapped_column(String(24), default="internal", nullable=False)
    question_no: Mapped[str] = mapped_column(String(32), nullable=False)
    co_code: Mapped[str] = mapped_column(String(16), nullable=False)
    max_marks: Mapped[float] = mapped_column(Float, nullable=False)


class CoStudentScore(Base):
    __tablename__ = "co_student_scores"
    __table_args__ = (
        UniqueConstraint("mapping_id", "student_reg_no", name="uq_co_mapping_student"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    mapping_id: Mapped[int] = mapped_column(Integer, ForeignKey("co_assessment_mappings.id", ondelete="CASCADE"), index=True, nullable=False)
    student_reg_no: Mapped[str] = mapped_column(String(32), ForeignKey("students.register_no", ondelete="CASCADE"), index=True, nullable=False)
    obtained_marks: Mapped[float] = mapped_column(Float, nullable=False)


class CoAttainmentSnapshot(Base):
    __tablename__ = "co_attainment_snapshots"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    subject_code: Mapped[str] = mapped_column(String(24), index=True, nullable=False)
    department_code: Mapped[str] = mapped_column(String(16), index=True, nullable=False)
    co_code: Mapped[str] = mapped_column(String(16), nullable=False)
    target_threshold_pct: Mapped[float] = mapped_column(Float, nullable=False)
    direct_attainment_pct: Mapped[float] = mapped_column(Float, nullable=False)
    indirect_attainment_pct: Mapped[float] = mapped_column(Float, nullable=False)
    final_attainment_pct: Mapped[float] = mapped_column(Float, nullable=False)
    attainment_level: Mapped[int] = mapped_column(Integer, nullable=False)
    students_above_threshold: Mapped[int] = mapped_column(Integer, nullable=False)
    total_students: Mapped[int] = mapped_column(Integer, nullable=False)
    po_contributions: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    computed_at: Mapped[str] = mapped_column(String(64), nullable=False)


class StudentPredictionSnapshot(Base):
    __tablename__ = "student_prediction_snapshots"

    id: Mapped[str] = mapped_column(String(48), primary_key=True)
    student_reg_no: Mapped[str] = mapped_column(String(32), ForeignKey("students.register_no", ondelete="CASCADE"), index=True, nullable=False)
    predicted_gpa: Mapped[float] = mapped_column(Float, nullable=False)
    pass_risk_probability: Mapped[float] = mapped_column(Float, nullable=False)
    academic_risk_level: Mapped[str] = mapped_column(String(16), nullable=False)
    projected_attendance_pct: Mapped[float] = mapped_column(Float, nullable=False)
    attendance_shortage_risk: Mapped[str] = mapped_column(String(16), nullable=False)
    classes_needed_for_75: Mapped[int] = mapped_column(Integer, nullable=False)
    explanation: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    model_metadata: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    created_at: Mapped[str] = mapped_column(String(64), nullable=False)


# --- Phase 4B: Remaining Portal Persistence & Institution Settings ---


class ResearchRecord(Base):
    __tablename__ = "research_records"

    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    title: Mapped[str] = mapped_column(String(240), nullable=False)
    type: Mapped[str] = mapped_column(String(32), nullable=False)
    author: Mapped[str] = mapped_column(String(120), nullable=False)
    department_code: Mapped[str] = mapped_column(String(16), ForeignKey("departments.code"), index=True, nullable=False)
    year: Mapped[int] = mapped_column(Integer, nullable=False)
    created_at: Mapped[str] = mapped_column(String(64), nullable=False)


class CampusEvent(Base):
    __tablename__ = "campus_events"

    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    type: Mapped[str] = mapped_column(String(64), nullable=False)
    date: Mapped[str] = mapped_column(String(32), nullable=False)
    venue: Mapped[str] = mapped_column(String(120), nullable=False)
    description: Mapped[str] = mapped_column(Text, default="", nullable=False)
    organizer: Mapped[str] = mapped_column(String(120), nullable=False)
    status: Mapped[str] = mapped_column(String(24), default="upcoming", nullable=False)


class EventRegistration(Base):
    __tablename__ = "event_registrations"
    __table_args__ = (
        UniqueConstraint("event_id", "student_reg_no", name="uq_event_student"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    event_id: Mapped[str] = mapped_column(String(32), ForeignKey("campus_events.id", ondelete="CASCADE"), index=True, nullable=False)
    student_reg_no: Mapped[str] = mapped_column(String(32), ForeignKey("students.register_no", ondelete="CASCADE"), index=True, nullable=False)
    registered_at: Mapped[str] = mapped_column(String(64), nullable=False)


class StudentClub(Base):
    __tablename__ = "student_clubs"

    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    category: Mapped[str] = mapped_column(String(64), nullable=False)
    coordinator: Mapped[str] = mapped_column(String(120), nullable=False)
    members_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    description: Mapped[str] = mapped_column(Text, default="", nullable=False)


class ClubMembership(Base):
    __tablename__ = "club_memberships"
    __table_args__ = (
        UniqueConstraint("club_id", "student_reg_no", name="uq_club_student"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    club_id: Mapped[str] = mapped_column(String(32), ForeignKey("student_clubs.id", ondelete="CASCADE"), index=True, nullable=False)
    student_reg_no: Mapped[str] = mapped_column(String(32), ForeignKey("students.register_no", ondelete="CASCADE"), index=True, nullable=False)
    joined_at: Mapped[str] = mapped_column(String(64), nullable=False)


class InstitutionSetting(Base):
    __tablename__ = "institution_settings"

    id: Mapped[str] = mapped_column(String(32), primary_key=True, default="default")
    institution_name: Mapped[str] = mapped_column(String(160), default="THE SMART AMS", nullable=False)
    academic_year: Mapped[str] = mapped_column(String(32), default="2026-2027", nullable=False)
    current_semester_mode: Mapped[str] = mapped_column(String(16), default="odd", nullable=False)
    attendance_threshold_pct: Mapped[float] = mapped_column(Float, default=75.0, nullable=False)
    updated_at: Mapped[str] = mapped_column(String(64), nullable=False)
    updated_by: Mapped[str | None] = mapped_column(String(64), nullable=True)
