"""Pydantic v2 request and response schemas aligned with frontend TypeScript interfaces."""

from typing import Any
from pydantic import BaseModel, ConfigDict, Field


class CamelModel(BaseModel):
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)


# --- Auth ---

class LoginRequest(BaseModel):
    username: str = Field(min_length=1, max_length=64)
    password: str = Field(min_length=1, max_length=128)
    role: str | None = None


class StudentLoginRequest(BaseModel):
    registration_number: str = Field(alias="registrationNumber", min_length=1, max_length=32)
    password: str = Field(min_length=1, max_length=128)

    model_config = ConfigDict(populate_by_name=True)


class RefreshRequest(BaseModel):
    refresh_token: str = Field(alias="refreshToken", min_length=1)

    model_config = ConfigDict(populate_by_name=True)


class UserOut(CamelModel):
    id: str
    username: str
    role: str
    name: str
    email: str
    phone: str | None = None
    avatar_color: str | None = Field(default=None, serialization_alias="avatarColor")
    linked_student_reg_no: str | None = Field(default=None, serialization_alias="linkedStudentRegNo")
    department_code: str | None = Field(default=None, serialization_alias="departmentCode")


class TokenResponse(CamelModel):
    access_token: str = Field(serialization_alias="accessToken")
    refresh_token: str = Field(serialization_alias="refreshToken")
    token_type: str = Field(default="bearer", serialization_alias="tokenType")
    user: UserOut


# --- Students ---

class StudentOut(CamelModel):
    id: str
    register_no: str = Field(serialization_alias="registerNo")
    name: str
    department_code: str = Field(serialization_alias="departmentCode")
    department_name: str = Field(serialization_alias="departmentName")
    batch: str
    admission_year: int = Field(serialization_alias="admissionYear")
    year: int
    semester: int
    section: str
    cgpa: float
    attendance: int
    arrear_count: int = Field(serialization_alias="arrearCount")
    status: str
    email: str
    phone: str
    blood_group: str = Field(serialization_alias="bloodGroup")
    gender: str
    dob: str
    address: str
    parent_name: str = Field(serialization_alias="parentName")
    parent_phone: str = Field(serialization_alias="parentPhone")
    guardian_relation: str = Field(serialization_alias="guardianRelation")
    photo_color: str = Field(serialization_alias="photoColor")
    placement_status: str = Field(serialization_alias="placementStatus")
    placement_company: str | None = Field(default=None, serialization_alias="placementCompany")
    placement_package: str | None = Field(default=None, serialization_alias="placementPackage")
    tenth_marks: float = Field(serialization_alias="tenthMarks")
    twelfth_marks: float = Field(serialization_alias="twelfthMarks")
    diploma_marks: float | None = Field(default=None, serialization_alias="diplomaMarks")
    skills: list[str]
    certifications: list[dict[str, Any]]
    projects: list[dict[str, Any]]
    internships: list[dict[str, Any]]
    achievements: list[dict[str, Any]]
    semester_results: list[dict[str, Any]] = Field(serialization_alias="semesterResults")
    hostel_block: str | None = Field(default=None, serialization_alias="hostelBlock")
    hostel_room: str | None = Field(default=None, serialization_alias="hostelRoom")
    bus_no: str | None = Field(default=None, serialization_alias="busNo")
    bus_route: str | None = Field(default=None, serialization_alias="busRoute")
    bus_stop: str | None = Field(default=None, serialization_alias="busStop")
    card_token: str = Field(serialization_alias="cardToken")
    card_active: bool = Field(serialization_alias="cardActive")
    readiness_score: dict[str, Any] | None = Field(default=None, serialization_alias="readinessScore")


class StudentCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    department_code: str = Field(alias="departmentCode", min_length=2, max_length=16)
    section: str = Field(default="A", min_length=1, max_length=8)
    cgpa: float = Field(default=8.0, ge=0.0, le=10.0)
    attendance: int = Field(default=85, ge=0, le=100)
    admission_year: int = Field(default=2023, alias="admissionYear", ge=2015, le=2035)
    year: int = Field(default=4, ge=1, le=5)
    semester: int = Field(default=7, ge=1, le=8)
    arrear_count: int = Field(default=0, alias="arrearCount", ge=0, le=20)
    phone: str = Field(default="+919800000000")
    email: str | None = None

    model_config = ConfigDict(populate_by_name=True)


