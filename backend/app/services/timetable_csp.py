"""Algorithm 3: CSP Automated Timetable Generation using OR-Tools CP-SAT."""

import time
from ortools.sat.python import cp_model
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.entities import CampusRoom, Faculty, FacultyConstraint, Student, Subject, TimetableSlot

DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
PERIOD_TIMES = [
    (1, "09:00 - 09:50"),
    (2, "09:50 - 10:40"),
    (3, "10:40 - 11:30"),
    (4, "11:30 - 12:20"),
    (5, "01:00 - 01:50"),
    (6, "01:50 - 02:40"),
    (7, "02:40 - 03:30"),
    (8, "03:30 - 04:20"),
]


def _default_courses_for_class(db: Session, dept: str, semester: int) -> list[dict]:
    """Build course timetable requirements from department subjects and faculty."""
    subjs = list(db.scalars(select(Subject).where(Subject.department_code == dept)).all())
    if not subjs:
        subjs = list(db.scalars(select(Subject).where(Subject.department_code == "CSE")).all())
    sem_subjs = [s for s in subjs if s.semester == semester] or subjs[:5]

    facs = list(db.scalars(select(Faculty).where(Faculty.department_code == dept).order_by(Faculty.id)).all())
    if not facs:
        facs = list(db.scalars(select(Faculty).order_by(Faculty.id)).all())

    courses = []
    for idx, s in enumerate(sem_subjs[:6]):
        assigned_fac = next((f for f in facs if s.code in (f.subjects or [])), facs[idx % len(facs)])
        is_lab = "lab" in s.name.lower()
        courses.append({
            "subjectCode": s.code,
            "subjectName": s.name,
            "facultyName": assigned_fac.name,
            "weeklyHours": max(3, min(5, s.credits)),
            "isLab": is_lab,
            "roomType": "lab" if is_lab else "classroom",
        })
    return courses


