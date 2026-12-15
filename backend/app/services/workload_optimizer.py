"""Algorithm 4: Faculty Workload Optimization using OR-Tools CP-SAT."""

from datetime import datetime, timezone
import math
import time
import uuid
from ortools.sat.python import cp_model
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.entities import Faculty, FacultyConstraint, Subject, WorkloadAllocation


def _affinity_score(fac: Faculty, constraint: FacultyConstraint | None, subj: Subject) -> int:
    """Compute integer affinity (1..3) between a faculty member and a subject."""
    preferred = set(constraint.preferred_subjects if constraint else []) | set(fac.subjects or [])
    if subj.code in preferred:
        return 3
    spec_words = {w.lower() for w in fac.specialization.split() if len(w) > 2}
    subj_words = {w.lower() for w in subj.name.split() if len(w) > 2}
    if spec_words & subj_words:
        return 2
    return 1


def optimize_faculty_workload(
    db: Session,
    department_code: str,
    sections: list[str] | None = None,
    semester: int | None = None,
    save_run: bool = True,
) -> dict:
    start_ts = time.perf_counter()
    dept = department_code.upper()
    target_sections = [s.strip().upper() for s in (sections or ["A", "B"]) if s.strip()]

    faculty_rows = list(db.scalars(select(Faculty).where(Faculty.department_code == dept).order_by(Faculty.id)).all())
    if not faculty_rows:
        return {
            "status": "INFEASIBLE",
            "departmentCode": dept,
            "diagnostics": [f"No faculty members found in department {dept}."],
            "allocations": [],
            "facultySummary": [],
            "metrics": {},
        }

    subj_query = select(Subject).where(Subject.department_code == dept)
    if semester is not None:
        subj_query = subj_query.where(Subject.semester == semester)
    subject_rows = list(db.scalars(subj_query.order_by(Subject.semester, Subject.code)).all())
    if not subject_rows:
        return {
            "status": "INFEASIBLE",
            "departmentCode": dept,
            "diagnostics": [f"No subjects found for department {dept}" + (f" semester {semester}" if semester else "") + "."],
            "allocations": [],
            "facultySummary": [],
            "metrics": {},
        }

    constraints_map = {
        c.faculty_id: c
        for c in db.scalars(select(FacultyConstraint).where(FacultyConstraint.faculty_id.in_([f.id for f in faculty_rows]))).all()
    }

    # Build course-section offerings: weekly hours = subject.credits (minimum 3h, lab subjects flagged)
    offerings: list[dict] = []
    for subj in subject_rows:
        is_lab = "lab" in subj.name.lower() or "programming" in subj.name.lower()
        hours = max(3, min(6, subj.credits))
        for sec in target_sections:
            offerings.append({
                "subject": subj,
                "section": sec,
                "weekly_hours": hours,
                "is_lab": is_lab,
            })

    total_required_hours = sum(o["weekly_hours"] for o in offerings)
    faculty_caps: list[int] = []
    faculty_mins: list[int] = []
    for f in faculty_rows:
        c = constraints_map.get(f.id)
        avail_slots = 48 - len(c.unavailable_slots if c else [])
        cap = min(c.max_weekly_hours if c else 16, avail_slots)
        faculty_caps.append(max(0, cap))
        faculty_mins.append(min(cap, c.min_weekly_hours if c else 4))

    total_capacity = sum(faculty_caps)
    if total_required_hours > total_capacity:
        return {
            "status": "INFEASIBLE",
            "departmentCode": dept,
            "diagnostics": [
                f"Total required teaching hours ({total_required_hours}h across {len(offerings)} offerings) exceed total department faculty capacity ({total_capacity}h across {len(faculty_rows)} faculty).",
                "Reduce sections/subjects or increase faculty availability / capacity.",
            ],
            "allocations": [],
            "facultySummary": [],
            "metrics": {
                "totalRequiredHours": total_required_hours,
                "totalCapacityHours": total_capacity,
                "solverTimeMs": round((time.perf_counter() - start_ts) * 1000, 2),
            },
        }

    model = cp_model.CpModel()
    num_f = len(faculty_rows)
    num_o = len(offerings)

    x = {(fi, oi): model.NewBoolVar(f"x_{fi}_{oi}") for fi in range(num_f) for oi in range(num_o)}

    # Hard constraint 1: Each offering assigned to exactly 1 faculty
    for oi in range(num_o):
        model.Add(sum(x[fi, oi] for fi in range(num_f)) == 1)

    # Hard constraint 2: Prevent faculty workload overload
    load_vars = []
    for fi in range(num_f):
        load = model.NewIntVar(0, faculty_caps[fi], f"load_{fi}")
        model.Add(load == sum(offerings[oi]["weekly_hours"] * x[fi, oi] for oi in range(num_o)))
        load_vars.append(load)

    max_load = model.NewIntVar(0, max(faculty_caps) if faculty_caps else 0, "max_load")
    min_load = model.NewIntVar(0, max(faculty_caps) if faculty_caps else 0, "min_load")
    model.AddMaxEquality(max_load, load_vars)
    model.AddMinEquality(min_load, load_vars)

    # Soft constraint: underload penalty below min_weekly_hours
    underload_penalties = []
    for fi in range(num_f):
        shortfall = model.NewIntVar(0, faculty_mins[fi], f"under_{fi}")
        model.Add(shortfall >= faculty_mins[fi] - load_vars[fi])
        underload_penalties.append(shortfall)

    # Objective: Maximize specialization affinity and minimize workload imbalance & underload
    affinity_terms = []
    for fi, f in enumerate(faculty_rows):
        c = constraints_map.get(f.id)
        for oi, off in enumerate(offerings):
            aff = _affinity_score(f, c, off["subject"])
            affinity_terms.append(aff * 10 * x[fi, oi])

    spread = model.NewIntVar(0, max(faculty_caps) if faculty_caps else 0, "spread")
    model.Add(spread == max_load - min_load)

    model.Maximize(sum(affinity_terms) - 25 * spread - 8 * sum(underload_penalties))

    solver = cp_model.CpSolver()
    solver.parameters.max_time_in_seconds = 10.0
    status_code = solver.Solve(model)

    if status_code not in (cp_model.OPTIMAL, cp_model.FEASIBLE):
        return {
            "status": "INFEASIBLE",
            "departmentCode": dept,
            "diagnostics": [
                "CP-SAT solver could not satisfy all workload constraints simultaneously.",
                f"Required hours: {total_required_hours}h, Available capacity: {total_capacity}h.",
            ],
            "allocations": [],
            "facultySummary": [],
            "metrics": {
                "totalRequiredHours": total_required_hours,
                "totalCapacityHours": total_capacity,
                "solverTimeMs": round((time.perf_counter() - start_ts) * 1000, 2),
            },
        }

    run_id = f"WL-{uuid.uuid4().hex[:8].upper()}"
    now_iso = datetime.now(timezone.utc).isoformat()
    allocations: list[dict] = []
    faculty_loads = [0] * num_f
    total_aff = 0

    for oi, off in enumerate(offerings):
        for fi, f in enumerate(faculty_rows):
            if solver.BooleanValue(x[fi, oi]):
                c = constraints_map.get(f.id)
                aff = _affinity_score(f, c, off["subject"])
                total_aff += aff
                faculty_loads[fi] += off["weekly_hours"]
                row = {
                    "facultyId": f.id,
                    "facultyName": f.name,
                    "designation": f.designation,
                    "subjectCode": off["subject"].code,
                    "subjectName": off["subject"].name,
                    "semester": off["subject"].semester,
                    "section": off["section"],
                    "weeklyHours": off["weekly_hours"],
                    "isLab": off["is_lab"],
                    "affinityScore": aff,
                }
                allocations.append(row)
                if save_run:
                    db.add(WorkloadAllocation(
                        run_id=run_id,
                        department_code=dept,
                        faculty_id=f.id,
                        faculty_name=f.name,
                        subject_code=off["subject"].code,
                        subject_name=off["subject"].name,
                        section=off["section"],
                        weekly_hours=off["weekly_hours"],
                        is_lab=off["is_lab"],
                        affinity_score=float(aff),
                        created_at=now_iso,
                    ))
                break

    if save_run:
        db.commit()

    faculty_summary = []
    for fi, f in enumerate(faculty_rows):
        assigned_h = faculty_loads[fi]
        cap_h = faculty_caps[fi]
        c = constraints_map.get(f.id)
        faculty_summary.append({
            "facultyId": f.id,
            "facultyName": f.name,
            "designation": f.designation,
            "specialization": f.specialization,
            "assignedHours": assigned_h,
            "maxHours": cap_h,
            "minHours": faculty_mins[fi],
            "utilizationPct": round((assigned_h / cap_h) * 100, 1) if cap_h else 0.0,
            "overloaded": assigned_h > cap_h,
            "unavailableSlots": list(c.unavailable_slots if c else []),
            "coursesCount": sum(1 for a in allocations if a["facultyId"] == f.id),
        })

    avg_h = sum(faculty_loads) / num_f
    std_dev = math.sqrt(sum((h - avg_h) ** 2 for h in faculty_loads) / num_f)

    return {
        "status": "OPTIMAL" if status_code == cp_model.OPTIMAL else "FEASIBLE",
        "runId": run_id,
        "departmentCode": dept,
        "sections": target_sections,
        "allocations": allocations,
        "facultySummary": faculty_summary,
        "diagnostics": [],
        "metrics": {
            "totalOfferings": num_o,
            "totalAssignedHours": total_required_hours,
            "totalCapacityHours": total_capacity,
            "minHours": min(faculty_loads),
            "maxHours": max(faculty_loads),
            "avgHours": round(avg_h, 2),
            "workloadStdDev": round(std_dev, 2),
            "overloadedCount": sum(1 for s in faculty_summary if s["overloaded"]),
            "avgAffinityScore": round(total_aff / num_o, 2) if num_o else 0.0,
            "solverTimeMs": round((time.perf_counter() - start_ts) * 1000, 2),
        },
    }
