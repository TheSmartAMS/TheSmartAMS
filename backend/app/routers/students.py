"""Student management & Smart ID card lifecycle router with strict RBAC."""

from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.deps import (
    ACADEMIC_STAFF_ROLES,
    EXEC_ROLES,
    FEE_STAFF_ROLES,
    HOSTEL_STAFF_ROLES,
    LIBRARY_STAFF_ROLES,
    PLACEMENT_STAFF_ROLES,
    TRANSPORT_STAFF_ROLES,
    ensure_student_access,
    get_current_user,
    log_audit,
    require_roles,
)
from app.core.security import sign_qr_token
from app.db.session import get_db
from app.models.entities import Department, FeeAccount, Student, User
from app.schemas.schemas import StudentCreate, StudentOut, StudentUpdate

router = APIRouter(prefix="/api/v1/students", tags=["Students"])

STUDENT_DIRECTORY_ROLES = (
    ACADEMIC_STAFF_ROLES
    | PLACEMENT_STAFF_ROLES
    | LIBRARY_STAFF_ROLES
    | HOSTEL_STAFF_ROLES
    | TRANSPORT_STAFF_ROLES
    | FEE_STAFF_ROLES
    | {"security"}
)


@router.get("", response_model=list[StudentOut])
def list_students(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.role in {"student", "parent"}:
        if not current_user.linked_student_reg_no:
            return []
        student = db.get(Student, current_user.linked_student_reg_no)
        return [StudentOut.model_validate(student)] if student else []

    if current_user.role not in STUDENT_DIRECTORY_ROLES:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to list students")

    students = db.scalars(select(Student).order_by(Student.id)).all()
    return [StudentOut.model_validate(s) for s in students]


@router.get("/{reg_no}", response_model=StudentOut)
def get_student(
    reg_no: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    ensure_student_access(current_user, reg_no)
    if current_user.role not in STUDENT_DIRECTORY_ROLES and current_user.role not in {"student", "parent"}:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized")
    student = db.get(Student, reg_no.upper())
    if not student:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student not found")
    return StudentOut.model_validate(student)


@router.post("", response_model=StudentOut, status_code=status.HTTP_201_CREATED)
def create_student(
    payload: StudentCreate,
    current_user: User = Depends(require_roles(*(EXEC_ROLES | {"hod"}))),
    db: Session = Depends(get_db),
):
    dept = db.get(Department, payload.department_code.upper())
    if not dept:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Department not found")

    existing_in_dept = db.scalars(
        select(Student.register_no).where(Student.department_code == dept.code)
    ).all()
    seq = 1
    while f"TSAMS23{dept.code}{seq:03d}" in existing_in_dept:
        seq += 1
    reg_no = f"TSAMS23{dept.code}{seq:03d}"

    total_students = len(db.scalars(select(Student.id)).all())
    student = Student(
        id=f"STU{total_students + 1:04d}",
        register_no=reg_no,
        name=payload.name.strip(),
        department_code=dept.code,
        department_name=dept.full_name,
        batch=f"{payload.admission_year}-{payload.admission_year + 4}",
        admission_year=payload.admission_year,
        year=payload.year,
        semester=payload.semester,
        section=payload.section,
        cgpa=payload.cgpa,
        attendance=payload.attendance,
        arrear_count=payload.arrear_count,
        status="active",
        email=payload.email or f"{reg_no.lower()}@smartams.edu.in",
        phone=payload.phone,
        blood_group="O+",
        gender="Male",
        dob="2002-01-01",
        address="Salem, Tamil Nadu",
        parent_name="Parent",
        parent_phone="+919800000000",
        guardian_relation="Father",
        photo_color="#3366ff",
        placement_status="not_placed",
        tenth_marks=80.0,
        twelfth_marks=80.0,
        skills=[],
        certifications=[],
        projects=[],
        internships=[],
        achievements=[],
        semester_results=[],
        card_token=sign_qr_token(reg_no),
        card_active=True,
        readiness_score={"academics": round(payload.cgpa * 3), "technical": 10, "aptitude": 8, "communication": 8, "projects": 0, "internships": 0, "training": 2},
    )
    db.add(student)
    db.add(FeeAccount(
        student_reg_no=reg_no,
        student_name=student.name,
        department_code=dept.code,
    ))
    log_audit(db, current_user, "Student Created", "Students", reg_no)
    db.commit()
    db.refresh(student)
    return StudentOut.model_validate(student)


@router.patch("/{reg_no}", response_model=StudentOut)
def update_student(
    reg_no: str,
    payload: StudentUpdate,
    current_user: User = Depends(require_roles(*(EXEC_ROLES | {"hod"}))),
    db: Session = Depends(get_db),
):
    student = db.get(Student, reg_no.upper())
    if not student:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student not found")

    updates = payload.model_dump(exclude_unset=True)
    for field, value in updates.items():
        setattr(student, field, value)

    if "name" in updates:
        fee_acct = db.get(FeeAccount, student.register_no)
        if fee_acct:
            fee_acct.student_name = student.name

    log_audit(db, current_user, "Student Updated", "Students", student.register_no)
    db.commit()
    db.refresh(student)
    return StudentOut.model_validate(student)


@router.post("/{reg_no}/card/deactivate", response_model=StudentOut)
def deactivate_card(
    reg_no: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.role == "student":
        ensure_student_access(current_user, reg_no)
    elif current_user.role not in EXEC_ROLES:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to deactivate card")

    student = db.get(Student, reg_no.upper())
    if not student:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student not found")

    student.card_active = False
    log_audit(db, current_user, "Smart ID Deactivated", "Smart ID", student.register_no)
    db.commit()
    db.refresh(student)
    return StudentOut.model_validate(student)


@router.post("/{reg_no}/card/replace", response_model=StudentOut)
def replace_card(
    reg_no: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.role == "student":
        ensure_student_access(current_user, reg_no)
    elif current_user.role not in EXEC_ROLES:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to replace card")

    student = db.get(Student, reg_no.upper())
    if not student:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student not found")

    student.card_token = sign_qr_token(student.register_no)
    student.card_active = True
    log_audit(db, current_user, "Smart ID Replaced", "Smart ID", student.register_no)
    db.commit()
    db.refresh(student)
    return StudentOut.model_validate(student)
