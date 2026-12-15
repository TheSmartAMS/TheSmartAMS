"""Campus ERP persistence router: books, library visits, leaves, fees, hostel, transport, admissions, inventory, maintenance."""

from datetime import datetime, timezone
import uuid
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.core.deps import (
    EXEC_ROLES,
    FEE_STAFF_ROLES,
    HOSTEL_STAFF_ROLES,
    LIBRARY_STAFF_ROLES,
    TRANSPORT_STAFF_ROLES,
    ensure_student_access,
    get_current_user,
    log_audit,
    require_roles,
)
from app.services.notifications import create_notification
from app.db.session import get_db
from app.models.entities import (
    AdmissionApplication,
    Book,
    BusRoute,
    FeeAccount,
    FeePayment,
    HostelBlock,
    InventoryItem,
    LeaveRequest,
    LibraryVisit,
    MaintenanceRequest,
    Student,
    User,
)
from app.schemas.schemas import (
    AdmissionCreate,
    AdmissionOut,
    AdmissionStatusUpdate,
    BookCreate,
    BookOut,
    BusAssignRequest,
    BusRouteOut,
    FeeAccountOut,
    FeePaymentOut,
    FeePaymentRequest,
    HostelAllocateRequest,
    HostelBlockOut,
    InventoryCreate,
    InventoryOut,
    LeaveRequestCreate,
    LeaveRequestOut,
    LeaveStatusUpdate,
    MaintenanceCreate,
    MaintenanceOut,
    MaintenanceStatusUpdate,
)

router = APIRouter(prefix="/api/v1", tags=["Campus ERP"])


# --- Library Books & Visits ---


@router.post("/books", response_model=BookOut, status_code=status.HTTP_201_CREATED)
def create_book(
    payload: BookCreate,
    current_user: User = Depends(require_roles(*LIBRARY_STAFF_ROLES)),
    db: Session = Depends(get_db),
):
    count = len(db.scalars(select(Book.id)).all())
    bid = f"BK{count + 1:03d}"
    while db.get(Book, bid):
        count += 1
        bid = f"BK{count + 1:03d}"
    book = Book(
        id=bid,
        title=payload.title.strip(),
        author=payload.author.strip(),
        isbn=payload.isbn.strip(),
        category=payload.category.strip(),
        copies=payload.copies,
        available=payload.copies,
        shelf=payload.shelf.strip(),
    )
    db.add(book)
    log_audit(db, current_user, "Book Added", "Library", f"{bid} · {book.title}")
    db.commit()
    db.refresh(book)
    return BookOut.model_validate(book)


@router.post("/library/visits/checkin")
def library_checkin(
    student_reg_no: str,
    current_user: User = Depends(require_roles(*LIBRARY_STAFF_ROLES)),
    db: Session = Depends(get_db),
):
    stu = db.get(Student, student_reg_no.upper())
    if not stu:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student not found")
    visit = LibraryVisit(
        id=f"LV{uuid.uuid4().hex[:8].upper()}",
        student_reg_no=stu.register_no,
        student_name=stu.name,
        entry_time=datetime.now(timezone.utc).isoformat(),
    )
    db.add(visit)
    db.commit()
    return {"id": visit.id, "studentRegNo": visit.student_reg_no, "studentName": visit.student_name, "entryTime": visit.entry_time, "exitTime": visit.exit_time, "duration": visit.duration}


# --- Leave Requests ---