# --- Smart ID / Scans ---

class ScanRequest(BaseModel):
    token_or_reg: str = Field(alias="tokenOrReg", min_length=1)
    module: str
    location: str
    device_id: str = Field(alias="deviceId")
    action: str

    model_config = ConfigDict(populate_by_name=True)


class ScanEventOut(CamelModel):
    id: str
    student_reg_no: str = Field(serialization_alias="studentRegNo")
    student_name: str = Field(serialization_alias="studentName")
    module: str
    location: str
    device_id: str = Field(serialization_alias="deviceId")
    timestamp: str
    action: str
    details: str | None = None
    status: str


class SmartIdVerifyResponse(CamelModel):
    valid: bool
    register_no: str | None = Field(default=None, serialization_alias="registerNo")
    card_active: bool = Field(default=False, serialization_alias="cardActive")
    student_name: str | None = Field(default=None, serialization_alias="studentName")
    reason: str | None = None


# --- Academic / ERP Entities ---

class DepartmentOut(CamelModel):
    code: str
    name: str
    full_name: str = Field(serialization_alias="fullName")
    hod: str
    hod_id: str | None = Field(default=None, serialization_alias="hodId")
    faculty_count: int = Field(serialization_alias="facultyCount")
    student_count: int = Field(serialization_alias="studentCount")
    programs: list[str]
    description: str
    established: int
    vision: str
    mission: str


class FacultyOut(CamelModel):
    id: str
    name: str
    department_code: str = Field(serialization_alias="departmentCode")
    designation: str
    email: str
    phone: str
    experience: int
    qualification: str
    specialization: str
    subjects: list[str]
    join_date: str = Field(serialization_alias="joinDate")


class SubjectOut(CamelModel):
    code: str
    name: str
    department_code: str = Field(serialization_alias="departmentCode")
    semester: int
    credits: int
    faculty_id: str | None = Field(default=None, serialization_alias="facultyId")


class BookOut(CamelModel):
    id: str
    title: str
    author: str
    isbn: str
    category: str
    copies: int
    available: int
    shelf: str


class BookIssueCreate(BaseModel):
    book_id: str = Field(alias="bookId")
    student_reg_no: str = Field(alias="studentRegNo")

    model_config = ConfigDict(populate_by_name=True)


class BookIssueOut(CamelModel):
    id: str
    book_id: str = Field(serialization_alias="bookId")
    book_title: str = Field(serialization_alias="bookTitle")
    student_reg_no: str = Field(serialization_alias="studentRegNo")
    student_name: str = Field(serialization_alias="studentName")
    issue_date: str = Field(serialization_alias="issueDate")
    due_date: str = Field(serialization_alias="dueDate")
    return_date: str | None = Field(default=None, serialization_alias="returnDate")
    fine: int
    status: str


class PlacementDriveCreate(BaseModel):
    company: str
    logo_color: str = Field(default="#3366ff", alias="logoColor")
    job_role: str = Field(alias="jobRole")
    description: str = ""
    location: str
    package: str
    stipend: str | None = None
    min_cgpa: float = Field(alias="minCgpa")
    max_arrears: int = Field(alias="maxArrears")
    min_tenth: float = Field(alias="minTenth")
    min_twelfth: float = Field(alias="minTwelfth")
    eligible_depts: list[str] = Field(alias="eligibleDepts")
    batch: str
    skills: list[str]
    deadline: str
    drive_date: str = Field(alias="driveDate")
    time: str
    venue: str
    vacancies: int
    process: list[str]
    hr_contact: str = Field(alias="hrContact")
    status: str = "published"

    model_config = ConfigDict(populate_by_name=True)


class PlacementDriveOut(CamelModel):
    id: str
    company: str
    logo_color: str = Field(serialization_alias="logoColor")
    job_role: str = Field(serialization_alias="jobRole")
    description: str
    location: str
    package: str
    stipend: str | None = None
    min_cgpa: float = Field(serialization_alias="minCgpa")
    max_arrears: int = Field(serialization_alias="maxArrears")
    min_tenth: float = Field(serialization_alias="minTenth")
    min_twelfth: float = Field(serialization_alias="minTwelfth")
    eligible_depts: list[str] = Field(serialization_alias="eligibleDepts")
    batch: str
    skills: list[str]
    deadline: str
    drive_date: str = Field(serialization_alias="driveDate")
    time: str
    venue: str
    vacancies: int
    process: list[str]
    hr_contact: str = Field(serialization_alias="hrContact")
    status: str
    eligible_students: list[str] = Field(serialization_alias="eligibleStudents")
    not_eligible_students: list[dict[str, Any]] = Field(serialization_alias="notEligibleStudents")
    applicants: list[str]


