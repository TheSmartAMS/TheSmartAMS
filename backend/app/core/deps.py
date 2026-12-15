"""FastAPI authentication and RBAC dependencies."""

from collections.abc import Callable
from datetime import datetime, timezone
import uuid
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
import jwt
from sqlalchemy.orm import Session

from app.core.security import decode_access_token
from app.db.session import get_db
from app.models.entities import AuditLog, User

bearer_scheme = HTTPBearer(auto_error=False)

# Canonical Role Groups matching frontend RBAC
EXEC_ROLES = {"super_admin", "admin", "chairman", "principal", "vice_principal", "dean"}
ACADEMIC_STAFF_ROLES = EXEC_ROLES | {"hod", "faculty", "class_advisor"}
PLACEMENT_STAFF_ROLES = EXEC_ROLES | {"hr_placement", "placement_coordinator"}
LIBRARY_STAFF_ROLES = EXEC_ROLES | {"librarian"}
HOSTEL_STAFF_ROLES = EXEC_ROLES | {"hostel_warden"}
TRANSPORT_STAFF_ROLES = EXEC_ROLES | {"transport_manager"}
FEE_STAFF_ROLES = EXEC_ROLES | {"accountant"}
SCANNER_ROLES = EXEC_ROLES | {
    "security",
    "faculty",
    "librarian",
    "hostel_warden",
    "transport_manager",
    "hr_placement",
}


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    if credentials is None or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required",
            headers={"WWW-Authenticate": "Bearer"},
        )
    try:
        payload = decode_access_token(credentials.credentials)
    except jwt.PyJWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired access token",
            headers={"WWW-Authenticate": "Bearer"},
        )

    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token subject")

    user = db.get(User, user_id)
    if not user or not user.is_active:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found or inactive")
    return user


def require_roles(*allowed_roles: str) -> Callable[[User], User]:
    allowed_set = set(allowed_roles)

    def _checker(current_user: User = Depends(get_current_user)) -> User:
        if current_user.role not in allowed_set:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Role '{current_user.role}' is not authorized for this resource",
            )
        return current_user

    return _checker


def ensure_student_access(current_user: User, target_reg_no: str) -> None:
    """Enforce strict student/parent isolation: students & parents may only access their linked student."""
    if current_user.role in {"student", "parent"}:
        linked = (current_user.linked_student_reg_no or "").upper()
        if not linked or linked != target_reg_no.upper():
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied: you may only view your own linked student record",
            )


def log_audit(db: Session, user: User, action: str, module: str, target: str | None = None) -> None:
    """Append an audit log entry inside the active transaction."""
    db.add(AuditLog(
        id=f"A{uuid.uuid4().hex[:12].upper()}",
        user=user.username,
        role=user.role,
        action=action,
        module=module,
        target=target,
        timestamp=datetime.now(timezone.utc).isoformat(),
    ))