@router.get("/leaves", response_model=list[LeaveRequestOut])
def list_leaves(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.role in {"student", "parent"}:
        if not current_user.linked_student_reg_no:
            return []
        rows = db.scalars(
            select(LeaveRequest).where(LeaveRequest.requester_reg_no == current_user.linked_student_reg_no)
        ).all()
    else:
        rows = db.scalars(select(LeaveRequest).order_by(desc(LeaveRequest.applied_date))).all()
    return [LeaveRequestOut.model_validate(r) for r in rows]


@router.post("/leaves", response_model=LeaveRequestOut, status_code=status.HTTP_201_CREATED)
def create_leave(
    payload: LeaveRequestCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.role == "parent":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Parents cannot submit leave requests directly")
    lr = LeaveRequest(
        id=f"LR{uuid.uuid4().hex[:8].upper()}",
        requester_reg_no=current_user.linked_student_reg_no,
        requester_name=current_user.name,
        role=current_user.role,
        from_date=payload.from_date,
        to_date=payload.to_date,
        reason=payload.reason.strip(),
        status="pending",
        applied_date=datetime.now(timezone.utc).date().isoformat(),
    )
    db.add(lr)
    log_audit(db, current_user, "Leave Requested", "Leaves", lr.id)
    db.commit()
    db.refresh(lr)
    return LeaveRequestOut.model_validate(lr)


@router.patch("/leaves/{leave_id}", response_model=LeaveRequestOut)
def update_leave_status(
    leave_id: str,
    payload: LeaveStatusUpdate,
    current_user: User = Depends(require_roles(*(EXEC_ROLES | {"hod"}))),
    db: Session = Depends(get_db),
):
    lr = db.get(LeaveRequest, leave_id)
    if not lr:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Leave request not found")
    lr.status = payload.status
    log_audit(db, current_user, f"Leave {payload.status.title()}", "Leaves", leave_id)
    create_notification(
        db,
        title=f"Leave Request {payload.status.title()}",
        message=f"Your leave request ({lr.from_date} to {lr.to_date}) has been {payload.status} by {current_user.name}.",
        notif_type="general",
        target_reg_no=lr.requester_reg_no,
        target_role=None if lr.requester_reg_no else lr.role,
        created_by=current_user.username,
    )
    db.commit()
    db.refresh(lr)
    return LeaveRequestOut.model_validate(lr)


# --- Fees ---


@router.get("/fees")
def list_fees(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.role in {"student", "parent"}:
        reg = current_user.linked_student_reg_no
        acct = db.get(FeeAccount, reg) if reg else None
        payments = db.scalars(select(FeePayment).where(FeePayment.student_reg_no == reg).order_by(desc(FeePayment.paid_at))).all() if reg else []
        return {
            "accounts": [FeeAccountOut.model_validate(acct).model_dump(by_alias=True)] if acct else [],
            "payments": [FeePaymentOut.model_validate(p).model_dump(by_alias=True) for p in payments],
        }

    if current_user.role not in FEE_STAFF_ROLES:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to view fee accounts")

    accts = db.scalars(select(FeeAccount).order_by(FeeAccount.student_reg_no)).all()
    payments = db.scalars(select(FeePayment).order_by(desc(FeePayment.paid_at))).all()
    return {
        "accounts": [FeeAccountOut.model_validate(a).model_dump(by_alias=True) for a in accts],
        "payments": [FeePaymentOut.model_validate(p).model_dump(by_alias=True) for p in payments],
    }


@router.post("/fees/{reg_no}/pay", response_model=FeeAccountOut)
def record_fee_payment(
    reg_no: str,
    payload: FeePaymentRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.role == "student":
        ensure_student_access(current_user, reg_no)
    elif current_user.role not in FEE_STAFF_ROLES:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to record fee payments")

    acct = db.get(FeeAccount, reg_no.upper())
    if not acct:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Fee account not found")

    total_attr = f"{payload.component}_total"
    paid_attr = f"{payload.component}_paid"
    pending = getattr(acct, total_attr) - getattr(acct, paid_attr)
    if pending <= 0:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"{payload.component.title()} fee is already paid")
    if payload.amount > pending:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Payment exceeds pending amount (₹{pending})")

    setattr(acct, paid_attr, getattr(acct, paid_attr) + payload.amount)
    db.add(FeePayment(
        id=f"FP{uuid.uuid4().hex[:8].upper()}",
        student_reg_no=acct.student_reg_no,
        component=payload.component,
        amount=payload.amount,
        mode=payload.mode,
        transaction_id=f"TXN-{uuid.uuid4().hex[:10].upper()}",
        paid_at=datetime.now(timezone.utc).date().isoformat(),
    ))
    log_audit(db, current_user, f"Fee Paid ({payload.component}: ₹{payload.amount})", "Fees", acct.student_reg_no)
    db.commit()
    db.refresh(acct)
    return FeeAccountOut.model_validate(acct)


# --- Hostel & Transport ---


@router.get("/hostel", response_model=list[HostelBlockOut])
def list_hostels(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = db.scalars(select(HostelBlock).order_by(HostelBlock.block)).all()
    return [HostelBlockOut.model_validate(h) for h in rows]


@router.post("/hostel/allocate", response_model=HostelBlockOut)
def allocate_hostel(
    payload: HostelAllocateRequest,
    current_user: User = Depends(require_roles(*HOSTEL_STAFF_ROLES)),
    db: Session = Depends(get_db),
):
    stu = db.get(Student, payload.student_reg_no.upper())
    block = db.get(HostelBlock, payload.block)
    if not stu or not block:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student or hostel block not found")
    if stu.hostel_block != block.block and block.occupied >= block.capacity:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"{block.block} is at full capacity")

    if stu.hostel_block and stu.hostel_block != block.block:
        old_block = db.get(HostelBlock, stu.hostel_block)
        if old_block and old_block.occupied > 0:
            old_block.occupied -= 1
    if stu.hostel_block != block.block:
        block.occupied += 1

    stu.hostel_block = block.block
    stu.hostel_room = payload.room.strip()
    fee_acct = db.get(FeeAccount, stu.register_no)
    if fee_acct and fee_acct.hostel_total == 0:
        fee_acct.hostel_total = 45000
    log_audit(db, current_user, "Hostel Allocated", "Hostel", f"{stu.register_no} → {block.block}/{stu.hostel_room}")
    db.commit()
    db.refresh(block)
    return HostelBlockOut.model_validate(block)


@router.get("/transport", response_model=list[BusRouteOut])
def list_buses(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = db.scalars(select(BusRoute).order_by(BusRoute.bus_no)).all()
    return [BusRouteOut.model_validate(b) for b in rows]


@router.post("/transport/assign", response_model=BusRouteOut)
def assign_bus(
    payload: BusAssignRequest,
    current_user: User = Depends(require_roles(*TRANSPORT_STAFF_ROLES)),
    db: Session = Depends(get_db),
):
    stu = db.get(Student, payload.student_reg_no.upper())
    bus = db.get(BusRoute, payload.bus_no.upper())
    if not stu or not bus:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student or bus not found")
    if stu.bus_no != bus.bus_no and bus.occupied >= bus.capacity:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"{bus.bus_no} is full")

    if stu.bus_no and stu.bus_no != bus.bus_no:
        old_bus = db.get(BusRoute, stu.bus_no)
        if old_bus and old_bus.occupied > 0:
            old_bus.occupied -= 1
    if stu.bus_no != bus.bus_no:
        bus.occupied += 1

    stu.bus_no = bus.bus_no
    stu.bus_route = bus.route
    stu.bus_stop = payload.stop.strip()
    fee_acct = db.get(FeeAccount, stu.register_no)
    if fee_acct and fee_acct.transport_total == 0:
        fee_acct.transport_total = 24000
    log_audit(db, current_user, "Transport Assigned", "Transport", f"{stu.register_no} → {bus.bus_no}")
    db.commit()
    db.refresh(bus)
    return BusRouteOut.model_validate(bus)


# --- Admissions, Inventory, Maintenance ---


@router.get("/admissions", response_model=list[AdmissionOut])
def list_admissions(
    current_user: User = Depends(require_roles(*EXEC_ROLES)),
    db: Session = Depends(get_db),
):
    rows = db.scalars(select(AdmissionApplication).order_by(desc(AdmissionApplication.applied_date))).all()
    return [AdmissionOut.model_validate(r) for r in rows]


@router.post("/admissions", response_model=AdmissionOut, status_code=status.HTTP_201_CREATED)
def create_admission(
    payload: AdmissionCreate,
    current_user: User = Depends(require_roles(*EXEC_ROLES)),
    db: Session = Depends(get_db),
):
    app_row = AdmissionApplication(
        id=f"ADM{uuid.uuid4().hex[:6].upper()}",
        applicant_name=payload.applicant_name.strip(),
        email=payload.email.strip(),
        phone=payload.phone.strip(),
        department_code=payload.department_code.upper(),
        program=payload.program.strip(),
        tenth_marks=payload.tenth_marks,
        twelfth_marks=payload.twelfth_marks,
        status="pending",
        applied_date=datetime.now(timezone.utc).date().isoformat(),
    )
    db.add(app_row)
    log_audit(db, current_user, "Admission Created", "Admissions", app_row.applicant_name)
    db.commit()
    db.refresh(app_row)
    return AdmissionOut.model_validate(app_row)


@router.patch("/admissions/{app_id}", response_model=AdmissionOut)
def update_admission_status(
    app_id: str,
    payload: AdmissionStatusUpdate,
    current_user: User = Depends(require_roles(*EXEC_ROLES)),
    db: Session = Depends(get_db),
):
    row = db.get(AdmissionApplication, app_id)
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Admission application not found")
    row.status = payload.status
    log_audit(db, current_user, f"Admission → {payload.status}", "Admissions", row.id)
    db.commit()
    db.refresh(row)
    return AdmissionOut.model_validate(row)


@router.get("/inventory", response_model=list[InventoryOut])
def list_inventory(
    current_user: User = Depends(require_roles(*EXEC_ROLES)),
    db: Session = Depends(get_db),
):
    rows = db.scalars(select(InventoryItem).order_by(InventoryItem.id)).all()
    return [InventoryOut.model_validate(r) for r in rows]


@router.post("/inventory", response_model=InventoryOut, status_code=status.HTTP_201_CREATED)
def create_inventory(
    payload: InventoryCreate,
    current_user: User = Depends(require_roles(*EXEC_ROLES)),
    db: Session = Depends(get_db),
):
    item = InventoryItem(
        id=f"INV{uuid.uuid4().hex[:6].upper()}",
        name=payload.name.strip(),
        category=payload.category.strip(),
        asset_id=payload.asset_id.strip().upper(),
        location=payload.location.strip(),
        condition=payload.condition,
        quantity=payload.quantity,
    )
    db.add(item)
    log_audit(db, current_user, "Inventory Added", "Inventory", item.asset_id)
    db.commit()
    db.refresh(item)
    return InventoryOut.model_validate(item)


@router.get("/maintenance", response_model=list[MaintenanceOut])
def list_maintenance(
    current_user: User = Depends(require_roles(*EXEC_ROLES)),
    db: Session = Depends(get_db),
):
    rows = db.scalars(select(MaintenanceRequest).order_by(desc(MaintenanceRequest.reported_date))).all()
    return [MaintenanceOut.model_validate(r) for r in rows]


@router.post("/maintenance", response_model=MaintenanceOut, status_code=status.HTTP_201_CREATED)
def create_maintenance(
    payload: MaintenanceCreate,
    current_user: User = Depends(require_roles(*EXEC_ROLES)),
    db: Session = Depends(get_db),
):
    row = MaintenanceRequest(
        id=f"MNT{uuid.uuid4().hex[:6].upper()}",
        category=payload.category.strip(),
        description=payload.description.strip(),
        location=payload.location.strip(),
        status="open",
        reported_date=datetime.now(timezone.utc).date().isoformat(),
    )
    db.add(row)
    log_audit(db, current_user, "Maintenance Reported", "Maintenance", row.id)
    db.commit()
    db.refresh(row)
    return MaintenanceOut.model_validate(row)


@router.patch("/maintenance/{req_id}", response_model=MaintenanceOut)
def update_maintenance_status(
    req_id: str,
    payload: MaintenanceStatusUpdate,
    current_user: User = Depends(require_roles(*EXEC_ROLES)),
    db: Session = Depends(get_db),
):
    row = db.get(MaintenanceRequest, req_id)
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Maintenance request not found")
    row.status = payload.status
    if payload.assigned_to is not None:
        row.assigned_to = payload.assigned_to
    log_audit(db, current_user, f"Maintenance → {payload.status}", "Maintenance", row.id)
    db.commit()
    db.refresh(row)
    return MaintenanceOut.model_validate(row)