class TimetableSlotOut(CamelModel):
    day: str
    period: int
    time: str
    subject: str
    subject_code: str = Field(serialization_alias="subjectCode")
    faculty: str
    room: str
    department_code: str | None = Field(default=None, serialization_alias="departmentCode")
    year: int | None = None
    semester: int | None = None
    section: str | None = None
    type: str | None = None


class CertificateCreate(BaseModel):
    type: str


class CertificateStatusUpdate(BaseModel):
    status: str = Field(pattern="^(submitted|verification|approved|ready)$")


class CertificateOut(CamelModel):
    id: str
    student_reg_no: str = Field(serialization_alias="studentRegNo")
    type: str
    status: str
    applied_date: str = Field(serialization_alias="appliedDate")


class NotificationOut(CamelModel):
    id: str
    title: str
    message: str
    type: str
    date: str
    read: bool
    target_role: str | None = Field(default=None, serialization_alias="targetRole")
    target_reg_no: str | None = Field(default=None, serialization_alias="targetRegNo")
    department_code: str | None = Field(default=None, serialization_alias="departmentCode")
    priority: str | None = "normal"
    created_by: str | None = Field(default=None, serialization_alias="createdBy")


class NotificationCreate(BaseModel):
    title: str = Field(min_length=2, max_length=160)
    message: str = Field(min_length=2, max_length=2000)
    type: str = Field(default="general", min_length=2, max_length=32)
    target_role: str | None = Field(default=None, alias="targetRole")
    target_reg_no: str | None = Field(default=None, alias="targetRegNo")
    department_code: str | None = Field(default=None, alias="departmentCode")
    priority: str = Field(default="normal", pattern="^(normal|high)$")

    model_config = ConfigDict(populate_by_name=True)


# --- Phase 4B: Research, Events, Clubs, Institution Settings ---


class ResearchCreate(BaseModel):
    title: str = Field(min_length=3, max_length=240)
    type: str = Field(pattern="^(Publication|Patent|Project)$")
    author: str = Field(min_length=2, max_length=120)
    department_code: str = Field(alias="departmentCode", min_length=2, max_length=16)
    year: int = Field(ge=2000, le=2035)

    model_config = ConfigDict(populate_by_name=True)


class ResearchOut(CamelModel):
    id: str
    title: str
    type: str
    author: str
    department: str = Field(validation_alias="department_code")
    year: int
    created_at: str = Field(serialization_alias="createdAt")


class EventCreate(BaseModel):
    title: str = Field(min_length=3, max_length=200)
    type: str = Field(min_length=2, max_length=64)
    date: str = Field(min_length=4, max_length=32)
    venue: str = Field(min_length=2, max_length=120)
    description: str = Field(default="", max_length=2000)
    organizer: str = Field(min_length=2, max_length=120)
    status: str = Field(default="upcoming", pattern="^(upcoming|completed)$")


