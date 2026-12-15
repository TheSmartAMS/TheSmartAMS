"""Phase 3 Intelligence Router: Workload Optimization, CSP Timetable, CO Attainment, Predictive ML, Library Recommendations."""

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.deps import (
    ACADEMIC_STAFF_ROLES,
    EXEC_ROLES,
    LIBRARY_STAFF_ROLES,
    ensure_student_access,
    get_current_user,
    log_audit,
    require_roles,
)
from app.db.session import get_db
from app.models.entities import (
    CampusRoom,
    CoAssessmentMapping,
    CoStudentScore,
    CourseOutcome,
    Faculty,
    FacultyConstraint,
    Student,
    Subject,
    User,
)
from app.services.co_attainment import compute_co_attainment
from app.services.library_recommender import recommend_books_for_student
from app.services.predictive_ml import cohort_predictions, predict_for_student
from app.services.timetable_csp import generate_csp_timetable
from app.services.workload_optimizer import optimize_faculty_workload

router = APIRouter(prefix="/api/v1/ai", tags=["Intelligence & Optimization"])


# --- Request Schemas ---


class WorkloadOptimizeRequest(BaseModel):
    department_code: str = Field(alias="departmentCode", default="CSE")
    sections: list[str] = Field(default_factory=lambda: ["A", "B"])
    semester: int | None = Field(default=None, ge=1, le=8)
    save_run: bool = Field(alias="saveRun", default=True)

    model_config = ConfigDict(populate_by_name=True)


class FacultyConstraintUpdate(BaseModel):
    max_weekly_hours: int = Field(alias="maxWeeklyHours", ge=1, le=40)
    min_weekly_hours: int = Field(alias="minWeeklyHours", ge=0, le=20)
    preferred_subjects: list[str] = Field(alias="preferredSubjects", default_factory=list)
    unavailable_slots: list[str] = Field(alias="unavailableSlots", default_factory=list)

    model_config = ConfigDict(populate_by_name=True)


class CspCourseInput(BaseModel):
    subject_code: str = Field(alias="subjectCode")
    subject_name: str = Field(alias="subjectName")
    faculty_name: str = Field(alias="facultyName")
    weekly_hours: int = Field(alias="weeklyHours", ge=1, le=12)
    is_lab: bool = Field(alias="isLab", default=False)
    room_type: str | None = Field(alias="roomType", default=None)

    model_config = ConfigDict(populate_by_name=True)


class TimetableGenerateRequest(BaseModel):
    department_code: str = Field(alias="departmentCode", default="CSE")
    year: int = Field(default=4, ge=1, le=4)
    semester: int = Field(default=7, ge=1, le=8)
    section: str = Field(default="A", min_length=1, max_length=8)
    courses: list[CspCourseInput] | None = None
    student_count: int | None = Field(alias="studentCount", default=None, ge=1, le=500)
    save_to_db: bool = Field(alias="saveToDb", default=True)

    model_config = ConfigDict(populate_by_name=True)


class CourseOutcomeUpsert(BaseModel):
    subject_code: str = Field(alias="subjectCode")
    co_code: str = Field(alias="coCode", pattern="^CO[1-9]$")
    description: str = Field(min_length=3)
    bloom_level: str = Field(alias="bloomLevel", default="Apply")
    target_threshold_pct: float = Field(alias="targetThresholdPct", default=60.0, ge=10.0, le=100.0)
    target_student_pct: float = Field(alias="targetStudentPct", default=60.0, ge=10.0, le=100.0)
    po_mappings: dict[str, int] = Field(alias="poMappings", default_factory=dict)

    model_config = ConfigDict(populate_by_name=True)


class CoScoreInput(BaseModel):
    student_reg_no: str = Field(alias="studentRegNo")
    obtained_marks: float = Field(alias="obtainedMarks", ge=0.0)

    model_config = ConfigDict(populate_by_name=True)


class CoMappingCreate(BaseModel):
    subject_code: str = Field(alias="subjectCode")
    assessment_name: str = Field(alias="assessmentName")
    assessment_type: str = Field(alias="assessmentType", pattern="^(internal|external|assignment)$")
    question_no: str = Field(alias="questionNo")
    co_code: str = Field(alias="coCode")
    max_marks: float = Field(alias="maxMarks", gt=0.0)
    scores: list[CoScoreInput] = Field(default_factory=list)

    model_config = ConfigDict(populate_by_name=True)


