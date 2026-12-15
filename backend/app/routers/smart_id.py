"""Smart ID HMAC verification and campus scan event router."""

from datetime import datetime, timezone
import json
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.core.deps import SCANNER_ROLES, get_current_user, require_roles
from app.core.security import verify_qr_token
from app.db.session import get_db
from app.models.entities import AuditLog, ScanEvent, Student, User
from app.schemas.schemas import ScanEventOut, ScanRequest, SmartIdVerifyResponse

router = APIRouter(prefix="/api/v1/smart-id", tags=["Smart ID & Scanner"])


def _resolve_student_from_input(db: Session, token_or_reg: str) -> tuple[Student | None, bool]:
    """Return (student, token_valid). Supports JSON QR payload, raw SMARTID token, or register number."""
    raw = token_or_reg.strip()
    candidate_token: str | None = None
    candidate_reg: str | None = None

    if raw.startswith("{"):
        try:
            parsed = json.loads(raw)
            candidate_token = str(parsed.get("token", "")).strip()
            candidate_reg = str(parsed.get("reg", "")).strip().upper() or None
        except json.JSONDecodeError:
            return None, False
    elif raw.upper().startswith("SMARTID-"):
        candidate_token = raw
    else:
        candidate_reg = raw.upper()

    if candidate_token:
        valid_sig, reg_from_sig = verify_qr_token(candidate_token, expected_register_no=candidate_reg)
        if not valid_sig or not reg_from_sig:
            return None, False
        student = db.get(Student, reg_from_sig)
        if not student or student.card_token != candidate_token:
            return None, False
        return student, True

    if candidate_reg:
        student = db.get(Student, candidate_reg)
        return student, student is not None

    return None, False


@router.post("/verify", response_model=SmartIdVerifyResponse)
def verify_smart_id(
    payload: ScanRequest,
    current_user: User = Depends(require_roles(*SCANNER_ROLES)),
    db: Session = Depends(get_db),
):
    student, token_valid = _resolve_student_from_input(db, payload.token_or_reg)
    if not student or not token_valid:
        return SmartIdVerifyResponse(valid=False, reason="Invalid Smart ID token or register number")
    if not student.card_active:
        return SmartIdVerifyResponse(
            valid=False,
            register_no=student.register_no,
            card_active=False,
            student_name=student.name,
            reason="Card deactivated",
        )
    return SmartIdVerifyResponse(
        valid=True,
        register_no=student.register_no,
        card_active=True,
        student_name=student.name,
    )


@router.post("/scan", response_model=ScanEventOut)
def record_scan(
    payload: ScanRequest,
    current_user: User = Depends(require_roles(*SCANNER_ROLES)),
    db: Session = Depends(get_db),
):
    now = datetime.now(timezone.utc)
    now_iso = now.isoformat()
    today_prefix = now_iso[:10]
    ev_id = f"SE{int(now.timestamp() * 1000)}"

    student, token_valid = _resolve_student_from_input(db, payload.token_or_reg)
    if not student or not token_valid:
        ev = ScanEvent(
            id=ev_id,
            student_reg_no=payload.token_or_reg[:32],
            student_name="Unknown",
            module=payload.module,
            location=payload.location,
            device_id=payload.device_id,
            timestamp=now_iso,
            action=payload.action,
            details="Invalid Smart ID",
            status="invalid",
        )
        db.add(ev)
        db.add(AuditLog(
            id=f"A{int(now.timestamp() * 1000) + 1}",
            user=current_user.username,
            role=current_user.role,
            action="Smart Scan — Invalid ID",
            module=payload.module,
            target=payload.token_or_reg[:64],
            timestamp=now_iso,
        ))
        db.commit()
        return ScanEventOut.model_validate(ev)

    if not student.card_active:
        ev = ScanEvent(
            id=ev_id,
            student_reg_no=student.register_no,
            student_name=student.name,
            module=payload.module,
            location=payload.location,
            device_id=payload.device_id,
            timestamp=now_iso,
            action=payload.action,
            details="Card deactivated",
            status="invalid",
        )
        db.add(ev)
        db.commit()
        return ScanEventOut.model_validate(ev)

    if payload.module not in {"Campus Gate", "Bus"}:
        existing_today = db.scalar(
            select(ScanEvent).where(
                ScanEvent.student_reg_no == student.register_no,
                ScanEvent.module == payload.module,
                ScanEvent.action == payload.action,
                ScanEvent.status == "success",
                ScanEvent.timestamp.startswith(today_prefix),
            )
        )
        if existing_today:
            ev = ScanEvent(
                id=ev_id,
                student_reg_no=student.register_no,
                student_name=student.name,
                module=payload.module,
                location=payload.location,
                device_id=payload.device_id,
                timestamp=now_iso,
                action=payload.action,
                details="Duplicate scan",
                status="duplicate",
            )
            db.add(ev)
            db.commit()
            return ScanEventOut.model_validate(ev)

    ev = ScanEvent(
        id=ev_id,
        student_reg_no=student.register_no,
        student_name=student.name,
        module=payload.module,
        location=payload.location,
        device_id=payload.device_id,
        timestamp=now_iso,
        action=payload.action,
        details=f"{student.department_code} · {student.section}",
        status="success",
    )
    db.add(ev)
    db.add(AuditLog(
        id=f"A{int(now.timestamp() * 1000) + 1}",
        user=current_user.username,
        role=current_user.role,
        action=f"Smart Scan: {payload.action}",
        module=payload.module,
        target=student.register_no,
        timestamp=now_iso,
    ))
    db.commit()
    return ScanEventOut.model_validate(ev)


@router.get("/scans", response_model=list[ScanEventOut])
def list_scans(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.role in {"student", "parent"}:
        if not current_user.linked_student_reg_no:
            return []
        rows = db.scalars(
            select(ScanEvent)
            .where(ScanEvent.student_reg_no == current_user.linked_student_reg_no)
            .order_by(desc(ScanEvent.timestamp))
        ).all()
        return [ScanEventOut.model_validate(r) for r in rows]

    if current_user.role not in (SCANNER_ROLES | {"hod"}):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to view scan logs")

    rows = db.scalars(select(ScanEvent).order_by(desc(ScanEvent.timestamp))).all()
    return [ScanEventOut.model_validate(r) for r in rows]