class ClubCreate(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    category: str = Field(min_length=2, max_length=64)
    coordinator: str = Field(min_length=2, max_length=120)
    description: str = Field(default="", max_length=2000)


class InstitutionSettingUpdate(BaseModel):
    institution_name: str = Field(alias="institutionName", min_length=2, max_length=160)
    academic_year: str = Field(alias="academicYear", min_length=4, max_length=32)
    current_semester_mode: str = Field(default="odd", alias="currentSemesterMode", pattern="^(odd|even)$")
    attendance_threshold_pct: float = Field(default=75.0, alias="attendanceThresholdPct", ge=50.0, le=95.0)

    model_config = ConfigDict(populate_by_name=True)


class InstitutionSettingOut(CamelModel):
    id: str
    institution_name: str = Field(serialization_alias="institutionName")
    academic_year: str = Field(serialization_alias="academicYear")
    current_semester_mode: str = Field(serialization_alias="currentSemesterMode")
    attendance_threshold_pct: float = Field(serialization_alias="attendanceThresholdPct")
    updated_at: str = Field(serialization_alias="updatedAt")
    updated_by: str | None = Field(default=None, serialization_alias="updatedBy")


class AuditLogOut(CamelModel):
    id: str
    user: str
    role: str
    action: str
    module: str
    target: str | None = None
    timestamp: str


class LeaveRequestOut(CamelModel):
    id: str
    requester_reg_no: str | None = Field(default=None, serialization_alias="requesterRegNo")
    requester_name: str = Field(serialization_alias="requesterName")
    role: str
    from_date: str = Field(serialization_alias="from")
    to_date: str = Field(serialization_alias="to")
    reason: str
    status: str
    applied_date: str = Field(serialization_alias="appliedDate")


# --- Phase 2: Academic & ERP Schemas ---


class StudentUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=120)
    section: str | None = Field(default=None, min_length=1, max_length=8)
    year: int | None = Field(default=None, ge=1, le=4)
    semester: int | None = Field(default=None, ge=1, le=8)
    cgpa: float | None = Field(default=None, ge=0.0, le=10.0)
    attendance: int | None = Field(default=None, ge=0, le=100)
    arrear_count: int | None = Field(default=None, alias="arrearCount", ge=0, le=20)
    phone: str | None = None
    email: str | None = None
    status: str | None = Field(default=None, pattern="^(active|inactive)$")

    model_config = ConfigDict(populate_by_name=True)


class DepartmentCreate(BaseModel):
    code: str = Field(min_length=2, max_length=16)
    name: str = Field(min_length=2, max_length=32)
    full_name: str = Field(alias="fullName", min_length=2, max_length=128)
    hod: str = Field(min_length=2, max_length=120)
    programs: list[str] = Field(default_factory=list)
    description: str = ""
    established: int = Field(default=2020, ge=1950, le=2030)
    vision: str = ""
    mission: str = ""

    model_config = ConfigDict(populate_by_name=True)