class CoAnalyzeRequest(BaseModel):
    subject_code: str = Field(alias="subjectCode", default="CS703")
    target_threshold_pct: float | None = Field(alias="targetThresholdPct", default=None, ge=10.0, le=100.0)
    direct_weight: float = Field(alias="directWeight", default=0.8, ge=0.0, le=1.0)
    indirect_weight: float = Field(alias="indirectWeight", default=0.2, ge=0.0, le=1.0)
    internal_weight: float = Field(alias="internalWeight", default=0.4, ge=0.0, le=1.0)
    external_weight: float = Field(alias="externalWeight", default=0.6, ge=0.0, le=1.0)
    indirect_attainment_pct: float = Field(alias="indirectAttainmentPct", default=75.0, ge=0.0, le=100.0)
    level1_cutoff: float = Field(alias="level1Cutoff", default=50.0, ge=0.0, le=100.0)
    level2_cutoff: float = Field(alias="level2Cutoff", default=60.0, ge=0.0, le=100.0)
    level3_cutoff: float = Field(alias="level3Cutoff", default=70.0, ge=0.0, le=100.0)

    model_config = ConfigDict(populate_by_name=True)


# --- 1. Faculty Workload Optimization ---


@router.get("/workload/constraints")
def list_faculty_constraints(
    department_code: str | None = Query(default=None, alias="departmentCode"),
    current_user: User = Depends(require_roles(*(EXEC_ROLES | {"hod"}))),
    db: Session = Depends(get_db),
):
    query = select(Faculty).order_by(Faculty.id)
    if department_code:
        query = query.where(Faculty.department_code == department_code.upper())
    facs = db.scalars(query).all()
    c_map = {c.faculty_id: c for c in db.scalars(select(FacultyConstraint)).all()}
    return [
        {
            "facultyId": f.id,
            "facultyName": f.name,
            "departmentCode": f.department_code,
            "designation": f.designation,
            "specialization": f.specialization,
            "maxWeeklyHours": c_map[f.id].max_weekly_hours if f.id in c_map else 16,
            "minWeeklyHours": c_map[f.id].min_weekly_hours if f.id in c_map else 4,
            "preferredSubjects": c_map[f.id].preferred_subjects if f.id in c_map else list(f.subjects or []),
            "unavailableSlots": c_map[f.id].unavailable_slots if f.id in c_map else [],
        }
        for f in facs
    ]


@router.put("/workload/constraints/{faculty_id}")
def update_faculty_constraint(
    faculty_id: str,
    payload: FacultyConstraintUpdate,
    current_user: User = Depends(require_roles(*(EXEC_ROLES | {"hod"}))),
    db: Session = Depends(get_db),
):
    fac = db.get(Faculty, faculty_id)
    if not fac:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Faculty not found")
    if payload.min_weekly_hours > payload.max_weekly_hours:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="minWeeklyHours cannot exceed maxWeeklyHours")

    row = db.get(FacultyConstraint, faculty_id)
    if not row:
        row = FacultyConstraint(faculty_id=faculty_id)
        db.add(row)
    row.max_weekly_hours = payload.max_weekly_hours
    row.min_weekly_hours = payload.min_weekly_hours
    row.preferred_subjects = payload.preferred_subjects
    row.unavailable_slots = payload.unavailable_slots
    log_audit(db, current_user, "Faculty Constraint Updated", "Workload Optimization", faculty_id)
    db.commit()
    return {"facultyId": faculty_id, "maxWeeklyHours": row.max_weekly_hours, "minWeeklyHours": row.min_weekly_hours, "preferredSubjects": row.preferred_subjects, "unavailableSlots": row.unavailable_slots}