def generate_csp_timetable(
    db: Session,
    department_code: str,
    year: int,
    semester: int,
    section: str,
    courses_input: list[dict] | None = None,
    student_count: int | None = None,
    save_to_db: bool = True,
) -> dict:
    start_ts = time.perf_counter()
    dept = department_code.upper()
    sec = section.upper()

    courses = courses_input if courses_input else _default_courses_for_class(db, dept, semester)
    if not courses:
        return {
            "status": "INFEASIBLE",
            "conflicts": ["No subjects available to schedule for this class."],
            "slots": [],
            "metrics": {},
        }

    # Estimate student count if not explicitly supplied
    if student_count is None:
        enrolled = len(db.scalars(
            select(Student.register_no).where(
                Student.department_code == dept,
                Student.section == sec,
            )
        ).all())
        student_count = max(30, enrolled)

    rooms = list(db.scalars(select(CampusRoom).order_by(CampusRoom.code)).all())
    if not rooms:
        return {
            "status": "INFEASIBLE",
            "conflicts": ["No campus rooms configured in database."],
            "slots": [],
            "metrics": {},
        }

    # Pre-check total weekly hours <= 48 and consecutive lab block parity
    total_hours = sum(int(c["weeklyHours"]) for c in courses)
    conflicts: list[str] = []
    if total_hours > 48:
        conflicts.append(f"Total required weekly hours ({total_hours}) exceed maximum weekly periods (48).")
    for c in courses:
        req_h = int(c["weeklyHours"])
        if c.get("isLab") and req_h >= 2 and req_h % 2 != 0:
            conflicts.append(
                f"Lab course {c['subjectCode']} ({c['subjectName']}) requests {req_h} weekly hours; consecutive 2-period lab blocks require an even number of hours (e.g., 2, 4, or 6)."
            )

    # Check room eligibility for each course
    eligible_rooms_per_course: list[list[int]] = []
    for c in courses:
        req_type = c.get("roomType") or ("lab" if c.get("isLab") else "classroom")
        allowed_types = {req_type} if req_type == "lab" else {"classroom", "seminar_hall"}
        valid_r = [
            ri for ri, r in enumerate(rooms)
            if r.room_type in allowed_types and r.capacity >= student_count
        ]
        if not valid_r:
            conflicts.append(
                f"No {req_type} room with capacity >= {student_count} available for {c['subjectCode']} ({c['subjectName']})."
            )
        eligible_rooms_per_course.append(valid_r)

    # Load existing timetable slots from OTHER classes to prevent institutional faculty/room clashes
    existing_other_slots = [
        s for s in db.scalars(select(TimetableSlot)).all()
        if not (s.department_code == dept and s.year == year and s.semester == semester and s.section == sec)
    ]
    busy_faculty_slots: set[tuple[str, str, int]] = {(s.faculty, s.day, s.period) for s in existing_other_slots}
    busy_room_slots: set[tuple[str, str, int]] = {(s.room, s.day, s.period) for s in existing_other_slots}

    # Load faculty unavailable slots
    faculty_by_name = {f.name: f for f in db.scalars(select(Faculty)).all()}
    constraints_by_fid = {c.faculty_id: c for c in db.scalars(select(FacultyConstraint)).all()}
    unavail_by_faculty_name: dict[str, set[tuple[str, int]]] = {}
    for fname, fobj in faculty_by_name.items():
        cobj = constraints_by_fid.get(fobj.id)
        parsed: set[tuple[str, int]] = set()
        for entry in (cobj.unavailable_slots if cobj else []):
            if ":" in entry:
                d_str, p_str = entry.split(":", 1)
                if p_str.isdigit():
                    parsed.add((d_str, int(p_str)))
        unavail_by_faculty_name[fname] = parsed

    # Pre-check faculty available slots vs requested hours across courses
    hours_by_faculty: dict[str, int] = {}
    for c in courses:
        hours_by_faculty[c["facultyName"]] = hours_by_faculty.get(c["facultyName"], 0) + int(c["weeklyHours"])

    for fname, req_h in hours_by_faculty.items():
        blocked = len({(d, p) for (fn, d, p) in busy_faculty_slots if fn == fname} | unavail_by_faculty_name.get(fname, set()))
        free_slots = 48 - blocked
        if req_h > free_slots:
            conflicts.append(
                f"Faculty '{fname}' needs {req_h} periods/week, but only {free_slots} non-clashing/available periods remain ({blocked} blocked)."
            )

    if conflicts:
        return {
            "status": "INFEASIBLE",
            "conflicts": conflicts,
            "slots": [],
            "metrics": {
                "totalRequestedHours": total_hours,
                "studentCount": student_count,
                "solverTimeMs": round((time.perf_counter() - start_ts) * 1000, 2),
            },
        }

    # Build CP-SAT model
    model = cp_model.CpModel()
    num_c = len(courses)
    num_d = len(DAYS)
    num_p = len(PERIOD_TIMES)
    num_r = len(rooms)

    # y[ci, di, pi, ri] = 1 iff course ci is scheduled on day di, period pi (0-based), room ri
    y: dict[tuple[int, int, int, int], cp_model.IntVar] = {}
    for ci, c in enumerate(courses):
        fname = c["facultyName"]
        unavail = unavail_by_faculty_name.get(fname, set())
        for di, day in enumerate(DAYS):
            for pi, (p_num, _ptime) in enumerate(PERIOD_TIMES):
                if (fname, day, p_num) in busy_faculty_slots or (day, p_num) in unavail:
                    continue
                for ri in eligible_rooms_per_course[ci]:
                    if (rooms[ri].code, day, p_num) in busy_room_slots:
                        continue
                    y[ci, di, pi, ri] = model.NewBoolVar(f"y_{ci}_{di}_{pi}_{ri}")

    # Hard 1: Exact weekly hours for each course
    for ci, c in enumerate(courses):
        vars_for_c = [v for (c2, _d, _p, _r), v in y.items() if c2 == ci]
        req_h = int(c["weeklyHours"])
        if len(vars_for_c) < req_h:
            conflicts.append(
                f"Course {c['subjectCode']} ({c['facultyName']}) has only {len(vars_for_c)} valid room/time combinations for {req_h} required hours."
            )
        else:
            model.Add(sum(vars_for_c) == req_h)

    if conflicts:
        return {
            "status": "INFEASIBLE",
            "conflicts": conflicts,
            "slots": [],
            "metrics": {"solverTimeMs": round((time.perf_counter() - start_ts) * 1000, 2)},
        }

    # Hard 2: At most 1 course per (day, period) for this student group
    for di in range(num_d):
        for pi in range(num_p):
            slot_vars = [v for (_c, d2, p2, _r), v in y.items() if d2 == di and p2 == pi]
            if slot_vars:
                model.Add(sum(slot_vars) <= 1)

    # Hard 3: Consecutive lab pairs on same day (never splitting P4->P5 lunch break) if isLab
    for ci, c in enumerate(courses):
        if c.get("isLab") and int(c["weeklyHours"]) >= 2:
            # Allow lab blocks only in valid 2-period pairs: (0,1), (2,3), (4,5), (6,7)
            day_pair_vars = []
            for di in range(num_d):
                for start_p in (0, 2, 4, 6):
                    for ri in eligible_rooms_per_course[ci]:
                        v1 = y.get((ci, di, start_p, ri))
                        v2 = y.get((ci, di, start_p + 1, ri))
                        if v1 is not None and v2 is not None:
                            pair_var = model.NewBoolVar(f"labpair_{ci}_{di}_{start_p}_{ri}")
                            model.Add(v1 >= pair_var)
                            model.Add(v2 >= pair_var)
                            model.Add(v1 == v2)
                            day_pair_vars.append(pair_var)
                        else:
                            if v1 is not None:
                                model.Add(v1 == 0)
                            if v2 is not None:
                                model.Add(v2 == 0)

    # Soft objective: discourage >1 period of same theory subject on the same day, prefer morning slots slightly
    penalties = []
    for ci, c in enumerate(courses):
        if not c.get("isLab"):
            for di in range(num_d):
                day_sum = sum(v for (c2, d2, _p, _r), v in y.items() if c2 == ci and d2 == di)
                excess = model.NewIntVar(0, num_p, f"rep_{ci}_{di}")
                model.Add(excess >= day_sum - 1)
                penalties.append(excess * 10)

    # Slight preference for earlier periods so schedule is compact
    time_cost = sum(pi * v for (_c, _d, pi, _r), v in y.items())
    model.Minimize(sum(penalties) + time_cost)

    solver = cp_model.CpSolver()
    solver.parameters.max_time_in_seconds = 10.0
    status_code = solver.Solve(model)

    if status_code not in (cp_model.OPTIMAL, cp_model.FEASIBLE):
        return {
            "status": "INFEASIBLE",
            "conflicts": [
                "No clash-free timetable exists satisfying all room capacity, lab-pair, faculty availability, and cross-class constraints.",
                f"Checked {num_c} courses ({total_hours}h) across {len(rooms)} rooms for student group size {student_count}.",
            ],
            "slots": [],
            "metrics": {
                "totalRequestedHours": total_hours,
                "studentCount": student_count,
                "solverTimeMs": round((time.perf_counter() - start_ts) * 1000, 2),
            },
        }

    generated_slots: list[dict] = []
    for (ci, di, pi, ri), var in y.items():
        if solver.BooleanValue(var):
            c = courses[ci]
            p_num, p_time = PERIOD_TIMES[pi]
            generated_slots.append({
                "day": DAYS[di],
                "period": p_num,
                "time": p_time,
                "subject": c["subjectName"],
                "subjectCode": c["subjectCode"],
                "faculty": c["facultyName"],
                "room": rooms[ri].code,
                "departmentCode": dept,
                "year": year,
                "semester": semester,
                "section": sec,
                "type": "laboratory" if c.get("isLab") else "regular",
            })

    day_order = {d: i for i, d in enumerate(DAYS)}
    generated_slots.sort(key=lambda s: (day_order[s["day"]], s["period"]))

    if save_to_db:
        old_slots = db.scalars(
            select(TimetableSlot).where(
                TimetableSlot.department_code == dept,
                TimetableSlot.year == year,
                TimetableSlot.semester == semester,
                TimetableSlot.section == sec,
            )
        ).all()
        for old in old_slots:
            db.delete(old)
        for s in generated_slots:
            db.add(TimetableSlot(
                day=s["day"],
                period=s["period"],
                time=s["time"],
                subject=s["subject"],
                subject_code=s["subjectCode"],
                faculty=s["faculty"],
                room=s["room"],
                department_code=dept,
                year=year,
                semester=semester,
                section=sec,
                type=s["type"],
            ))
        db.commit()

    return {
        "status": "OPTIMAL" if status_code == cp_model.OPTIMAL else "FEASIBLE",
        "conflicts": [],
        "slots": generated_slots,
        "metrics": {
            "totalScheduledSlots": len(generated_slots),
            "studentCount": student_count,
            "solverTimeMs": round((time.perf_counter() - start_ts) * 1000, 2),
        },
    }