class FacultyCreate(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    department_code: str = Field(alias="departmentCode", min_length=2, max_length=16)
    designation: str = "Assistant Professor"
    email: str
    phone: str = "+919800000000"
    experience: int = Field(default=1, ge=0, le=50)
    qualification: str = "M.E."
    specialization: str = "Computer Science"
    subjects: list[str] = Field(default_factory=list)

    model_config = ConfigDict(populate_by_name=True)


class SubjectCreate(BaseModel):
    code: str = Field(min_length=2, max_length=24)
    name: str = Field(min_length=2, max_length=128)
    department_code: str = Field(alias="departmentCode", min_length=2, max_length=16)
    semester: int = Field(ge=1, le=8)
    credits: int = Field(default=3, ge=1, le=6)
    faculty_id: str | None = Field(default=None, alias="facultyId")

    model_config = ConfigDict(populate_by_name=True)


class TimetableSlotCreate(BaseModel):
    day: str = Field(pattern="^(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday)$")
    period: int = Field(ge=1, le=8)
    time: str
    subject: str
    subject_code: str = Field(alias="subjectCode")
    faculty: str
    room: str
    department_code: str = Field(alias="departmentCode")
    year: int = Field(ge=1, le=4)
    semester: int = Field(ge=1, le=8)
    section: str = Field(min_length=1, max_length=8)
    type: str = Field(default="regular", pattern="^(regular|laboratory|library|seminar|break)$")

    model_config = ConfigDict(populate_by_name=True)


class TimetableSlotDetailOut(TimetableSlotOut):
    id: int


class AttendanceSessionCreate(BaseModel):
    department_code: str = Field(alias="departmentCode")
    year: int = Field(default=4, ge=1, le=4)
    semester: int = Field(default=7, ge=1, le=8)
    section: str = Field(default="A", min_length=1, max_length=8)
    subject_code: str = Field(alias="subjectCode")
    period: int = Field(default=1, ge=1, le=8)
    date: str | None = None

    model_config = ConfigDict(populate_by_name=True)


class AttendanceMarkRequest(BaseModel):
    token_or_reg: str = Field(alias="tokenOrReg", min_length=1)
    status: str = Field(default="present", pattern="^(present|absent|late)$")
    marked_via: str = Field(default="manual", alias="markedVia", pattern="^(qr|manual)$")

    model_config = ConfigDict(populate_by_name=True)


class AttendanceRecordOut(CamelModel):
    id: int
    session_id: str = Field(serialization_alias="sessionId")
    student_reg_no: str = Field(serialization_alias="studentRegNo")
    student_name: str = Field(serialization_alias="studentName")
    status: str
    marked_via: str = Field(serialization_alias="markedVia")
    marked_at: str = Field(serialization_alias="markedAt")


class AttendanceSessionOut(CamelModel):
    id: str
    department_code: str = Field(serialization_alias="departmentCode")
    year: int
    semester: int
    section: str
    subject_code: str = Field(serialization_alias="subjectCode")
    faculty_username: str = Field(serialization_alias="facultyUsername")
    date: str
    period: int
    status: str
    created_at: str = Field(serialization_alias="createdAt")
    ended_at: str | None = Field(default=None, serialization_alias="endedAt")
    records: list[AttendanceRecordOut] = Field(default_factory=list)


class ExamScheduleCreate(BaseModel):
    title: str
    subject_code: str = Field(alias="subjectCode")
    subject_name: str = Field(alias="subjectName")
    department_code: str = Field(alias="departmentCode")
    semester: int = Field(ge=1, le=8)
    exam_date: str = Field(alias="examDate")
    time: str
    hall: str
    mode: str = Field(default="Offline", pattern="^(Offline|Online)$")
    max_marks: int = Field(default=100, alias="maxMarks", ge=10, le=200)

    model_config = ConfigDict(populate_by_name=True)


class ExamScheduleOut(CamelModel):
    id: str
    title: str
    subject_code: str = Field(serialization_alias="subjectCode")
    subject_name: str = Field(serialization_alias="subjectName")
    department_code: str = Field(serialization_alias="departmentCode")
    semester: int
    exam_date: str = Field(serialization_alias="examDate")
    time: str
    hall: str
    mode: str
    max_marks: int = Field(serialization_alias="maxMarks")
    status: str


class SubjectMarksEntry(BaseModel):
    student_reg_no: str = Field(alias="studentRegNo")
    semester: int = Field(ge=1, le=8)
    subject_code: str = Field(alias="subjectCode")
    subject_name: str = Field(alias="subjectName")
    credits: int = Field(default=4, ge=1, le=6)
    internal: int = Field(ge=0, le=40)
    external: int = Field(ge=0, le=60)

    model_config = ConfigDict(populate_by_name=True)


class AssignmentCreate(BaseModel):
    title: str
    subject: str
    department_code: str = Field(alias="departmentCode")
    semester: int = Field(ge=1, le=8)
    section: str = "A"
    due_date: str = Field(alias="dueDate")
    max_marks: int = Field(default=20, alias="maxMarks", ge=1, le=100)
    description: str = ""

    model_config = ConfigDict(populate_by_name=True)


class AssignmentGradeRequest(BaseModel):
    student_reg_no: str = Field(alias="studentRegNo")
    obtained_marks: int = Field(alias="obtainedMarks", ge=0, le=100)
    remarks: str | None = None

    model_config = ConfigDict(populate_by_name=True)


class AssignmentViewOut(CamelModel):
    id: str
    title: str
    subject: str
    department_code: str = Field(serialization_alias="departmentCode")
    semester: int
    section: str
    due_date: str = Field(serialization_alias="dueDate")
    faculty: str
    max_marks: int = Field(serialization_alias="maxMarks")
    description: str
    status: str = "pending"
    obtained_marks: int | None = Field(default=None, serialization_alias="obtainedMarks")
    submission_count: int = Field(default=0, serialization_alias="submissionCount")


class BookCreate(BaseModel):
    title: str = Field(min_length=2, max_length=200)
    author: str = Field(min_length=2, max_length=160)
    isbn: str = Field(min_length=4, max_length=32)
    category: str = Field(min_length=2, max_length=64)
    copies: int = Field(default=5, ge=1, le=100)
    shelf: str = Field(min_length=1, max_length=16)


class LeaveRequestCreate(BaseModel):
    from_date: str = Field(alias="from")
    to_date: str = Field(alias="to")
    reason: str = Field(min_length=3, max_length=500)

    model_config = ConfigDict(populate_by_name=True)


class LeaveStatusUpdate(BaseModel):
    status: str = Field(pattern="^(approved|rejected)$")


class FeePaymentRequest(BaseModel):
    component: str = Field(pattern="^(tuition|exam|library|lab|hostel|transport)$")
    amount: int = Field(gt=0)
    mode: str = Field(default="UPI", pattern="^(UPI|Net Banking|Bank Transfer|Card|Cash)$")


class FeeAccountOut(CamelModel):
    student_reg_no: str = Field(serialization_alias="studentRegNo")
    student_name: str = Field(serialization_alias="studentName")
    department_code: str = Field(serialization_alias="departmentCode")
    tuition_total: int = Field(serialization_alias="tuitionTotal")
    tuition_paid: int = Field(serialization_alias="tuitionPaid")
    exam_total: int = Field(serialization_alias="examTotal")
    exam_paid: int = Field(serialization_alias="examPaid")
    library_total: int = Field(serialization_alias="libraryTotal")
    library_paid: int = Field(serialization_alias="libraryPaid")
    lab_total: int = Field(serialization_alias="labTotal")
    lab_paid: int = Field(serialization_alias="labPaid")
    hostel_total: int = Field(serialization_alias="hostelTotal")
    hostel_paid: int = Field(serialization_alias="hostelPaid")
    transport_total: int = Field(serialization_alias="transportTotal")
    transport_paid: int = Field(serialization_alias="transportPaid")


class FeePaymentOut(CamelModel):
    id: str
    student_reg_no: str = Field(serialization_alias="studentRegNo")
    component: str
    amount: int
    mode: str
    transaction_id: str = Field(serialization_alias="transactionId")
    paid_at: str = Field(serialization_alias="paidAt")


class HostelBlockOut(CamelModel):
    block: str
    type: str
    capacity: int
    occupied: int
    warden: str


class HostelAllocateRequest(BaseModel):
    student_reg_no: str = Field(alias="studentRegNo")
    block: str
    room: str

    model_config = ConfigDict(populate_by_name=True)


class BusRouteOut(CamelModel):
    bus_no: str = Field(serialization_alias="busNo")
    driver: str
    route: str
    stops: list[str]
    capacity: int
    occupied: int


class BusAssignRequest(BaseModel):
    student_reg_no: str = Field(alias="studentRegNo")
    bus_no: str = Field(alias="busNo")
    stop: str

    model_config = ConfigDict(populate_by_name=True)


class AdmissionCreate(BaseModel):
    applicant_name: str = Field(alias="applicantName", min_length=2, max_length=120)
    email: str
    phone: str
    department_code: str = Field(alias="departmentCode")
    program: str
    tenth_marks: float = Field(default=80.0, alias="tenthMarks", ge=0, le=100)
    twelfth_marks: float = Field(default=80.0, alias="twelfthMarks", ge=0, le=100)

    model_config = ConfigDict(populate_by_name=True)


class AdmissionStatusUpdate(BaseModel):
    status: str = Field(pattern="^(pending|verified|admitted|rejected)$")


class AdmissionOut(CamelModel):
    id: str
    applicant_name: str = Field(serialization_alias="applicantName")
    email: str
    phone: str
    department_code: str = Field(serialization_alias="departmentCode")
    program: str
    tenth_marks: float = Field(serialization_alias="tenthMarks")
    twelfth_marks: float = Field(serialization_alias="twelfthMarks")
    status: str
    applied_date: str = Field(serialization_alias="appliedDate")


class InventoryCreate(BaseModel):
    name: str
    category: str
    asset_id: str = Field(alias="assetId")
    location: str
    condition: str = Field(default="good", pattern="^(good|fair|damaged)$")
    quantity: int = Field(default=1, ge=1)

    model_config = ConfigDict(populate_by_name=True)


class InventoryOut(CamelModel):
    id: str
    name: str
    category: str
    asset_id: str = Field(serialization_alias="assetId")
    location: str
    condition: str
    quantity: int


class MaintenanceCreate(BaseModel):
    category: str
    description: str
    location: str


class MaintenanceStatusUpdate(BaseModel):
    status: str = Field(pattern="^(open|assigned|in_progress|completed)$")
    assigned_to: str | None = Field(default=None, alias="assignedTo")

    model_config = ConfigDict(populate_by_name=True)


class MaintenanceOut(CamelModel):
    id: str
    category: str
    description: str
    location: str
    status: str
    reported_date: str = Field(serialization_alias="reportedDate")
    assigned_to: str | None = Field(default=None, serialization_alias="assignedTo")
