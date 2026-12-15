"""Analytics & Centralized Reports Router (Excel, PDF, CSV) with strict role and department RBAC."""

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy.orm import Session

from app.core.deps import (
    ACADEMIC_STAFF_ROLES,
    EXEC_ROLES,
    FEE_STAFF_ROLES,
    get_current_user,
    log_audit,
    require_roles,
)
from app.db.session import get_db
from app.models.entities import User
from app.services.analytics import (
    build_dashboard_summary,
    get_academic_analytics,
    get_attendance_analytics,
    get_co_and_exam_analytics,
    get_fee_analytics,
    get_workload_analytics,
    resolve_department_scope,
)
from app.services.report_exporter import export_report_bytes

router = APIRouter(prefix="/api/v1", tags=["Analytics & Reports"])

VALID_REPORT_TYPES = {
    "attendance_shortage": {
        "id": "attendance_shortage",
        "title": "Attendance Shortage Report",
        "description": "Students below configured institutional attendance threshold with deficit metrics.",
        "roles": EXEC_ROLES | {"hod"},
    },
    "academic_performance": {
        "id": "academic_performance",
        "title": "Academic Performance Report",
        "description": "CGPA, arrear status, and latest examination outcomes by student and department.",
        "roles": EXEC_ROLES | {"hod"},
    },
    "faculty_workload": {
        "id": "faculty_workload",
        "title": "Faculty Workload Analytics",
        "description": "Scheduled timetable hours, saved CP-SAT optimization hours, and capacity utilization.",
        "roles": EXEC_ROLES | {"hod"},
    },
    "co_attainment": {
        "id": "co_attainment",
        "title": "Examination & CO Attainment Report",
        "description": "Course Outcome direct/indirect attainment levels and scheduled exam summary.",
        "roles": EXEC_ROLES | {"hod"},
    },
    "fee_reconciliation": {
        "id": "fee_reconciliation",
        "title": "Fee Reconciliation Report",
        "description": "Student fee accounts, billed vs collected totals, and pending dues.",
        "roles": EXEC_ROLES | {"hod", "accountant"},
    },
    "institutional_summary": {
        "id": "institutional_summary",
        "title": "Department Comparison Summary",
        "description": "Department-wise students, faculty, average CGPA, attendance %, pass %, and placements.",
        "roles": EXEC_ROLES | {"hod"},
    },
}


@router.get("/analytics/dashboard")
def get_role_dashboard(
    department_code: str | None = Query(default=None, alias="departmentCode"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return build_dashboard_summary(db, current_user, department_code=department_code)


@router.get("/analytics/academics")
def get_academics_analytics_endpoint(
    department_code: str | None = Query(default=None, alias="departmentCode"),
    semester: int | None = Query(default=None, ge=1, le=8),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, alias="pageSize", ge=1, le=200),
    current_user: User = Depends(require_roles(*ACADEMIC_STAFF_ROLES)),
    db: Session = Depends(get_db),
):
    dept_scope = resolve_department_scope(current_user, department_code)
    return get_academic_analytics(db, department_code=dept_scope, semester=semester, page=page, page_size=page_size)


@router.get("/analytics/attendance")
def get_attendance_analytics_endpoint(
    department_code: str | None = Query(default=None, alias="departmentCode"),
    semester: int | None = Query(default=None, ge=1, le=8),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, alias="pageSize", ge=1, le=200),
    current_user: User = Depends(require_roles(*ACADEMIC_STAFF_ROLES)),
    db: Session = Depends(get_db),
):
    dept_scope = resolve_department_scope(current_user, department_code)
    return get_attendance_analytics(db, department_code=dept_scope, semester=semester, page=page, page_size=page_size)


@router.get("/analytics/workload")
def get_workload_analytics_endpoint(
    department_code: str | None = Query(default=None, alias="departmentCode"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, alias="pageSize", ge=1, le=200),
    current_user: User = Depends(require_roles(*(EXEC_ROLES | {"hod"}))),
    db: Session = Depends(get_db),
):
    dept_scope = resolve_department_scope(current_user, department_code)
    return get_workload_analytics(db, department_code=dept_scope, page=page, page_size=page_size)


@router.get("/analytics/co-attainment")
def get_co_analytics_endpoint(
    department_code: str | None = Query(default=None, alias="departmentCode"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, alias="pageSize", ge=1, le=200),
    current_user: User = Depends(require_roles(*ACADEMIC_STAFF_ROLES)),
    db: Session = Depends(get_db),
):
    dept_scope = resolve_department_scope(current_user, department_code)
    return get_co_and_exam_analytics(db, department_code=dept_scope, page=page, page_size=page_size)


@router.get("/analytics/fees")
def get_fee_analytics_endpoint(
    department_code: str | None = Query(default=None, alias="departmentCode"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, alias="pageSize", ge=1, le=200),
    current_user: User = Depends(require_roles(*FEE_STAFF_ROLES)),
    db: Session = Depends(get_db),
):
    dept = department_code.strip().upper() if department_code and department_code.strip() else None
    return get_fee_analytics(db, department_code=dept, page=page, page_size=page_size)


@router.get("/reports/catalog")
def list_report_catalog(
    current_user: User = Depends(require_roles(*(EXEC_ROLES | {"hod", "accountant"}))),
):
    return [
        {"id": meta["id"], "title": meta["title"], "description": meta["description"]}
        for meta in VALID_REPORT_TYPES.values()
        if current_user.role in meta["roles"]
    ]


@router.get("/reports/export")
def export_institutional_report(
    report_type: str = Query(alias="reportType"),
    fmt: str = Query(default="xlsx", alias="format", pattern="^(xlsx|pdf|csv)$"),
    department_code: str | None = Query(default=None, alias="departmentCode"),
    semester: int | None = Query(default=None, ge=1, le=8),
    current_user: User = Depends(require_roles(*(EXEC_ROLES | {"hod", "accountant"}))),
    db: Session = Depends(get_db),
):
    meta = VALID_REPORT_TYPES.get(report_type)
    if not meta:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Unknown reportType '{report_type}'")
    if current_user.role not in meta["roles"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Role '{current_user.role}' is not authorized to export '{report_type}'",
        )

    if current_user.role == "hod":
        dept_scope = resolve_department_scope(current_user, department_code)
    else:
        dept_scope = department_code.strip().upper() if department_code and department_code.strip() else None

    content, media_type, filename = export_report_bytes(
        db=db,
        report_type=report_type,
        fmt=fmt,
        department_code=dept_scope,
        semester=semester,
    )
    log_audit(db, current_user, f"Exported {report_type} ({fmt.upper()})", "Reports", f"scope={dept_scope or 'ALL'}")
    db.commit()

    return Response(
        content=content,
        media_type=media_type,
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