@router.post("/workload/optimize")
def run_workload_optimization(
    payload: WorkloadOptimizeRequest,
    current_user: User = Depends(require_roles(*(EXEC_ROLES | {"hod"}))),
    db: Session = Depends(get_db),
):
    clean_sections = [s.strip() for s in payload.sections if s.strip()]
    if not clean_sections:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="At least one valid section code is required")
    result = optimize_faculty_workload(
        db=db,
        department_code=payload.department_code,
        sections=clean_sections,
        semester=payload.semester,
        save_run=payload.save_run,
    )
    if payload.save_run and result.get("status") != "INFEASIBLE":
        log_audit(db, current_user, "Workload Optimized", "Workload Optimization", payload.department_code.upper())
        db.commit()
    return result


# --- 2. CSP Automated Timetable Generation ---


@router.get("/timetable/rooms")
def list_campus_rooms(
    current_user: User = Depends(require_roles(*ACADEMIC_STAFF_ROLES)),
    db: Session = Depends(get_db),
):
    rooms = db.scalars(select(CampusRoom).order_by(CampusRoom.code)).all()
    return [
        {"code": r.code, "name": r.name, "roomType": r.room_type, "capacity": r.capacity, "departmentCode": r.department_code}
        for r in rooms
    ]


@router.post("/timetable/generate")
def generate_timetable(
    payload: TimetableGenerateRequest,
    current_user: User = Depends(require_roles(*(EXEC_ROLES | {"hod"}))),
    db: Session = Depends(get_db),
):
    courses_list = [c.model_dump(by_alias=True) for c in payload.courses] if payload.courses else None
    result = generate_csp_timetable(
        db=db,
        department_code=payload.department_code,
        year=payload.year,
        semester=payload.semester,
        section=payload.section,
        courses_input=courses_list,
        student_count=payload.student_count,
        save_to_db=payload.save_to_db,
    )
    if payload.save_to_db and result.get("status") != "INFEASIBLE":
        log_audit(db, current_user, "CSP Timetable Generated", "Timetable", f"{payload.department_code.upper()}-S{payload.semester}-{payload.section.upper()}")
        db.commit()
    return result


# --- 3. Course Outcome (CO) & PO Attainment Analysis ---


@router.get("/co-attainment/subjects")
def list_co_subjects(
    current_user: User = Depends(require_roles(*ACADEMIC_STAFF_ROLES)),
    db: Session = Depends(get_db),
):
    cos = db.scalars(select(CourseOutcome).order_by(CourseOutcome.subject_code, CourseOutcome.co_code)).all()
    subjects = {s.code: s for s in db.scalars(select(Subject)).all()}
    grouped: dict[str, dict] = {}
    for co in cos:
        s = subjects.get(co.subject_code)
        b = grouped.setdefault(co.subject_code, {
            "subjectCode": co.subject_code,
            "subjectName": s.name if s else co.subject_code,
            "departmentCode": s.department_code if s else "",
            "outcomes": [],
        })
        b["outcomes"].append({
            "id": co.id,
            "coCode": co.co_code,
            "description": co.description,
            "bloomLevel": co.bloom_level,
            "targetThresholdPct": co.target_threshold_pct,
            "poMappings": co.po_mappings,
        })
    return list(grouped.values())


@router.post("/co-attainment/outcomes", status_code=status.HTTP_201_CREATED)
def upsert_course_outcome(
    payload: CourseOutcomeUpsert,
    current_user: User = Depends(require_roles(*ACADEMIC_STAFF_ROLES)),
    db: Session = Depends(get_db),
):
    subj_code = payload.subject_code.upper()
    if not db.get(Subject, subj_code):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Subject not found")
    co_id = f"{subj_code}-{payload.co_code}"
    row = db.get(CourseOutcome, co_id)
    if not row:
        row = CourseOutcome(id=co_id, subject_code=subj_code, co_code=payload.co_code, description=payload.description)
        db.add(row)
    row.description = payload.description
    row.bloom_level = payload.bloom_level
    row.target_threshold_pct = payload.target_threshold_pct
    row.target_student_pct = payload.target_student_pct
    row.po_mappings = payload.po_mappings
    db.commit()
    return {"id": row.id, "subjectCode": row.subject_code, "coCode": row.co_code, "description": row.description}


