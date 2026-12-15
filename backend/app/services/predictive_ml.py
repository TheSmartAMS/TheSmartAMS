"""Algorithms 1 & 2: Explainable Student Academic Performance & Attendance Shortage Prediction."""

from datetime import datetime, timezone
import math
import numpy as np
from sklearn.linear_model import LogisticRegression, Ridge
from sklearn.model_selection import cross_val_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.entities import AttendanceRecord, AttendanceSession, BookIssue, Student, StudentPredictionSnapshot

FEATURE_NAMES = [
    "current_cgpa",
    "gpa_trend",
    "attendance_pct",
    "arrear_count",
    "internal_avg_pct",
    "library_activity",
    "twelfth_marks",
]


def _build_synthetic_training_corpus(seed: int = 42, n_samples: int = 320) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Generate explicitly labeled synthetic historical cohort data for model bootstrap & CV validation."""
    rng = np.random.default_rng(seed)
    current_cgpa = rng.uniform(5.2, 9.8, n_samples)
    gpa_trend = rng.normal(0.0, 0.35, n_samples)
    attendance_pct = np.clip(rng.normal(81.0, 10.5, n_samples), 48.0, 100.0)
    arrear_count = rng.choice([0, 0, 0, 0, 1, 2, 3], size=n_samples)
    internal_avg_pct = np.clip(current_cgpa * 8.5 + rng.normal(0, 6.0, n_samples), 35.0, 99.0)
    library_activity = rng.integers(0, 8, size=n_samples)
    twelfth_marks = np.clip(rng.normal(79.0, 10.0, n_samples), 50.0, 99.0)

    X = np.column_stack([
        current_cgpa,
        gpa_trend,
        attendance_pct,
        arrear_count,
        internal_avg_pct,
        library_activity,
        twelfth_marks,
    ])

    noise = rng.normal(0.0, 0.22, n_samples)
    y_gpa = np.clip(
        0.72 * current_cgpa
        + 0.45 * gpa_trend
        + 0.015 * (attendance_pct - 75.0)
        - 0.38 * arrear_count
        + 0.014 * (internal_avg_pct - 65.0)
        + 0.03 * library_activity
        + 0.008 * (twelfth_marks - 75.0)
        + 2.15
        + noise,
        4.0,
        10.0,
    )
    # Risk label (1 = At Risk of arrear/failing or GPA < 6.5)
    y_risk = ((y_gpa < 6.75) | (arrear_count >= 2) | (attendance_pct < 70.0)).astype(int)
    return X, y_gpa, y_risk


class _TrainedPredictors:
    def __init__(self) -> None:
        X, y_gpa, y_risk = _build_synthetic_training_corpus()

        self.scaler = StandardScaler()
        X_scaled = self.scaler.fit_transform(X)

        self.gpa_model = Ridge(alpha=1.5)
        self.gpa_model.fit(X_scaled, y_gpa)

        self.risk_model = LogisticRegression(C=1.0, max_iter=500, random_state=42)
        self.risk_model.fit(X_scaled, y_risk)

        # 5-fold cross-validation metrics on synthetic training corpus
        gpa_pipe = make_pipeline(StandardScaler(), Ridge(alpha=1.5))
        risk_pipe = make_pipeline(StandardScaler(), LogisticRegression(C=1.0, max_iter=500, random_state=42))
        cv_r2 = float(np.mean(cross_val_score(gpa_pipe, X, y_gpa, cv=5, scoring="r2")))
        cv_mae = float(-np.mean(cross_val_score(gpa_pipe, X, y_gpa, cv=5, scoring="neg_mean_absolute_error")))
        cv_acc = float(np.mean(cross_val_score(risk_pipe, X, y_risk, cv=5, scoring="accuracy")))
        cv_auc = float(np.mean(cross_val_score(risk_pipe, X, y_risk, cv=5, scoring="roc_auc")))

        cv_validation = {
            "cvFolds": 5,
            "evaluatedOn": "synthetic_cohort_bootstrap",
            "isSyntheticOnly": True,
            "gpaR2": round(cv_r2, 3),
            "gpaMae": round(cv_mae, 3),
            "riskAccuracy": round(cv_acc, 3),
            "riskRocAuc": round(cv_auc, 3),
        }
        self.metadata = {
            "trainingDataSource": "synthetic_cohort_bootstrap",
            "syntheticSampleCount": int(len(X)),
            "isSyntheticModel": True,
            "isInstitutionallyValidated": False,
            "realTrainingStatus": "insufficient_historical_outcome_data",
            "disclaimer": (
                "Trained on synthetic historical cohort records for bootstrap demonstration. "
                "Cross-validation metrics below reflect synthetic fit only and NOT institutional validation; "
                "retrain and calibrate on multi-semester institutional outcomes before academic decisions."
            ),
            "validation": cv_validation,
            "syntheticValidation": cv_validation,
            "models": {
                "academicPerformance": "StandardScaler + RidgeRegression (Synthetic Bootstrap)",
                "academicRiskClassification": "StandardScaler + LogisticRegression (Synthetic Bootstrap)",
                "attendanceProjection": "Deterministic Trajectory & Threshold Rules (Rule-Based)",
            },
        }


_PREDICTORS = _TrainedPredictors()


def _extract_student_features(student: Student, book_issue_count: int) -> tuple[np.ndarray, dict]:
    sems = sorted(student.semester_results or [], key=lambda s: s.get("semester", 0))
    if len(sems) >= 2:
        gpa_trend = float(sems[-1].get("gpa", student.cgpa) - sems[-2].get("gpa", student.cgpa))
    else:
        gpa_trend = 0.0

    if sems:
        latest_subs = sems[-1].get("subjects", [])
        internal_avg = (
            sum((sub.get("internal", 25) / 40.0) * 100.0 for sub in latest_subs) / len(latest_subs)
            if latest_subs else 70.0
        )
    else:
        internal_avg = 70.0

    vec = np.array([[
        float(student.cgpa),
        gpa_trend,
        float(student.attendance),
        float(student.arrear_count),
        internal_avg,
        float(book_issue_count),
        float(student.twelfth_marks),
    ]])
    raw_info = {
        "currentCgpa": float(student.cgpa),
        "gpaTrend": round(gpa_trend, 2),
        "attendancePct": float(student.attendance),
        "arrearCount": int(student.arrear_count),
        "internalAvgPct": round(internal_avg, 1),
        "libraryActivity": int(book_issue_count),
        "twelfthMarks": float(student.twelfth_marks),
    }
    return vec, raw_info


DEFAULT_CONDUCTED_CLASSES = 45
DEFAULT_REMAINING_CLASSES = 15
DEFAULT_SEMESTER_CLASSES = 60


def _resolve_attendance_session_counts(
    db: Session,
    student: Student,
    att_recs: list[AttendanceRecord],
    conducted_override: int | None,
    remaining_override: int | None,
) -> tuple[int, int, str, bool, int, str]:
    """Resolve conducted/remaining class counts from DB AttendanceSession records or explicit estimates."""
    cohort_sessions = list(
        db.scalars(
            select(AttendanceSession).where(
                AttendanceSession.department_code == student.department_code,
                AttendanceSession.semester == student.semester,
                AttendanceSession.section == student.section,
            )
        ).all()
    )
    completed_cohort = sum(1 for s in cohort_sessions if s.status == "completed")
    recorded_student_sessions = len({r.session_id for r in att_recs})
    actual_conducted = max(completed_cohort, recorded_student_sessions)

    if conducted_override is not None and remaining_override is not None:
        return (
            conducted_override,
            remaining_override,
            "user_specified",
            False,
            actual_conducted,
            f"Using authorized user-specified class counts ({conducted_override} conducted, {remaining_override} remaining).",
        )

    if conducted_override is not None:
        conducted = conducted_override
        rem = remaining_override if remaining_override is not None else max(0, DEFAULT_SEMESTER_CLASSES - conducted)
        return (
            conducted,
            rem,
            "user_specified",
            True,
            actual_conducted,
            f"Conducted classes set by authorized user ({conducted}); remaining classes ({rem}) estimated against a {DEFAULT_SEMESTER_CLASSES}-class term.",
        )

    if actual_conducted > 0:
        conducted = actual_conducted
        rem = remaining_override if remaining_override is not None else max(0, DEFAULT_SEMESTER_CLASSES - conducted)
        is_est = remaining_override is None
        return (
            conducted,
            rem,
            "attendance_sessions",
            is_est,
            actual_conducted,
            f"Derived {conducted} conducted session(s) from database attendance records; remaining ({rem}) {'specified by user' if not is_est else f'estimated for a {DEFAULT_SEMESTER_CLASSES}-class term'}.",
        )

    conducted = DEFAULT_CONDUCTED_CLASSES
    rem = remaining_override if remaining_override is not None else DEFAULT_REMAINING_CLASSES
    return (
        conducted,
        rem,
        "estimated_default",
        True,
        0,
        f"No completed attendance sessions recorded for {student.department_code} Sem {student.semester} Sec {student.section}; using estimated defaults ({conducted} conducted / {rem} remaining).",
    )


def _attendance_projection(
    current_pct: float,
    conducted_classes: int = DEFAULT_CONDUCTED_CLASSES,
    remaining_classes: int = DEFAULT_REMAINING_CLASSES,
    target_pct: float = 75.0,
    session_count_source: str = "estimated_default",
    is_estimated: bool = True,
    actual_sessions_recorded: int = 0,
    estimation_note: str = "",
) -> dict:
    conducted_safe = max(1, conducted_classes)
    remaining_safe = max(0, remaining_classes)
    attended_so_far = round((current_pct / 100.0) * conducted_safe)
    total_classes = conducted_safe + remaining_safe
    expected_additional = round((current_pct / 100.0) * remaining_safe)
    projected_pct = round(((attended_so_far + expected_additional) / total_classes) * 100.0, 1)

    required_total_attended = math.ceil((target_pct / 100.0) * total_classes)
    classes_needed = max(0, required_total_attended - attended_so_far)
    max_achievable_pct = round(((attended_so_far + remaining_safe) / total_classes) * 100.0, 1)
    can_recover = classes_needed <= remaining_safe
    safe_absences = max(0, remaining_safe - classes_needed) if can_recover else 0

    if current_pct < 70.0 or not can_recover:
        shortage_risk = "HIGH"
    elif current_pct < 78.0 or projected_pct < target_pct:
        shortage_risk = "MEDIUM"
    else:
        shortage_risk = "LOW"

    return {
        "currentAttendancePct": round(current_pct, 1),
        "projectedAttendancePct": projected_pct,
        "conductedClasses": conducted_safe,
        "remainingClasses": remaining_safe,
        "classesNeededFor75": classes_needed,
        "maxAchievablePct": max_achievable_pct,
        "canReach75": can_recover,
        "safeAbsencesRemaining": safe_absences,
        "shortageRisk": shortage_risk,
        "riskMethod": "deterministic_rule_based",
        "sessionCountSource": session_count_source,
        "isEstimated": is_estimated,
        "actualSessionsRecorded": actual_sessions_recorded,
        "estimationNote": estimation_note,
    }


def compute_institutional_calibration(
    db: Session,
    department_code: str | None = None,
) -> dict:
    """Measure uncalibrated residual bias of synthetic model predictions vs current institutional CGPA."""
    query = select(Student)
    if department_code:
        query = query.where(Student.department_code == department_code.upper())
    students = list(db.scalars(query).all())
    if not students:
        return {
            "cohortSampleCount": 0,
            "meanPredictedVsCurrentCgpaDelta": 0.0,
            "maeVsCurrentCgpa": 0.0,
            "minDelta": 0.0,
            "maxDelta": 0.0,
            "realInstitutionalOutcomePairs": 0,
            "isInstitutionallyValidated": False,
            "biasWarning": "No student records available for calibration evaluation.",
        }

    # Precompute issue counts once per student
    issue_counts: dict[str, int] = {}
    for reg_no in db.scalars(select(BookIssue.student_reg_no)).all():
        issue_counts[reg_no] = issue_counts.get(reg_no, 0) + 1

    vecs = np.vstack([
        _extract_student_features(s, issue_counts.get(s.register_no, 0))[0]
        for s in students
    ])
    x_scaled = _PREDICTORS.scaler.transform(vecs)
    preds = np.clip(_PREDICTORS.gpa_model.predict(x_scaled), 4.0, 10.0)
    curr = np.array([float(s.cgpa) for s in students])
    deltas = preds - curr
    mean_delta = round(float(np.mean(deltas)), 3)
    mae_delta = round(float(np.mean(np.abs(deltas))), 3)

    return {
        "cohortSampleCount": len(students),
        "meanPredictedVsCurrentCgpaDelta": mean_delta,
        "maeVsCurrentCgpa": mae_delta,
        "minDelta": round(float(np.min(deltas)), 2),
        "maxDelta": round(float(np.max(deltas)), 2),
        "realInstitutionalOutcomePairs": 0,
        "isInstitutionallyValidated": False,
        "biasWarning": (
            f"Uncalibrated synthetic bootstrap check across {len(students)} institutional records: "
            f"mean (Predicted GPA - Current CGPA) = {mean_delta:+.3f} (MAE = {mae_delta:.3f}). "
            "Not institutionally validated because next-semester realized GPA outcome labels are not yet available."
        ),
    }


def _metadata_with_calibration(calibration: dict) -> dict:
    meta = dict(_PREDICTORS.metadata)
    meta["institutionalCalibration"] = calibration
    return meta


def predict_for_student(
    db: Session,
    student: Student,
    conducted_classes: int | None = None,
    remaining_classes: int | None = None,
    save_snapshot: bool = True,
    calibration: dict | None = None,
) -> dict:
    issue_cnt = len(db.scalars(select(BookIssue.id).where(BookIssue.student_reg_no == student.register_no)).all())
    att_recs = list(db.scalars(select(AttendanceRecord).where(AttendanceRecord.student_reg_no == student.register_no)).all())
    effective_att = float(student.attendance)
    if att_recs:
        live_pct = (sum(1 for r in att_recs if r.status in {"present", "late"}) / len(att_recs)) * 100.0
        weight = min(0.5, len(att_recs) / 10.0)
        effective_att = round((1 - weight) * effective_att + weight * live_pct, 1)

    vec, raw_info = _extract_student_features(student, issue_cnt)
    vec[0, 2] = effective_att
    raw_info["attendancePct"] = effective_att

    x_scaled = _PREDICTORS.scaler.transform(vec)
    pred_gpa = float(np.clip(_PREDICTORS.gpa_model.predict(x_scaled)[0], 4.0, 10.0))
    risk_prob = float(_PREDICTORS.risk_model.predict_proba(x_scaled)[0][1])

    if risk_prob >= 0.6 or student.arrear_count >= 2 or pred_gpa < 6.8:
        academic_risk = "HIGH"
    elif risk_prob >= 0.3 or pred_gpa < 7.5:
        academic_risk = "MEDIUM"
    else:
        academic_risk = "LOW"

    # Linear explanation: coef * standardized_feature_value
    coefs = _PREDICTORS.gpa_model.coef_
    labels = {
        "current_cgpa": f"Current CGPA ({raw_info['currentCgpa']})",
        "gpa_trend": f"Recent GPA Trend ({raw_info['gpaTrend']:+.2f})",
        "attendance_pct": f"Attendance ({raw_info['attendancePct']}%)",
        "arrear_count": f"Active Arrears ({raw_info['arrearCount']})",
        "internal_avg_pct": f"Internal Marks Avg ({raw_info['internalAvgPct']}%)",
        "library_activity": f"Library Engagement ({raw_info['libraryActivity']} issues)",
        "twelfth_marks": f"12th Score ({raw_info['twelfthMarks']}%)",
    }
    contributions = []
    for idx, fname in enumerate(FEATURE_NAMES):
        impact = float(coefs[idx] * x_scaled[0, idx])
        contributions.append({
            "feature": fname,
            "label": labels[fname],
            "gpaImpact": round(impact, 3),
            "direction": "positive" if impact >= 0 else "risk",
        })
    contributions.sort(key=lambda c: abs(c["gpaImpact"]), reverse=True)

    resolved_cond, resolved_rem, sess_source, is_est, actual_sess, est_note = _resolve_attendance_session_counts(
        db, student, att_recs, conducted_classes, remaining_classes
    )
    att_proj = _attendance_projection(
        effective_att,
        conducted_classes=resolved_cond,
        remaining_classes=resolved_rem,
        session_count_source=sess_source,
        is_estimated=is_est,
        actual_sessions_recorded=actual_sess,
        estimation_note=est_note,
    )

    recommendations = []
    if att_proj["shortageRisk"] != "LOW":
        if att_proj["canReach75"]:
            recommendations.append(f"Attend at least {att_proj['classesNeededFor75']} of the next {resolved_rem} classes to reach 75%.")
        else:
            recommendations.append(f"Max achievable attendance is {att_proj['maxAchievablePct']}%; submit medical/condonation documentation.")
    if student.arrear_count > 0:
        recommendations.append(f"Prioritize clearing {student.arrear_count} active arrear(s) through remedial coaching.")
    if raw_info["internalAvgPct"] < 65:
        recommendations.append("Focus on upcoming internal assessments to lift continuous evaluation score.")
    if not recommendations:
        recommendations.append("On track — maintain current attendance and assessment consistency.")

    cal_report = calibration if calibration is not None else compute_institutional_calibration(db)
    meta_out = _metadata_with_calibration(cal_report)

    now_iso = datetime.now(timezone.utc).isoformat()
    result = {
        "registerNo": student.register_no,
        "studentName": student.name,
        "departmentCode": student.department_code,
        "semester": student.semester,
        "dataSource": "real_student_records",
        "academicPrediction": {
            "currentCgpa": student.cgpa,
            "predictedNextGpa": round(pred_gpa, 2),
            "predictedMinusCurrentCgpa": round(pred_gpa - student.cgpa, 2),
            "passRiskProbability": round(risk_prob, 3),
            "riskLevel": academic_risk,
            "topFactors": contributions[:5],
        },
        "attendancePrediction": att_proj,
        "recommendations": recommendations,
        "modelMetadata": meta_out,
        "computedAt": now_iso,
    }

    if save_snapshot:
        snap_id = f"PRED-{student.register_no}"
        existing = db.get(StudentPredictionSnapshot, snap_id)
        if existing:
            existing.predicted_gpa = round(pred_gpa, 2)
            existing.pass_risk_probability = round(risk_prob, 3)
            existing.academic_risk_level = academic_risk
            existing.projected_attendance_pct = att_proj["projectedAttendancePct"]
            existing.attendance_shortage_risk = att_proj["shortageRisk"]
            existing.classes_needed_for_75 = att_proj["classesNeededFor75"]
            existing.explanation = {"topFactors": contributions[:5], "recommendations": recommendations}
            existing.model_metadata = meta_out
            existing.created_at = now_iso
        else:
            db.add(StudentPredictionSnapshot(
                id=snap_id,
                student_reg_no=student.register_no,
                predicted_gpa=round(pred_gpa, 2),
                pass_risk_probability=round(risk_prob, 3),
                academic_risk_level=academic_risk,
                projected_attendance_pct=att_proj["projectedAttendancePct"],
                attendance_shortage_risk=att_proj["shortageRisk"],
                classes_needed_for_75=att_proj["classesNeededFor75"],
                explanation={"topFactors": contributions[:5], "recommendations": recommendations},
                model_metadata=meta_out,
                created_at=now_iso,
            ))
        db.commit()

    return result


def cohort_predictions(db: Session, department_code: str | None = None, limit: int = 50) -> dict:
    query = select(Student).order_by(Student.id)
    if department_code:
        query = query.where(Student.department_code == department_code.upper())
    students = list(db.scalars(query.limit(limit)).all())
    cal_report = compute_institutional_calibration(db, department_code=department_code)
    preds = [predict_for_student(db, s, save_snapshot=False, calibration=cal_report) for s in students]
    high_acad = sum(1 for p in preds if p["academicPrediction"]["riskLevel"] == "HIGH")
    high_att = sum(1 for p in preds if p["attendancePrediction"]["shortageRisk"] == "HIGH")
    med_att = sum(1 for p in preds if p["attendancePrediction"]["shortageRisk"] == "MEDIUM")
    return {
        "count": len(preds),
        "summary": {
            "highAcademicRisk": high_acad,
            "highAttendanceShortageRisk": high_att,
            "mediumAttendanceShortageRisk": med_att,
            "avgPredictedGpa": round(sum(p["academicPrediction"]["predictedNextGpa"] for p in preds) / len(preds), 2) if preds else 0.0,
        },
        "modelMetadata": _metadata_with_calibration(cal_report),
        "predictions": preds,
    }
