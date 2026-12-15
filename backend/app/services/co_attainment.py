"""Algorithm 5: Course Outcome (CO) & Program Outcome (PO) Attainment Analysis."""

from datetime import datetime, timezone
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.entities import (
    CoAssessmentMapping,
    CoAttainmentSnapshot,
    CoStudentScore,
    CourseOutcome,
    Subject,
)


def compute_co_attainment(
    db: Session,
    subject_code: str,
    target_threshold_pct: float | None = None,
    direct_weight: float = 0.8,
    indirect_weight: float = 0.2,
    internal_weight: float = 0.4,
    external_weight: float = 0.6,
    indirect_attainment_pct: float = 75.0,
    level1_cutoff: float = 50.0,
    level2_cutoff: float = 60.0,
    level3_cutoff: float = 70.0,
    save_snapshot: bool = True,
) -> dict:
    subj_code = subject_code.upper()
    subject = db.get(Subject, subj_code)
    if not subject:
        return {"error": f"Subject '{subj_code}' not found", "cos": [], "poAttainment": []}

    co_rows = list(db.scalars(
        select(CourseOutcome).where(CourseOutcome.subject_code == subj_code).order_by(CourseOutcome.co_code)
    ).all())
    if not co_rows:
        return {"error": f"No Course Outcomes defined for {subj_code}", "cos": [], "poAttainment": []}

    mappings = list(db.scalars(
        select(CoAssessmentMapping).where(CoAssessmentMapping.subject_code == subj_code)
    ).all())
    mapping_ids = [m.id for m in mappings]
    scores = list(db.scalars(
        select(CoStudentScore).where(CoStudentScore.mapping_id.in_(mapping_ids))
    ).all()) if mapping_ids else []

    scores_by_mapping: dict[int, list[CoStudentScore]] = {}
    for sc in scores:
        scores_by_mapping.setdefault(sc.mapping_id, []).append(sc)

    now_iso = datetime.now(timezone.utc).isoformat()
    co_results: list[dict] = []
    po_accum: dict[str, dict[str, float]] = {}

    for co in co_rows:
        threshold = target_threshold_pct if target_threshold_pct is not None else co.target_threshold_pct
        co_mappings = [m for m in mappings if m.co_code == co.co_code]

        # Aggregate per student across internal & external questions mapped to this CO
        student_buckets: dict[str, dict[str, float]] = {}
        for m in co_mappings:
            atype = "internal" if m.assessment_type in {"internal", "assignment"} else "external"
            for sc in scores_by_mapping.get(m.id, []):
                b = student_buckets.setdefault(sc.student_reg_no, {
                    "internal_obt": 0.0, "internal_max": 0.0,
                    "external_obt": 0.0, "external_max": 0.0,
                })
                b[f"{atype}_obt"] += sc.obtained_marks
                b[f"{atype}_max"] += m.max_marks

        total_students = len(student_buckets)
        above_internal = 0
        above_external = 0
        above_overall = 0

        for b in student_buckets.values():
            int_pct = (b["internal_obt"] / b["internal_max"] * 100.0) if b["internal_max"] > 0 else None
            ext_pct = (b["external_obt"] / b["external_max"] * 100.0) if b["external_max"] > 0 else None

            if int_pct is not None and int_pct >= threshold:
                above_internal += 1
            if ext_pct is not None and ext_pct >= threshold:
                above_external += 1

            if int_pct is not None and ext_pct is not None:
                weighted_pct = internal_weight * int_pct + external_weight * ext_pct
            elif int_pct is not None:
                weighted_pct = int_pct
            elif ext_pct is not None:
                weighted_pct = ext_pct
            else:
                weighted_pct = 0.0

            if weighted_pct >= threshold:
                above_overall += 1

        int_students = sum(1 for b in student_buckets.values() if b["internal_max"] > 0)
        ext_students = sum(1 for b in student_buckets.values() if b["external_max"] > 0)

        int_att_pct = (above_internal / int_students * 100.0) if int_students else None
        ext_att_pct = (above_external / ext_students * 100.0) if ext_students else None

        if int_att_pct is not None and ext_att_pct is not None:
            direct_pct = round(internal_weight * int_att_pct + external_weight * ext_att_pct, 2)
        elif int_att_pct is not None:
            direct_pct = round(int_att_pct, 2)
        elif ext_att_pct is not None:
            direct_pct = round(ext_att_pct, 2)
        else:
            direct_pct = 0.0

        final_pct = round(direct_weight * direct_pct + indirect_weight * indirect_attainment_pct, 2)
        if final_pct >= level3_cutoff:
            level = 3
        elif final_pct >= level2_cutoff:
            level = 2
        elif final_pct >= level1_cutoff:
            level = 1
        else:
            level = 0

        po_contrib = {}
        for po_code, corr in (co.po_mappings or {}).items():
            contrib_val = round((level * corr) / 3.0, 2)
            po_contrib[po_code] = contrib_val
            bucket = po_accum.setdefault(po_code, {"weighted_sum": 0.0, "corr_sum": 0.0})
            bucket["weighted_sum"] += (level * corr)
            bucket["corr_sum"] += corr

        if save_snapshot:
            snap_id = f"{subj_code}-{co.co_code}"
            existing = db.get(CoAttainmentSnapshot, snap_id)
            if existing:
                existing.target_threshold_pct = threshold
                existing.direct_attainment_pct = direct_pct
                existing.indirect_attainment_pct = indirect_attainment_pct
                existing.final_attainment_pct = final_pct
                existing.attainment_level = level
                existing.students_above_threshold = above_overall
                existing.total_students = total_students
                existing.po_contributions = po_contrib
                existing.computed_at = now_iso
            else:
                db.add(CoAttainmentSnapshot(
                    id=snap_id,
                    subject_code=subj_code,
                    department_code=subject.department_code,
                    co_code=co.co_code,
                    target_threshold_pct=threshold,
                    direct_attainment_pct=direct_pct,
                    indirect_attainment_pct=indirect_attainment_pct,
                    final_attainment_pct=final_pct,
                    attainment_level=level,
                    students_above_threshold=above_overall,
                    total_students=total_students,
                    po_contributions=po_contrib,
                    computed_at=now_iso,
                ))

        co_results.append({
            "coCode": co.co_code,
            "description": co.description,
            "bloomLevel": co.bloom_level,
            "targetThresholdPct": threshold,
            "studentsAboveThreshold": above_overall,
            "totalStudents": total_students,
            "directAttainmentPct": direct_pct,
            "indirectAttainmentPct": indirect_attainment_pct,
            "finalAttainmentPct": final_pct,
            "attainmentLevel": level,
            "targetMet": final_pct >= co.target_student_pct,
            "poMappings": co.po_mappings or {},
            "poContributions": po_contrib,
        })

    if save_snapshot:
        db.commit()

    po_attainment = [
        {
            "poCode": po,
            "attainmentLevel": round(v["weighted_sum"] / v["corr_sum"], 2) if v["corr_sum"] else 0.0,
            "attainmentPct": round(((v["weighted_sum"] / v["corr_sum"]) / 3.0) * 100.0, 1) if v["corr_sum"] else 0.0,
        }
        for po, v in sorted(po_accum.items(), key=lambda kv: int(kv[0][2:]) if kv[0][2:].isdigit() else 99)
    ]

    avg_final = round(sum(c["finalAttainmentPct"] for c in co_results) / len(co_results), 2) if co_results else 0.0
    return {
        "subjectCode": subj_code,
        "subjectName": subject.name,
        "departmentCode": subject.department_code,
        "config": {
            "targetThresholdPct": target_threshold_pct if target_threshold_pct is not None else co_rows[0].target_threshold_pct,
            "directWeight": direct_weight,
            "indirectWeight": indirect_weight,
            "internalWeight": internal_weight,
            "externalWeight": external_weight,
            "levelCutoffs": {"level1": level1_cutoff, "level2": level2_cutoff, "level3": level3_cutoff},
        },
        "cos": co_results,
        "poAttainment": po_attainment,
        "summary": {
            "avgAttainmentPct": avg_final,
            "cosMetTarget": sum(1 for c in co_results if c["targetMet"]),
            "totalCos": len(co_results),
            "computedAt": now_iso,
        },
    }