@router.post("/co-attainment/mappings", status_code=status.HTTP_201_CREATED)
def create_co_mapping_and_scores(
    payload: CoMappingCreate,
    current_user: User = Depends(require_roles(*ACADEMIC_STAFF_ROLES)),
    db: Session = Depends(get_db),
):
    subj_code = payload.subject_code.upper()
    if not db.get(Subject, subj_code):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Subject not found")

    mapping = CoAssessmentMapping(
        subject_code=subj_code,
        assessment_name=payload.assessment_name,
        assessment_type=payload.assessment_type,
        question_no=payload.question_no,
        co_code=payload.co_code.upper(),
        max_marks=payload.max_marks,
    )
    db.add(mapping)
    db.flush()

    for sc in payload.scores:
        if sc.obtained_marks > payload.max_marks:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Score {sc.obtained_marks} exceeds max marks {payload.max_marks}")
        db.add(CoStudentScore(
            mapping_id=mapping.id,
            student_reg_no=sc.student_reg_no.upper(),
            obtained_marks=sc.obtained_marks,
        ))
    db.commit()
    return {"mappingId": mapping.id, "scoresRecorded": len(payload.scores)}


@router.post("/co-attainment/analyze")
def analyze_co_attainment(
    payload: CoAnalyzeRequest,
    current_user: User = Depends(require_roles(*ACADEMIC_STAFF_ROLES)),
    db: Session = Depends(get_db),
):
    if abs((payload.direct_weight + payload.indirect_weight) - 1.0) > 0.01:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="directWeight + indirectWeight must equal 1.0")
    if abs((payload.internal_weight + payload.external_weight) - 1.0) > 0.01:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="internalWeight + externalWeight must equal 1.0")
    if not (payload.level1_cutoff <= payload.level2_cutoff <= payload.level3_cutoff):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Level cutoffs must satisfy level1Cutoff <= level2Cutoff <= level3Cutoff")

    res = compute_co_attainment(
        db=db,
        subject_code=payload.subject_code,
        target_threshold_pct=payload.target_threshold_pct,
        direct_weight=payload.direct_weight,
        indirect_weight=payload.indirect_weight,
        internal_weight=payload.internal_weight,
        external_weight=payload.external_weight,
        indirect_attainment_pct=payload.indirect_attainment_pct,
        level1_cutoff=payload.level1_cutoff,
        level2_cutoff=payload.level2_cutoff,
        level3_cutoff=payload.level3_cutoff,
        save_snapshot=True,
    )
    if "error" in res:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=res["error"])
    return res


# --- 4. Predictive ML (Academic Performance & Attendance Shortage) ---


@router.get("/predictions/student/{reg_no}")
def get_student_prediction(
    reg_no: str,
    conducted_classes: int | None = Query(default=None, ge=1, le=200),
    remaining_classes: int | None = Query(default=None, ge=0, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    ensure_student_access(current_user, reg_no)
    if current_user.role not in (ACADEMIC_STAFF_ROLES | {"student", "parent"}):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to view predictions")
    if (conducted_classes is not None or remaining_classes is not None) and current_user.role not in ACADEMIC_STAFF_ROLES:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only authorized academic staff may override conducted or remaining class counts",
        )
    student = db.get(Student, reg_no.upper())
    if not student:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student not found")
    return predict_for_student(db, student, conducted_classes=conducted_classes, remaining_classes=remaining_classes, save_snapshot=True)


@router.get("/predictions/cohort")
def get_cohort_predictions(
    department_code: str | None = Query(default=None, alias="departmentCode"),
    limit: int = Query(default=60, ge=1, le=200),
    current_user: User = Depends(require_roles(*ACADEMIC_STAFF_ROLES)),
    db: Session = Depends(get_db),
):
    return cohort_predictions(db, department_code=department_code, limit=limit)


# --- 5. Smart Library Book Recommendation ---


@router.get("/library/recommendations/{reg_no}")
def get_library_recommendations(
    reg_no: str,
    top_n: int = Query(default=6, ge=1, le=15),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    ensure_student_access(current_user, reg_no)
    if current_user.role not in (LIBRARY_STAFF_ROLES | ACADEMIC_STAFF_ROLES | {"student", "parent"}):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized")
    student = db.get(Student, reg_no.upper())
    if not student:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student not found")
    return recommend_books_for_student(db, student, top_n=top_n)
