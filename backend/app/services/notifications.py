"""Role/user-scoped notification service with per-user read tracking."""

from datetime import datetime, timezone
import uuid
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.entities import Notification, NotificationRead, Student, User


def is_notification_visible_to_user(notif: Notification, user: User, student_dept: str | None = None) -> bool:
    """Determine if a notification targets the given user or is an institutional broadcast."""
    # Direct target by registration number (student or linked parent)
    if notif.target_reg_no:
        return bool(user.linked_student_reg_no and notif.target_reg_no.upper() == user.linked_student_reg_no.upper())

    # Target by role (and optionally department)
    if notif.target_role:
        if notif.target_role != user.role:
            return False
        if notif.department_code:
            user_dept = user.department_code or student_dept
            return bool(user_dept and notif.department_code.upper() == user_dept.upper())
        return True

    # Target by department only
    if notif.department_code:
        user_dept = user.department_code or student_dept
        return bool(user_dept and notif.department_code.upper() == user_dept.upper())

    # Global institutional broadcast (all targeting columns null)
    return True


def serialize_notification(notif: Notification, user_read_ids: set[str]) -> dict:
    is_read = bool(notif.read or (notif.id in user_read_ids))
    return {
        "id": notif.id,
        "title": notif.title,
        "message": notif.message,
        "type": notif.type,
        "date": notif.date,
        "read": is_read,
        "targetRole": notif.target_role,
        "targetRegNo": notif.target_reg_no,
        "departmentCode": notif.department_code,
        "priority": notif.priority or "normal",
        "createdBy": notif.created_by,
    }


def list_notifications_for_user(db: Session, user: User) -> list[dict]:
    student_dept: str | None = None
    if user.linked_student_reg_no and not user.department_code:
        stu = db.get(Student, user.linked_student_reg_no)
        student_dept = stu.department_code if stu else None

    all_notifs = list(db.scalars(select(Notification).order_by(Notification.date.desc(), Notification.id.desc())).all())
    visible = [n for n in all_notifs if is_notification_visible_to_user(n, user, student_dept=student_dept)]

    read_ids = set(
        db.scalars(select(NotificationRead.notification_id).where(NotificationRead.user_id == user.id)).all()
    )
    return [serialize_notification(n, read_ids) for n in visible]


def create_notification(
    db: Session,
    *,
    title: str,
    message: str,
    notif_type: str,
    target_role: str | None = None,
    target_reg_no: str | None = None,
    department_code: str | None = None,
    priority: str = "normal",
    created_by: str | None = None,
) -> Notification:
    now = datetime.now(timezone.utc)
    notif = Notification(
        id=f"N{uuid.uuid4().hex[:10].upper()}",
        title=title.strip()[:160],
        message=message.strip(),
        type=notif_type.strip()[:32],
        date=now.date().isoformat(),
        read=False,
        target_role=target_role.strip() if target_role else None,
        target_reg_no=target_reg_no.strip().upper() if target_reg_no else None,
        department_code=department_code.strip().upper() if department_code else None,
        priority=priority,
        created_by=created_by,
    )
    db.add(notif)
    return notif


def mark_notification_read(db: Session, user: User, notif_id: str) -> dict | None:
    notif = db.get(Notification, notif_id)
    if not notif:
        return None
    student_dept: str | None = None
    if user.linked_student_reg_no and not user.department_code:
        stu = db.get(Student, user.linked_student_reg_no)
        student_dept = stu.department_code if stu else None
    if not is_notification_visible_to_user(notif, user, student_dept=student_dept):
        return None

    existing = db.scalar(
        select(NotificationRead).where(
            NotificationRead.notification_id == notif_id,
            NotificationRead.user_id == user.id,
        )
    )
    if not existing:
        db.add(NotificationRead(
            notification_id=notif_id,
            user_id=user.id,
            read_at=datetime.now(timezone.utc).isoformat(),
        ))
        db.commit()
    return serialize_notification(notif, {notif_id})


def mark_all_notifications_read(db: Session, user: User) -> int:
    visible = list_notifications_for_user(db, user)
    unread_ids = [n["id"] for n in visible if not n["read"]]
    if not unread_ids:
        return 0
    now_iso = datetime.now(timezone.utc).isoformat()
    already = set(
        db.scalars(
            select(NotificationRead.notification_id).where(
                NotificationRead.user_id == user.id,
                NotificationRead.notification_id.in_(unread_ids),
            )
        ).all()
    )
    added = 0
    for nid in unread_ids:
        if nid not in already:
            db.add(NotificationRead(notification_id=nid, user_id=user.id, read_at=now_iso))
            added += 1
    db.commit()
    return added
