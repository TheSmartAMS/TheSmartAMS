"""Idempotent database seeder mirroring initial institutional data with Argon2id hashes and HMAC Smart IDs."""

from datetime import datetime, timezone
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import hash_password, sign_qr_token
from app.models.entities import (
    AdmissionApplication,
    AssignmentItem,
    AssignmentSubmission,
    AttendanceRecord,
    AttendanceSession,
    AuditLog,
    Book,
    BookIssue,
    BusRoute,
    CampusEvent,
    CampusRoom,
    Certificate,
    ClubMembership,
    CoAssessmentMapping,
    CoStudentScore,
    CourseOutcome,
    Department,
    EventRegistration,
    ExamSchedule,
    Faculty,
    FacultyConstraint,
    FeeAccount,
    FeePayment,
    HostelBlock,
    InstitutionSetting,
    InventoryItem,
    LeaveRequest,
    LibraryVisit,
    MaintenanceRequest,
    Notification,
    PlacementDrive,
    ResearchRecord,
    ScanDevice,
    ScanEvent,
    Student,
    StudentClub,
    Subject,
    TimetableSlot,
    User,
)


DEPARTMENTS_SEED = [
    {"code": "CSE", "name": "CSE", "full_name": "Computer Science & Engineering", "hod": "Dr. R. Senthil Kumar", "faculty_count": 52, "student_count": 480, "programs": ["B.E. CSE", "M.E. CSE", "Ph.D."], "description": "A premier department focusing on computing, algorithms, software engineering and emerging technologies.", "established": 1998, "vision": "To be a globally recognized center of excellence in computer science education and research.", "mission": "Empower students with cutting-edge computing knowledge, ethical values and innovation-driven mindset."},
    {"code": "IT", "name": "IT", "full_name": "Information Technology", "hod": "Dr. K. Lavanya", "faculty_count": 38, "student_count": 360, "programs": ["B.Tech IT", "M.Tech IT"], "description": "Bridging the gap between business needs and technology solutions through innovative IT education.", "established": 2001, "vision": "To produce industry-ready IT professionals with global competencies.", "mission": "Deliver quality education in information technology with emphasis on practical skills."},
    {"code": "AIDS", "name": "AIDS", "full_name": "Artificial Intelligence & Data Science", "hod": "Dr. M. Priya", "faculty_count": 28, "student_count": 240, "programs": ["B.E. AIDS"], "description": "Pioneering department dedicated to AI, machine learning, and data-driven decision making.", "established": 2020, "vision": "To lead the AI revolution through education, research and innovation.", "mission": "Cultivate AI professionals who transform data into intelligent solutions."},
    {"code": "AIML", "name": "AIML", "full_name": "Artificial Intelligence & Machine Learning", "hod": "Dr. S. Arumugam", "faculty_count": 26, "student_count": 220, "programs": ["B.E. AIML"], "description": "Focused on the foundations and applications of machine intelligence and learning systems.", "established": 2021, "vision": "To excel in AI & ML education and research for societal impact.", "mission": "Build competent engineers in AI and ML with strong fundamentals."},
    {"code": "ECE", "name": "ECE", "full_name": "Electronics & Communication Engineering", "hod": "Dr. V. Krishnamurthy", "faculty_count": 45, "student_count": 420, "programs": ["B.E. ECE", "M.E. ECE"], "description": "Driving innovation in electronics, communication systems and signal processing.", "established": 1999, "vision": "To be a leader in electronics and communication education and research.", "mission": "Equip students with strong fundamentals and practical skills in ECE."},
    {"code": "EEE", "name": "EEE", "full_name": "Electrical & Electronics Engineering", "hod": "Dr. P. Saravanan", "faculty_count": 40, "student_count": 360, "programs": ["B.E. EEE", "M.E. PSE"], "description": "Powering the future through electrical systems, power electronics and renewable energy.", "established": 1997, "vision": "Excellence in electrical engineering education and sustainable energy research.", "mission": "Develop engineers who solve real-world electrical and energy problems."},
    {"code": "MECH", "name": "MECH", "full_name": "Mechanical Engineering", "hod": "Dr. B. Subramanian", "faculty_count": 48, "student_count": 400, "programs": ["B.E. MECH", "M.E. Thermal"], "description": "Designing and building the machines that power industry and innovation.", "established": 1996, "vision": "To be a hub of mechanical engineering innovation and excellence.", "mission": "Produce mechanical engineers with design thinking and manufacturing expertise."},
    {"code": "CIVIL", "name": "CIVIL", "full_name": "Civil Engineering", "hod": "Dr. N. Dinesh", "faculty_count": 42, "student_count": 320, "programs": ["B.E. CIVIL", "M.E. Structural"], "description": "Building the infrastructure of tomorrow with sustainable and smart engineering.", "established": 1998, "vision": "Sustainable infrastructure development through civil engineering excellence.", "mission": "Train civil engineers to build safe, sustainable and smart infrastructure."},
]

SUBJECTS_SEED = [
    ("MA501", "Discrete Mathematics", 4, 1), ("CS501", "Programming in C", 4, 1),
    ("CS502", "Data Structures", 4, 2), ("CS503", "Object Oriented Programming", 3, 2),
    ("CS601", "Database Management Systems", 4, 3), ("CS602", "Operating Systems", 4, 4),
    ("CS603", "Computer Networks", 4, 5), ("CS701", "Software Engineering", 3, 6),
    ("CS702", "Web Technologies", 4, 6), ("CS703", "Artificial Intelligence", 4, 7),
    ("CS801", "Cloud Computing", 3, 7), ("CS802", "Cyber Security", 3, 8),
    ("CS803", "Machine Learning", 4, 7), ("CS804", "Big Data Analytics", 4, 8),
    ("IT501", "Web Programming", 4, 1), ("IT601", "Data Warehousing & Mining", 4, 5),
    ("AI501", "Foundations of AI", 4, 1), ("AI601", "Deep Learning", 4, 5),
    ("EC501", "Circuit Theory", 4, 1), ("EC601", "Digital Signal Processing", 4, 5),
    ("EE501", "Electrical Machines", 4, 2), ("ME501", "Engineering Thermodynamics", 4, 2),
    ("CE501", "Structural Analysis", 4, 3),
]

FACULTY_NAMES = [
    "Dr. R. Senthil Kumar", "Dr. K. Lavanya", "Prof. A. Venkatesh", "Dr. S. Bhuvana",
    "Prof. M. Rajesh", "Dr. P. Kavitha", "Dr. V. Anand", "Prof. T. Suresh",
    "Dr. N. Gayathri", "Prof. R. Mahesh", "Dr. C. Deepika", "Prof. K. Senthil",
    "Dr. L. Suresh", "Prof. S. Priya", "Dr. G. Anitha", "Prof. J. Karthik",
    "Dr. R. Vijay", "Prof. B. Suganya", "Dr. M. Dinesh", "Prof. H. Arumugam",
    "Dr. S. Kumaresan", "Prof. P. Janaki", "Dr. D. Rajkumar", "Prof. V. Mohan",
    "Dr. K. Ezhilarasi", "Prof. S. Surya", "Dr. T. Srinivasan", "Prof. R. Prabhu",
    "Dr. N. Meena", "Prof. C. Venkat",
]

FIRST_NAMES = [
    "Arjun", "Karthik", "Vignesh", "Dinesh", "Praveen", "Suriya", "Vishnu", "Harish", "Manoj", "Rahul",
    "Arun", "Kishore", "Sanjay", "Gokul", "Ashwin", "Barath", "Ragul", "Sakthi", "Naveen", "Pranav",
    "Anu", "Divya", "Kavya", "Priya", "Sneha", "Aishwarya", "Lakshmi", "Bhavana", "Harini", "Janani",
    "Madhumitha", "Nisha", "Pooja", "Riya", "Swetha", "Tanvi", "Vaishnavi", "Yamuna", "Zara", "Abirami",
    "Deepa", "Keerthana", "Meena", "Nithya", "Oviya", "Preethi", "Ramya", "Saranya", "Thara", "Uma",
    "Aditya", "Balaji", "Chandru", "Deva", "Easwar", "Faisal", "Giri", "Hari", "Irfan", "Jeeva",
    "Kamal", "Logesh", "Mani", "Naresh", "Omar", "Prabu", "Qasim", "Ramesh", "Sathish", "Thamizh",
    "Udhay", "Vimal", "Wasim", "Yogi", "Aarthi", "Brindha", "Chitra", "Deepika", "Eshwari", "Fathima",
    "Gomathi", "Hema", "Indhu", "Jeya", "Karthika", "Latha", "Malathi", "Nandhini", "Ooha", "Pavithra",
    "Radha", "Shalini", "Thilaga", "Usha", "Vani", "Yogitha", "Akhil", "Bala", "Chinna", "Dhanush",
]

LAST_NAMES = [
    "Kumar", "Raj", "Sharma", "Reddy", "Nair", "Pillai", "Iyer", "Menon", "Naidu", "Gupta",
    "Singh", "Verma", "Rao", "Murthy", "Subramaniam", "Krishnan", "Ramachandran", "Venkatesan",
    "Lakshmanan", "Chandran", "Padmanabhan", "Anantharaman", "Srinivasan", "Ramanathan", "Ganesan",
]

BOOKS_SEED = [
    ("BK001", "Introduction to Algorithms", "Cormen, Leiserson, Rivest, Stein", "978-0262033848", "Computer Science", 12, 7, "A-01"),
    ("BK002", "Operating System Concepts", "Silberschatz, Galvin, Gagne", "978-1118063330", "Computer Science", 10, 4, "A-02"),
    ("BK003", "Database System Concepts", "Silberschatz, Korth, Sudarshan", "978-0073523323", "Computer Science", 8, 3, "A-03"),
    ("BK004", "Computer Networks", "Andrew S. Tanenbaum", "978-0132126953", "Computer Science", 10, 6, "A-04"),
    ("BK005", "Artificial Intelligence: A Modern Approach", "Russell, Norvig", "978-0136042594", "AI", 6, 2, "B-01"),
    ("BK006", "Deep Learning", "Ian Goodfellow, Yoshua Bengio", "978-0262035613", "AI", 5, 1, "B-02"),
    ("BK007", "Pattern Recognition and ML", "Christopher Bishop", "978-0387310732", "AI", 4, 2, "B-03"),
    ("BK008", "Data Structures and Algorithms", "Mark Allen Weiss", "978-0321370115", "Computer Science", 10, 5, "A-05"),
    ("BK009", "Signals and Systems", "Oppenheim, Willsky", "978-0138147570", "Electronics", 8, 4, "C-01"),
    ("BK010", "Digital Design", "M. Morris Mano", "978-0132774208", "Electronics", 6, 3, "C-02"),
    ("BK011", "Electric Machinery Fundamentals", "Stephen J. Chapman", "978-0073529547", "Electrical", 7, 4, "D-01"),
    ("BK012", "Engineering Thermodynamics", "P.K. Nag", "978-0071327639", "Mechanical", 8, 5, "E-01"),
    ("BK013", "Strength of Materials", "R.K. Bansal", "978-8174092217", "Civil", 6, 3, "F-01"),
    ("BK014", "Reinforcement Learning", "Sutton, Barto", "978-0262193986", "AI", 4, 2, "B-04"),
    ("BK015", "Clean Code", "Robert C. Martin", "978-0132350884", "Software Engineering", 8, 3, "A-06"),
    ("BK016", "Design Patterns", "Gamma, Helm, Johnson, Vlissides", "978-0201633610", "Software Engineering", 6, 4, "A-07"),
    ("BK017", "The Pragmatic Programmer", "Hunt, Thomas", "978-0201616224", "Software Engineering", 5, 2, "A-08"),
    ("BK018", "Structure and Interpretation of Computer Programs", "Abelson, Sussman", "978-0262510875", "Computer Science", 4, 3, "A-09"),
    ("BK019", "Compilers: Principles, Techniques, and Tools", "Aho, Lam, Sethi, Ullman", "978-0321486813", "Computer Science", 5, 2, "A-10"),
    ("BK020", "Computer Organization and Design", "Patterson, Hennessy", "978-0124077263", "Computer Science", 7, 4, "A-11"),
    ("BK021", "Information Theory and Reliable Communication", "Robert G. Gallager", "978-0471290313", "Electronics", 3, 2, "C-03"),
    ("BK022", "Fluid Mechanics", "Frank M. White", "978-0073529349", "Mechanical", 6, 3, "E-02"),
    ("BK023", "Concrete Technology", "M.S. Shetty", "978-8121900034", "Civil", 5, 3, "F-02"),
    ("BK024", "Power Electronics", "P.S. Bimbhra", "978-8174092828", "Electrical", 5, 2, "D-02"),
    ("BK025", "Wireless Communications", "Andrea Goldsmith", "978-0521112638", "Electronics", 4, 2, "C-04"),
    ("BK026", "Machine Learning Yearning", "Andrew Ng", "978-1708801234", "AI", 5, 1, "B-05"),
    ("BK027", "Python for Data Analysis", "Wes McKinney", "978-1491957660", "Data Science", 8, 3, "B-06"),
    ("BK028", "Hands-On ML with Scikit-Learn, Keras, and TensorFlow", "Aurélien Géron", "978-1492032649", "AI", 6, 2, "B-07"),
    ("BK029", "Engineering Mathematics", "B.S. Grewal", "978-8174092231", "Mathematics", 10, 5, "G-01"),
    ("BK030", "Discrete Mathematics and Its Applications", "Kenneth H. Rosen", "978-0073383095", "Mathematics", 8, 4, "G-02"),
]

DEMO_USERS_SEED = [
    ("U1", "admin", "admin123", "admin", "Rajesh Kumar", "admin@smartams.edu.in", "+919876543210", "#1e3152", None, None),
    ("U2", "principal", "principal123", "principal", "Dr. S. Murugesan", "principal@smartams.edu.in", "+919876543211", "#1e3152", None, None),
    ("U3", "chairman", "chairman123", "chairman", "Dr. V. Ramanathan", "chairman@smartams.edu.in", "+919876543212", "#1e3152", None, None),
    ("U4", "hr001", "hr123", "hr_placement", "Dr. K. Priya", "hr@smartams.edu.in", "+919876543213", "#1735e1", None, "CSE"),
    ("U5", "faculty001", "faculty123", "faculty", "Dr. R. Senthil Kumar", "faculty001@smartams.edu.in", "+919876543214", "#3366ff", None, "CSE"),
    ("U6", "student001", "student123", "student", "Arjun Kumar", "TSAMS23CSE001@smartams.edu.in", "+919876543215", "#3366ff", "TSAMS23CSE001", "CSE"),
    ("U7", "parent001", "parent123", "parent", "Demo Parent", "parent001@smartams.edu.in", "+919876543216", "#d29613", "TSAMS23CSE001", None),
    ("U8", "library001", "library123", "librarian", "S. Bhuvana", "library@smartams.edu.in", "+919876543217", "#15803d", None, None),
    ("U9", "warden001", "warden123", "hostel_warden", "Prof. M. Rajesh", "warden@smartams.edu.in", "+919876543218", "#b91c1c", None, None),
    ("U10", "transport001", "transport123", "transport_manager", "T. Suresh", "transport@smartams.edu.in", "+919876543219", "#5a8cff", None, None),
]


def _dept_from_subject_code(code: str) -> str:
    if code.startswith("IT"):
        return "IT"
    if code.startswith("AI6"):
        return "AIML"
    if code.startswith("AI"):
        return "AIDS"
    if code.startswith("EC"):
        return "ECE"
    if code.startswith("EE"):
        return "EEE"
    if code.startswith("ME"):
        return "MECH"
    if code.startswith("CE"):
        return "CIVIL"
    return "CSE"


def _grade(total: int) -> str:
    if total >= 90:
        return "O"
    if total >= 80:
        return "A+"
    if total >= 70:
        return "A"
    if total >= 60:
        return "B+"
    if total >= 50:
        return "B"
    return "U"


def _semester_results(subjects_all: list[dict], dept: str, cgpa: float, arrear_count: int) -> list[dict]:
    dept_subjects = [s for s in subjects_all if s["department_code"] in (dept, "CSE")][:6]
    results = []
    for sem in range(1, 9):
        subj_rows = []
        for si, subj in enumerate(dept_subjects):
            internal = 15 + (cgpa * 3) + ((si + sem) % 10)
            external = 30 + (cgpa * 5) + ((si * sem) % 15)
            total = min(100, round(internal + external))
            has_arrear = arrear_count > 0 and sem >= 6 and si == 2
            res = "FAIL" if has_arrear else "PASS"
            subj_rows.append({
                "code": subj["code"],
                "name": subj["name"],
                "credits": subj["credits"],
                "internal": round(internal),
                "external": round(external),
                "total": total,
                "grade": "U" if res == "FAIL" else _grade(total),
                "result": res,
            })
        credits = sum(s["credits"] for s in subj_rows)
        gpa = max(5.0, min(10.0, round(cgpa + (((sem * 7) % 5) - 2) * 0.1, 2)))
        results.append({
            "semester": sem,
            "subjects": subj_rows,
            "gpa": gpa,
            "credits": credits,
            "result": "FAIL" if any(s["result"] == "FAIL" for s in subj_rows) else "PASS",
        })
    return results


def compute_drive_eligibility(drive: PlacementDrive, students: list[Student]) -> None:
    eligible: list[str] = []
    not_eligible: list[dict] = []
    for s in students:
        if s.department_code not in drive.eligible_depts:
            not_eligible.append({"regNo": s.register_no, "name": s.name, "reason": f"Department {s.department_code} not eligible"})
            continue
        if s.batch != drive.batch:
            not_eligible.append({"regNo": s.register_no, "name": s.name, "reason": f"Batch {s.batch} not matching"})
            continue
        reasons = []
        if s.cgpa < drive.min_cgpa:
            reasons.append(f"CGPA {s.cgpa} < {drive.min_cgpa}")
        if s.arrear_count > drive.max_arrears:
            reasons.append(f"Arrears {s.arrear_count} > {drive.max_arrears}")
        if s.tenth_marks < drive.min_tenth:
            reasons.append(f"10th {s.tenth_marks}% < {drive.min_tenth}%")
        if s.twelfth_marks < drive.min_twelfth:
            reasons.append(f"12th {s.twelfth_marks}% < {drive.min_twelfth}%")
        if reasons:
            not_eligible.append({"regNo": s.register_no, "name": s.name, "reason": ", ".join(reasons)})
        else:
            eligible.append(s.register_no)
    drive.eligible_students = eligible
    drive.not_eligible_students = not_eligible


def seed_phase2_data(db: Session) -> None:
    """Idempotently seed Phase 2 Academic & ERP tables without touching Phase 1 records."""
    students = list(db.scalars(select(Student)).all())
    if not students:
        return

    if db.scalar(select(ExamSchedule.id).limit(1)) is None:
        for ex in [
            ExamSchedule(id="EX1", title="Semester VII Internal Assessment", subject_code="CS703", subject_name="Artificial Intelligence", department_code="CSE", semester=7, exam_date="2026-08-28", time="09:00-12:00", hall="Exam Hall-1", mode="Offline", max_marks=100, status="upcoming"),
            ExamSchedule(id="EX2", title="Semester VII Internal Assessment", subject_code="CS801", subject_name="Cloud Computing", department_code="CSE", semester=7, exam_date="2026-08-29", time="09:00-12:00", hall="Exam Hall-2", mode="Offline", max_marks=100, status="upcoming"),
            ExamSchedule(id="EX3", title="Semester VII Internal Assessment", subject_code="CS803", subject_name="Machine Learning", department_code="CSE", semester=7, exam_date="2026-08-30", time="09:00-12:00", hall="Exam Hall-1", mode="Offline", max_marks=100, status="upcoming"),
            ExamSchedule(id="EX4", title="Semester V Internal Assessment", subject_code="IT601", subject_name="Data Warehousing & Mining", department_code="IT", semester=5, exam_date="2026-08-29", time="09:00-12:00", hall="Exam Hall-3", mode="Offline", max_marks=100, status="upcoming"),
            ExamSchedule(id="EX5", title="Semester V Internal Assessment", subject_code="AI601", subject_name="Deep Learning", department_code="AIML", semester=5, exam_date="2026-08-30", time="09:00-12:00", hall="Exam Hall-3", mode="Offline", max_marks=100, status="upcoming"),
        ]:
            db.add(ex)

    if db.scalar(select(AssignmentItem.id).limit(1)) is None:
        for a in [
            AssignmentItem(id="A1", title="AI Assignment 3 — Search Algorithms", subject="CS703", department_code="CSE", semester=7, section="A", due_date="2026-08-10", faculty="Dr. R. Senthil Kumar", max_marks=20, description="Implement A* and Minimax search with heuristic evaluation."),
            AssignmentItem(id="A2", title="ML Project — Image Classification", subject="CS803", department_code="CSE", semester=7, section="A", due_date="2026-08-15", faculty="Dr. M. Priya", max_marks=50, description="Train and evaluate CNN classifier on benchmark dataset."),
            AssignmentItem(id="A3", title="Cloud Lab — Deploy Microservices", subject="CS801", department_code="CSE", semester=7, section="A", due_date="2026-08-08", faculty="Dr. R. Senthil Kumar", max_marks=30, description="Containerize and deploy FastAPI + Postgres services."),
        ]:
            db.add(a)
        db.flush()
        db.add(AssignmentSubmission(assignment_id="A1", student_reg_no="TSAMS23CSE001", status="submitted", submitted_at="2026-08-04T14:10:00+00:00"))
        db.add(AssignmentSubmission(assignment_id="A3", student_reg_no="TSAMS23CSE001", status="graded", obtained_marks=28, submitted_at="2026-08-02T11:30:00+00:00", remarks="Clean deployment and documentation"))

    if db.scalar(select(FeeAccount.student_reg_no).limit(1)) is None:
        for idx, s in enumerate(students):
            has_hostel = bool(s.hostel_block)
            has_bus = bool(s.bus_no)
            hostel_total = 45000 if has_hostel else 0
            hostel_paid = (30000 if s.register_no == "TSAMS23CSE001" else (45000 if idx % 3 != 0 else 30000)) if has_hostel else 0
            bus_total = 24000 if has_bus else 0
            bus_paid = 24000 if has_bus else 0
            lab_paid = 6000 if s.register_no == "TSAMS23CSE001" or idx % 5 == 0 else 9000
            db.add(FeeAccount(
                student_reg_no=s.register_no,
                student_name=s.name,
                department_code=s.department_code,
                tuition_total=85000,
                tuition_paid=85000,
                exam_total=5000,
                exam_paid=5000,
                library_total=2000,
                library_paid=2000,
                lab_total=9000,
                lab_paid=lab_paid,
                hostel_total=hostel_total,
                hostel_paid=hostel_paid,
                transport_total=bus_total,
                transport_paid=bus_paid,
            ))
            db.add(FeePayment(
                id=f"FP-{s.register_no}-01",
                student_reg_no=s.register_no,
                component="tuition",
                amount=85000,
                mode="UPI",
                transaction_id=f"TXN-{s.register_no[-6:]}-01",
                paid_at="2026-06-18",
            ))

    if db.scalar(select(HostelBlock.block).limit(1)) is None:
        for h in [
            HostelBlock(block="Block-A", type="Boys", capacity=120, occupied=108, warden="Prof. M. Rajesh"),
            HostelBlock(block="Block-B", type="Boys", capacity=100, occupied=89, warden="Prof. M. Rajesh"),
            HostelBlock(block="Block-C", type="Boys", capacity=80, occupied=72, warden="Prof. M. Rajesh"),
            HostelBlock(block="Block-G1", type="Girls", capacity=100, occupied=95, warden="Dr. S. Bhuvana"),
            HostelBlock(block="Block-G2", type="Girls", capacity=80, occupied=76, warden="Dr. S. Bhuvana"),
        ]:
            db.add(h)

    if db.scalar(select(BusRoute.bus_no).limit(1)) is None:
        for b in [
            BusRoute(bus_no="BUS-01", driver="Murugan", route="Salem → College", stops=["Main Bus Stand", "Railway Station", "Five Roads", "College"], capacity=50, occupied=42),
            BusRoute(bus_no="BUS-02", driver="Sakthivel", route="Erode → College", stops=["Erode Junction", "Perundurai", "Chithode", "College"], capacity=50, occupied=38),
            BusRoute(bus_no="BUS-03", driver="Ramesh", route="Coimbatore → College", stops=["Gandhipuram", "Saravanampatti", "Karpagam", "College"], capacity=55, occupied=45),
            BusRoute(bus_no="BUS-04", driver="Anbu", route="Dharmapuri → College", stops=["Dharmapuri Bus Stand", "Palacode", "Pennagaram", "College"], capacity=45, occupied=31),
            BusRoute(bus_no="BUS-05", driver="Velu", route="Namakkal → College", stops=["Namakkal Bus Stand", "Mohanur", "Pudansandai", "College"], capacity=45, occupied=29),
            BusRoute(bus_no="BUS-06", driver="Senthil", route="Attur → College", stops=["Attur Bus Stand", "Gangavalli", "Thammampatti", "College"], capacity=40, occupied=24),
            BusRoute(bus_no="BUS-07", driver="Karthik", route="Salem → College", stops=["Main Bus Stand", "New Bus Stand", "Lakshmi Nagar", "College"], capacity=50, occupied=40),
            BusRoute(bus_no="BUS-08", driver="Prabhu", route="Rasipuram → College", stops=["Rasipuram", "Vazhapadi", "Belur", "College"], capacity=40, occupied=27),
        ]:
            db.add(b)

    if db.scalar(select(AdmissionApplication.id).limit(1)) is None:
        for adm in [
            AdmissionApplication(id="ADM001", applicant_name="Rahul Sharma", email="rahul.sharma@example.com", phone="+919840011223", department_code="CSE", program="B.E. CSE", tenth_marks=91.5, twelfth_marks=89.0, status="verified", applied_date="2026-08-01"),
            AdmissionApplication(id="ADM002", applicant_name="Sneha Reddy", email="sneha.reddy@example.com", phone="+919840044556", department_code="AIDS", program="B.E. AIDS", tenth_marks=88.0, twelfth_marks=86.5, status="pending", applied_date="2026-08-02"),
            AdmissionApplication(id="ADM003", applicant_name="Vignesh Kumar", email="vignesh.k@example.com", phone="+919840077889", department_code="IT", program="B.Tech IT", tenth_marks=85.0, twelfth_marks=84.0, status="verified", applied_date="2026-08-03"),
        ]:
            db.add(adm)

    if db.scalar(select(InventoryItem.id).limit(1)) is None:
        for inv in [
            InventoryItem(id="INV001", name="Dell Desktop Computer", category="Computers", asset_id="AST-PC-001", location="Computer Lab-1", condition="good", quantity=40),
            InventoryItem(id="INV002", name="Epson Projector", category="Projectors", asset_id="AST-PRJ-001", location="Room 201", condition="good", quantity=1),
            InventoryItem(id="INV003", name="Oscilloscope", category="Lab Equipment", asset_id="AST-LAB-001", location="ECE Lab", condition="good", quantity=15),
            InventoryItem(id="INV004", name="Student Desk", category="Furniture", asset_id="AST-FUR-001", location="Classroom 101", condition="fair", quantity=45),
            InventoryItem(id="INV005", name="Cisco Router", category="Network Equipment", asset_id="AST-NET-001", location="Server Room", condition="good", quantity=5),
            InventoryItem(id="INV006", name="Cricket Kit", category="Sports Equipment", asset_id="AST-SPT-001", location="Sports Room", condition="fair", quantity=10),
            InventoryItem(id="INV007", name="NVIDIA RTX 4090 GPU", category="Lab Equipment", asset_id="AST-LAB-002", location="AI Lab", condition="good", quantity=8),
            InventoryItem(id="INV008", name="HP Laser Printer", category="Computers", asset_id="AST-PC-002", location="Library", condition="good", quantity=3),
        ]:
            db.add(inv)

    if db.scalar(select(MaintenanceRequest.id).limit(1)) is None:
        for m in [
            MaintenanceRequest(id="MNT001", category="Electrical", description="Tube light not working in Room 203", location="CSE Block, Room 203", status="open", reported_date="2026-08-03"),
            MaintenanceRequest(id="MNT002", category="Computer", description="PC-15 in Lab-1 not booting", location="Computer Lab-1", status="assigned", reported_date="2026-08-02", assigned_to="IT Support"),
            MaintenanceRequest(id="MNT003", category="Plumbing", description="Water leakage in hostel washroom", location="Hostel Block-A, Floor 2", status="in_progress", reported_date="2026-08-01", assigned_to="Plumbing Team"),
            MaintenanceRequest(id="MNT004", category="Furniture", description="Broken chair in classroom", location="Room 105", status="completed", reported_date="2026-07-28"),
            MaintenanceRequest(id="MNT005", category="Network", description="Wi-Fi slow in library", location="Central Library", status="open", reported_date="2026-08-04"),
        ]:
            db.add(m)

    if db.scalar(select(AttendanceSession.id).limit(1)) is None:
        today = datetime.now(timezone.utc).date().isoformat()
        sess = AttendanceSession(
            id="ATT-SEED-001",
            department_code="CSE",
            year=4,
            semester=7,
            section="A",
            subject_code="CS703",
            faculty_username="faculty001",
            date=today,
            period=1,
            status="completed",
            created_at=f"{today}T09:00:00+00:00",
            ended_at=f"{today}T09:50:00+00:00",
        )
        db.add(sess)
        db.flush()
        cse_a = [s for s in students if s.department_code == "CSE" and s.section == "A"]
        for idx, s in enumerate(cse_a):
            db.add(AttendanceRecord(
                session_id=sess.id,
                student_reg_no=s.register_no,
                student_name=s.name,
                status="absent" if idx % 6 == 5 else "present",
                marked_via="qr",
                marked_at=f"{today}T09:05:00+00:00",
            ))

    db.commit()


def seed_phase3_data(db: Session) -> None:
    """Idempotently seed Phase 3 rooms, faculty constraints, CO/PO mappings, and book tags."""
    if db.scalar(select(CampusRoom.code).limit(1)) is None:
        rooms = [
            CampusRoom(code="CSE-301", name="CSE Lecture Hall 301", room_type="classroom", capacity=70, department_code="CSE"),
            CampusRoom(code="CSE-302", name="CSE Lecture Hall 302", room_type="classroom", capacity=70, department_code="CSE"),
            CampusRoom(code="CSE-303", name="CSE Lecture Hall 303", room_type="classroom", capacity=65, department_code="CSE"),
            CampusRoom(code="CSE-304", name="CSE Lecture Hall 304", room_type="classroom", capacity=65, department_code="CSE"),
            CampusRoom(code="ML-LAB-1", name="Machine Learning Lab 1", room_type="lab", capacity=60, department_code="CSE"),
            CampusRoom(code="AI-LAB-1", name="Artificial Intelligence Lab", room_type="lab", capacity=60, department_code="AIDS"),
            CampusRoom(code="CLOUD-LAB", name="Cloud Computing Lab", room_type="lab", capacity=60, department_code="CSE"),
            CampusRoom(code="IT-201", name="IT Lecture Hall 201", room_type="classroom", capacity=65, department_code="IT"),
            CampusRoom(code="ECE-101", name="ECE Lecture Hall 101", room_type="classroom", capacity=70, department_code="ECE"),
            CampusRoom(code="SEM-HALL", name="Main Seminar Hall", room_type="seminar_hall", capacity=120, department_code=None),
        ]
        for r in rooms:
            db.add(r)

    if db.scalar(select(FacultyConstraint.faculty_id).limit(1)) is None:
        all_fac = db.scalars(select(Faculty)).all()
        for idx, f in enumerate(all_fac):
            max_h = 12 if f.designation == "Professor" else (14 if f.designation == "Associate Professor" else 16)
            unavail = ["Monday:1"] if idx % 5 == 4 else (["Saturday:8"] if idx % 4 == 3 else [])
            db.add(FacultyConstraint(
                faculty_id=f.id,
                max_weekly_hours=max_h,
                min_weekly_hours=4,
                preferred_subjects=list(f.subjects or []),
                unavailable_slots=unavail,
            ))

    # Populate book keyword tags if missing
    book_tags_map = {
        "Computer Science": ["algorithms", "data structures", "operating systems", "databases", "networks", "c", "compilers", "software"],
        "AI": ["artificial intelligence", "machine learning", "deep learning", "neural networks", "python", "reinforcement learning", "nlp"],
        "Data Science": ["python", "data science", "analytics", "pandas", "statistics", "big data", "sql"],
        "Software Engineering": ["clean code", "design patterns", "react", "javascript", "node.js", "architecture", "git"],
        "Electronics": ["signals", "systems", "digital design", "wireless", "vlsi", "communication"],
        "Electrical": ["electrical machines", "power electronics", "circuits", "control"],
        "Mechanical": ["thermodynamics", "fluid mechanics", "design", "heat transfer"],
        "Civil": ["strength of materials", "concrete", "structural analysis"],
        "Mathematics": ["discrete mathematics", "linear algebra", "probability", "calculus"],
    }
    for b in db.scalars(select(Book)).all():
        if not b.tags:
            base = book_tags_map.get(b.category, [b.category.lower()])
            title_words = [w.strip(".,:").lower() for w in b.title.split() if len(w) > 3]
            b.tags = list(dict.fromkeys(base + title_words))

    # Seed Course Outcomes + Question-to-CO Mappings + Sample Student Scores
    if db.scalar(select(CourseOutcome.id).limit(1)) is None:
        co_defs = [
            ("CS703", "CO1", "Formulate state-space search and heuristic problem-solving agents", "Apply", {"PO1": 3, "PO2": 3, "PO3": 2}),
            ("CS703", "CO2", "Apply propositional and first-order logic for knowledge representation", "Apply", {"PO1": 3, "PO2": 2, "PO4": 2}),
            ("CS703", "CO3", "Design probabilistic reasoning models and Bayesian networks", "Analyze", {"PO1": 2, "PO2": 3, "PO5": 2}),
            ("CS703", "CO4", "Evaluate planning, constraint satisfaction, and adversarial game search", "Evaluate", {"PO2": 3, "PO3": 3, "PO12": 1}),
            ("CS803", "CO1", "Analyze supervised regression and classification algorithms", "Analyze", {"PO1": 3, "PO2": 3, "PO5": 2}),
            ("CS803", "CO2", "Design ensemble learning and support vector models", "Create", {"PO1": 2, "PO3": 3, "PO5": 3}),
            ("CS803", "CO3", "Apply unsupervised clustering and dimensionality reduction", "Apply", {"PO2": 3, "PO4": 2, "PO5": 2}),
            ("CS801", "CO1", "Explain cloud service models, virtualization, and containerization", "Understand", {"PO1": 3, "PO5": 2}),
            ("CS801", "CO2", "Architect scalable microservices on cloud infrastructure", "Create", {"PO3": 3, "PO5": 3, "PO11": 2}),
        ]
        for subj, co, desc_txt, bloom, po_map in co_defs:
            db.add(CourseOutcome(
                id=f"{subj}-{co}",
                subject_code=subj,
                co_code=co,
                description=desc_txt,
                bloom_level=bloom,
                target_threshold_pct=60.0,
                target_student_pct=60.0,
                po_mappings=po_map,
            ))
        db.flush()

        mappings_seed = [
            ("CS703", "IA1", "internal", "Q1", "CO1", 20.0),
            ("CS703", "IA1", "internal", "Q2", "CO2", 20.0),
            ("CS703", "IA2", "internal", "Q1", "CO3", 20.0),
            ("CS703", "EndSem", "external", "Part-B1", "CO1", 25.0),
            ("CS703", "EndSem", "external", "Part-B2", "CO2", 25.0),
            ("CS703", "EndSem", "external", "Part-B3", "CO3", 25.0),
            ("CS703", "EndSem", "external", "Part-B4", "CO4", 25.0),
            ("CS803", "IA1", "internal", "Q1", "CO1", 25.0),
            ("CS803", "IA2", "internal", "Q1", "CO2", 25.0),
            ("CS803", "EndSem", "external", "Part-B1", "CO3", 50.0),
            ("CS801", "IA1", "internal", "Q1", "CO1", 25.0),
            ("CS801", "EndSem", "external", "Part-B1", "CO2", 50.0),
        ]
        mapping_objs: list[CoAssessmentMapping] = []
        for subj, aname, atype, qno, co, maxm in mappings_seed:
            m = CoAssessmentMapping(
                subject_code=subj,
                assessment_name=aname,
                assessment_type=atype,
                question_no=qno,
                co_code=co,
                max_marks=maxm,
            )
            db.add(m)
            mapping_objs.append(m)
        db.flush()

        cse_students = db.scalars(select(Student).where(Student.department_code == "CSE")).all()
        for s_idx, stu in enumerate(cse_students):
            perf_factor = max(0.35, min(0.96, stu.cgpa / 10.0))
            for m_idx, m in enumerate(mapping_objs):
                jitter = (((s_idx * 3 + m_idx * 5) % 9) - 4) * 0.03
                ratio = max(0.25, min(0.98, perf_factor + jitter))
                db.add(CoStudentScore(
                    mapping_id=m.id,
                    student_reg_no=stu.register_no,
                    obtained_marks=round(m.max_marks * ratio, 1),
                ))

    db.commit()


def seed_phase4b_data(db: Session) -> None:
    """Idempotently seed Phase 4B research, campus events, student clubs, and institution settings."""
    now_iso = datetime.now(timezone.utc).isoformat()

    if db.scalar(select(InstitutionSetting.id).limit(1)) is None:
        db.add(InstitutionSetting(
            id="default",
            institution_name="THE SMART AMS",
            academic_year="2026-2027",
            current_semester_mode="odd",
            attendance_threshold_pct=75.0,
            updated_at=now_iso,
            updated_by="system",
        ))

    if db.scalar(select(ResearchRecord.id).limit(1)) is None:
        research_seed = [
            ("RES01", "Deep Learning Approach for Early Diabetes Detection", "Publication", "Dr. M. Priya", "AIDS", 2025),
            ("RES02", "IoT-Based Smart Agriculture Monitoring System", "Project", "Prof. A. Venkatesh", "ECE", 2025),
            ("RES03", "Adversarial Robustness in Neural Networks", "Publication", "Dr. S. Arumugam", "AIML", 2026),
            ("RES04", "Renewable Energy Integration in Smart Grids", "Project", "Dr. P. Saravanan", "EEE", 2025),
            ("RES05", "Autonomous Robot Navigation Using SLAM", "Patent", "Prof. T. Suresh", "MECH", 2024),
            ("RES06", "Sustainable Concrete with Recycled Aggregates", "Publication", "Dr. N. Dinesh", "CIVIL", 2025),
            ("RES07", "Federated Learning for Privacy-Preserving Healthcare", "Publication", "Dr. R. Senthil Kumar", "CSE", 2026),
            ("RES08", "Blockchain-Based Academic Credential Verification", "Project", "Dr. K. Lavanya", "IT", 2025),
        ]
        for rid, title, rtype, author, dept, year in research_seed:
            db.add(ResearchRecord(
                id=rid, title=title, type=rtype, author=author,
                department_code=dept, year=year, created_at=now_iso,
            ))

    if db.scalar(select(CampusEvent.id).limit(1)) is None:
        events_seed = [
            ("E1", "Smart India Hackathon 2026", "Hackathon", "2026-08-15", "Innovation Centre", "48-hour national-level hackathon for innovative tech solutions.", "Coding Club", "upcoming"),
            ("E2", "Placement Drive — InnovateX", "Placement", "2026-08-25", "Placement Hall-1", "Final placement drive for 2027 graduating batch.", "HR & Placement Cell", "upcoming"),
            ("E3", "TechnoFest 2026", "Technical Symposium", "2026-09-10", "Auditorium", "Annual technical symposium featuring paper presentations, coding contests and robotics.", "CSE Department", "upcoming"),
            ("E4", "Cultural Night — Kalakshetra", "Cultural", "2026-09-20", "Open Air Auditorium", "Grand cultural evening with music, dance and drama performances.", "Cultural Committee", "upcoming"),
            ("E5", "AI & ML Workshop", "Workshop", "2026-08-12", "Seminar Hall", "Hands-on workshop on deep learning and neural networks.", "AI Club", "upcoming"),
            ("E6", "Sports Day 2026", "Sports", "2026-10-05", "Sports Ground", "Annual athletics meet with track and field events.", "Sports Department", "upcoming"),
            ("E7", "Industry Connect Seminar", "Seminar", "2026-08-08", "Seminar Hall", "Industry leaders share insights on emerging tech trends.", "Placement Cell", "completed"),
            ("E8", "Robotics Challenge", "Competition", "2026-07-25", "Robotics Lab", "Inter-college robotics competition with obstacle courses.", "Robotics Club", "completed"),
            ("E9", "Hack the Code 2026", "Coding Contest", "2026-08-30", "Computer Lab-3", "Competitive programming contest with prizes for top performers.", "Coding Club", "upcoming"),
            ("E10", "Entrepreneurship Summit", "Summit", "2026-09-15", "Auditorium", "Summit connecting student entrepreneurs with investors and mentors.", "Entrepreneurship Club", "upcoming"),
        ]
        for eid, title, etype, edate, venue, desc, org, st in events_seed:
            db.add(CampusEvent(
                id=eid, title=title, type=etype, date=edate, venue=venue,
                description=desc, organizer=org, status=st,
            ))
        db.flush()
        if db.get(Student, "TSAMS23CSE001"):
            for eid in ("E1", "E3", "E5"):
                db.add(EventRegistration(event_id=eid, student_reg_no="TSAMS23CSE001", registered_at=now_iso))

    if db.scalar(select(StudentClub.id).limit(1)) is None:
        clubs_seed = [
            ("CL1", "Coding Club", "Technical", "Dr. R. Senthil Kumar", 320, "Competitive programming, hackathons and coding challenges."),
            ("CL2", "AI Club", "Technical", "Dr. M. Priya", 210, "Exploring artificial intelligence, ML and deep learning."),
            ("CL3", "Robotics Club", "Technical", "Prof. A. Venkatesh", 150, "Building robots and autonomous systems."),
            ("CL4", "Design Club", "Creative", "Dr. S. Bhuvana", 120, "UI/UX design, graphic design and creative visual arts."),
            ("CL5", "Photography Club", "Creative", "Prof. T. Suresh", 180, "Capturing moments — photography walks, contests and exhibitions."),
            ("CL6", "Music Club", "Cultural", "Dr. K. Lavanya", 140, "Vocal and instrumental music — bands, performances and jam sessions."),
            ("CL7", "Dance Club", "Cultural", "Prof. R. Mahesh", 110, "Choreography, cultural dance forms and stage performances."),
            ("CL8", "Entrepreneurship Club", "Professional", "Dr. V. Anand", 95, "Startup incubation, pitch sessions and entrepreneurship mentoring."),
            ("CL9", "Eco Club", "Social", "Dr. N. Gayathri", 130, "Sustainability initiatives, tree plantation and environmental awareness."),
            ("CL10", "NSS", "Social", "Prof. K. Senthil", 250, "National Service Scheme — community service and social outreach."),
            ("CL11", "NCC", "Social", "Dr. L. Suresh", 80, "National Cadet Corps — discipline, leadership and national service."),
        ]
        for cid, name, cat, coord, cnt, desc in clubs_seed:
            db.add(StudentClub(
                id=cid, name=name, category=cat, coordinator=coord,
                members_count=cnt, description=desc,
            ))
        db.flush()
        if db.get(Student, "TSAMS23CSE001"):
            for cid in ("CL1", "CL2"):
                db.add(ClubMembership(club_id=cid, student_reg_no="TSAMS23CSE001", joined_at=now_iso))

    db.commit()


def seed_database(db: Session) -> None:
    """Populate initial institutional dataset if database is empty, plus Phase 2, Phase 3 & Phase 4B tables."""
    existing_user = db.scalar(select(User.id).limit(1))
    if existing_user is not None:
        seed_phase2_data(db)
        seed_phase3_data(db)
        seed_phase4b_data(db)
        return

    # 1. Departments
    for d in DEPARTMENTS_SEED:
        db.add(Department(**d))

    # 2. Subjects
    subjects_all = []
    for code, name, credits, sem in SUBJECTS_SEED:
        dept = _dept_from_subject_code(code)
        subjects_all.append({"code": code, "name": name, "department_code": dept, "semester": sem, "credits": credits})
        db.add(Subject(code=code, name=name, department_code=dept, semester=sem, credits=credits))

    # 3. Faculty
    designations = ["Professor", "Associate Professor", "Assistant Professor", "Assistant Professor", "Lecturer"]
    quals = ["Ph.D.", "Ph.D.", "Ph.D.", "M.E.", "M.Tech."]
    specs = ["Machine Learning", "Cloud Computing", "Data Science", "IoT", "Cyber Security", "Software Engineering", "Networks", "Database Systems"]
    for i, name in enumerate(FACULTY_NAMES):
        dept = DEPARTMENTS_SEED[i % len(DEPARTMENTS_SEED)]["code"]
        db.add(Faculty(
            id=f"FAC{i + 1:03d}",
            name=name,
            department_code=dept,
            designation=designations[i % len(designations)],
            email=f"faculty{i + 1:03d}@smartams.edu.in",
            phone=f"+9198{str(10000000 + i * 137)[:8]}",
            experience=3 + (i % 22),
            qualification=quals[i % len(quals)],
            specialization=specs[i % len(specs)],
            subjects=[SUBJECTS_SEED[i % len(SUBJECTS_SEED)][0], SUBJECTS_SEED[(i + 3) % len(SUBJECTS_SEED)][0]],
            join_date=f"{2010 + (i % 14)}-0{(i % 9) + 1}-15",
        ))

    db.flush()

    # 4. Students (107)
    colors = ["#3366ff", "#1e3152", "#d29613", "#15803d", "#b91c1c", "#5a8cff", "#f59e0b", "#8d5710", "#345081", "#1735e1"]
    skills_pool = ["Python", "Java", "React", "Node.js", "SQL", "MongoDB", "AWS", "Docker", "Machine Learning", "TensorFlow", "C++", "JavaScript", "Git", "REST APIs", "Kubernetes"]
    cert_pool = [
        {"name": "AWS Certified Solutions Architect", "issuer": "Amazon Web Services", "date": "2024-03-15"},
        {"name": "Google Data Analytics Professional", "issuer": "Google", "date": "2024-06-20"},
        {"name": "Meta Frontend Developer", "issuer": "Meta", "date": "2024-09-10"},
        {"name": "Microsoft Azure AI Fundamentals", "issuer": "Microsoft", "date": "2025-01-05"},
        {"name": "NPTEL Data Science", "issuer": "NPTEL", "date": "2024-11-30"},
        {"name": "Cisco CCNA", "issuer": "Cisco", "date": "2025-02-14"},
    ]
    proj_pool = [
        {"title": "Smart Campus Attendance System", "description": "QR-based attendance using computer vision", "duration": "3 months"},
        {"title": "AI-Powered Chatbot", "description": "NLP-based student query resolution bot", "duration": "4 months"},
        {"title": "E-Commerce Platform", "description": "Full-stack MERN shopping application", "duration": "2 months"},
        {"title": "IoT Weather Station", "description": "Real-time weather monitoring with sensors", "duration": "3 months"},
    ]
    intern_pool = [
        {"company": "InnovateX Technologies", "role": "Software Engineer Intern", "duration": "3 months", "stipend": "₹15,000"},
        {"company": "DataSphere Labs", "role": "Data Science Intern", "duration": "2 months", "stipend": "₹12,000"},
        {"company": "CloudNet Solutions", "role": "DevOps Intern", "duration": "4 months", "stipend": "₹20,000"},
    ]
    ach_pool = [
        {"title": "National Hackathon Winner", "date": "2025-03-12", "description": "1st prize at Smart India Hackathon"},
        {"title": "Symposium Winner", "date": "2024-09-22", "description": "Best Paper Presentation at TechnoFest"},
        {"title": "Coding Competition", "date": "2024-11-15", "description": "Top 10 at National Coding Championship"},
        {"title": "Sports Meet", "date": "2025-02-10", "description": "Gold medal in inter-college cricket"},
        {"title": "Research Publication", "date": "2025-06-30", "description": "Published paper in IEEE conference"},
    ]

    students: list[Student] = []
    student_num = 1
    for dept_row in DEPARTMENTS_SEED:
        dept = dept_row["code"]
        per_dept = 16 if dept == "CSE" else 13
        for i in range(per_dept):
            idx = student_num - 1
            first_name = FIRST_NAMES[idx % len(FIRST_NAMES)]
            last_name = LAST_NAMES[(idx * 7 + 3) % len(LAST_NAMES)]
            name = f"{first_name} {last_name}"
            admission_year = 2023 + (idx % 3)
            year_level = 2026 - admission_year
            reg_no = f"TSAMS{str(admission_year)[2:]}{dept}{i + 1:03d}"
            cgpa = round(6.5 + ((idx * 13) % 35) / 10.0, 2)
            attendance = 65 + ((idx * 17) % 35)
            arrear_count = (1 + (idx % 3)) if idx % 7 == 0 else 0
            gender = "Male" if idx % 2 == 0 else "Female"
            is_hostel = idx % 3 == 0
            is_bus = idx % 4 == 0
            placed = idx % 5 == 0 and year_level >= 3
            semester = min(8, year_level * 2 - 1 + (idx % 2))
            skills = [s for si, s in enumerate(skills_pool) if (idx + si) % 3 == 0][:5]
            certs = [c for ci, c in enumerate(cert_pool) if (idx + ci) % 2 == 0][: 3 + (idx % 4)]
            projs = [p for pi, p in enumerate(proj_pool) if (idx + pi) % 2 == 0][: 2 + (idx % 3)]
            interns = [x for ii, x in enumerate(intern_pool) if (idx + ii) % 3 == 0][: 1 + (idx % 2)]
            achs = [a for ai, a in enumerate(ach_pool) if (idx + ai) % 2 == 0][: 2 + (idx % 3)]

            student = Student(
                id=f"STU{student_num:04d}",
                register_no=reg_no,
                name=name,
                department_code=dept,
                department_name=dept_row["full_name"],
                batch=f"{admission_year}-{admission_year + 4}",
                admission_year=admission_year,
                year=year_level,
                semester=semester,
                section="A" if idx % 2 == 0 else "B",
                cgpa=cgpa,
                attendance=attendance,
                arrear_count=arrear_count,
                status="active",
                email=f"{reg_no.lower()}@smartams.edu.in",
                phone=f"+9197{str(40000000 + idx * 211)[:8]}",
                blood_group=["A+", "B+", "O+", "AB+", "A-", "O-"][idx % 6],
                gender=gender,
                dob=f"{2000 + (idx % 6)}-0{(idx % 9) + 1}-{10 + (idx % 18)}",
                address=f"{idx + 1}, {['Gandhi Road', 'Anna Salai', 'MG Road', 'Nehru Street', 'Patel Road'][idx % 5]}, Salem, Tamil Nadu",
                parent_name=["R. Kumar", "S. Rajan", "M. Lakshmi", "P. Suresh", "K. Geetha"][idx % 5],
                parent_phone=f"+9198{str(50000000 + idx * 343)[:8]}",
                guardian_relation="Father" if idx % 2 == 0 else "Mother",
                photo_color=colors[idx % len(colors)],
                placement_status="placed" if placed else ("in_process" if year_level >= 3 else "not_placed"),
                placement_company=["InnovateX Technologies", "DataSphere Labs", "CloudNet Solutions", "TechVerse", "Quantum Systems"][idx % 5] if placed else None,
                placement_package=["₹8.5 LPA", "₹6.2 LPA", "₹12 LPA", "₹5.5 LPA", "₹9.8 LPA"][idx % 5] if placed else None,
                tenth_marks=65 + (idx % 35),
                twelfth_marks=60 + (idx % 40),
                diploma_marks=(70 + (idx % 30)) if idx % 3 == 0 else None,
                skills=skills,
                certifications=certs,
                projects=projs,
                internships=interns,
                achievements=achs,
                semester_results=_semester_results(subjects_all, dept, cgpa, arrear_count),
                hostel_block=(f"Block-{['A', 'B', 'C'][idx % 3]}" if gender == "Male" else f"Block-{['G1', 'G2'][idx % 2]}") if is_hostel else None,
                hostel_room=str(100 + (idx % 200)) if is_hostel else None,
                bus_no=f"BUS-{(idx % 8) + 1:02d}" if is_bus else None,
                bus_route=["Salem → College", "Erode → College", "Coimbatore → College", "Dharmapuri → College", "Namakkal → College"][idx % 5] if is_bus else None,
                bus_stop=["Main Bus Stand", "Railway Station", "Five Roads", "New Bus Stand", "Lakshmi Nagar"][idx % 5] if is_bus else None,
                card_token=sign_qr_token(reg_no, nonce=f"SEED{student_num:04d}"),
                card_active=True,
                readiness_score={
                    "academics": round(cgpa * 3),
                    "technical": 10 + (idx % 10),
                    "aptitude": 8 + (idx % 7),
                    "communication": 8 + (idx % 7),
                    "projects": len(projs) * 2,
                    "internships": len(interns) * 2,
                    "training": 2 + (idx % 4),
                },
            )
            if reg_no == "TSAMS23CSE001":
                student.name = "Arjun Kumar"
                student.cgpa = 8.42
                student.attendance = 87
                student.arrear_count = 0
                student.semester_results = _semester_results(subjects_all, dept, 8.42, 0)
                student.placement_status = "placed"
                student.placement_company = "InnovateX Technologies"
                student.placement_package = "₹8.5 LPA"
                student.year = 4
                student.semester = 7
                student.section = "A"
                student.tenth_marks = 92
                student.twelfth_marks = 89
                student.skills = ["Python", "Java", "React", "Node.js", "AWS", "Machine Learning"]
                student.readiness_score = {"academics": 25, "technical": 18, "aptitude": 13, "communication": 12, "projects": 8, "internships": 4, "training": 4}
                student.hostel_block = "Block-A"
                student.hostel_room = "101"
                student.bus_no = "BUS-07"
                student.bus_route = "Salem → College"
                student.bus_stop = "Main Bus Stand"
                student.dob = "2002-05-15"
                student.parent_name = "R. Kumar"
                student.parent_phone = "+919876543216"
                student.address = "15, Gandhi Road, Salem, Tamil Nadu 636001"
            students.append(student)
            db.add(student)
            student_num += 1

    # 5. Users (Argon2id hashed)
    for uid, uname, pwd, role, name, email, phone, color, reg_no, dept in DEMO_USERS_SEED:
        db.add(User(
            id=uid,
            username=uname,
            password_hash=hash_password(pwd),
            role=role,
            name=name,
            email=email,
            phone=phone,
            avatar_color=color,
            linked_student_reg_no=reg_no,
            department_code=dept,
            is_active=True,
        ))

    # 6. Books & Issues & Visits
    for bid, title, author, isbn, cat, copies, avail, shelf in BOOKS_SEED:
        db.add(Book(id=bid, title=title, author=author, isbn=isbn, category=cat, copies=copies, available=avail, shelf=shelf))

    db.flush()

    today = datetime.now(timezone.utc).date().isoformat()
    for bi in [
        BookIssue(id="BI001", book_id="BK001", book_title="Introduction to Algorithms", student_reg_no="TSAMS23CSE001", student_name="Arjun Kumar", issue_date="2026-07-20", due_date="2026-08-05", fine=0, status="issued"),
        BookIssue(id="BI002", book_id="BK005", book_title="AI: A Modern Approach", student_reg_no="TSAMS23CSE001", student_name="Arjun Kumar", issue_date="2026-06-15", due_date="2026-06-30", return_date="2026-06-28", fine=0, status="returned"),
        BookIssue(id="BI003", book_id="BK015", book_title="Clean Code", student_reg_no=students[1].register_no, student_name=students[1].name, issue_date="2026-07-25", due_date="2026-08-10", fine=0, status="issued"),
    ]:
        db.add(bi)

    db.add(LibraryVisit(id="LV1", student_reg_no="TSAMS23CSE001", student_name="Arjun Kumar", entry_time=f"{today}T10:51:00", exit_time=f"{today}T11:34:00", duration="43m"))

    # 7. Placement Drives
    drives_data = [
        ("PD1", "InnovateX Technologies", "#3366ff", "Software Engineer Trainee", "Join our engineering team to build scalable cloud applications.", "Bengaluru", "₹8.5 LPA", "₹25,000/month", 7.0, 0, 60, 60, ["CSE", "IT", "AIDS", "AIML"], "2023-2027", ["Java", "Python", "React", "SQL"], "2026-08-20", "2026-08-25", "09:00 AM", "Placement Hall-1", 30, ["Aptitude Test", "Coding Round", "Technical Interview", "HR Interview"], "Dr. K. Priya (hr@smartams.edu.in)"),
        ("PD2", "DataSphere Labs", "#15803d", "Data Science Analyst", "Work on real-world data problems and ML pipelines.", "Chennai", "₹6.2 LPA", "₹20,000/month", 7.5, 0, 65, 65, ["CSE", "IT", "AIDS", "AIML"], "2023-2027", ["Python", "Machine Learning", "SQL", "Statistics"], "2026-08-18", "2026-08-22", "10:00 AM", "Placement Hall-2", 20, ["Aptitude Test", "Technical Test", "Case Study", "HR Interview"], "Dr. K. Priya"),
        ("PD3", "CloudNet Solutions", "#5a8cff", "Cloud DevOps Engineer", "Design and manage cloud infrastructure and CI/CD pipelines.", "Hyderabad", "₹12 LPA", None, 8.0, 0, 70, 70, ["CSE", "IT"], "2023-2027", ["AWS", "Docker", "Kubernetes", "Linux"], "2026-09-01", "2026-09-05", "09:30 AM", "Placement Hall-1", 15, ["Online Assessment", "Technical Interview", "System Design", "HR Interview"], "Dr. K. Priya"),
        ("PD4", "TechVerse Inc", "#d29613", "Full Stack Developer", "Build end-to-end web applications using MERN stack.", "Pune", "₹5.5 LPA", None, 6.5, 1, 55, 55, ["CSE", "IT", "AIDS", "AIML", "ECE"], "2023-2027", ["React", "Node.js", "MongoDB", "JavaScript"], "2026-08-30", "2026-09-03", "11:00 AM", "Seminar Hall", 25, ["Coding Test", "Technical Interview", "HR Interview"], "Dr. K. Priya"),
        ("PD5", "NeuralWorks AI", "#1735e1", "AI Research Engineer", "Research and develop enterprise AI/ML models.", "Bengaluru", "₹15 LPA", None, 8.5, 0, 75, 75, ["CSE", "AIDS", "AIML"], "2023-2027", ["Python", "TensorFlow", "Deep Learning", "NLP"], "2026-09-10", "2026-09-15", "09:00 AM", "Placement Hall-1", 10, ["Resume Screening", "Online Test", "Technical Interview (2 rounds)", "HR Interview"], "Dr. K. Priya"),
    ]
    for d in drives_data:
        drive = PlacementDrive(
            id=d[0], company=d[1], logo_color=d[2], job_role=d[3], description=d[4], location=d[5],
            package=d[6], stipend=d[7], min_cgpa=d[8], max_arrears=d[9], min_tenth=d[10], min_twelfth=d[11],
            eligible_depts=d[12], batch=d[13], skills=d[14], deadline=d[15], drive_date=d[16], time=d[17],
            venue=d[18], vacancies=d[19], process=d[20], hr_contact=d[21], status="published",
        )
        compute_drive_eligibility(drive, students)
        db.add(drive)

    # 8. Timetable (CSE Y4 S7 A)
    days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
    schedules = [
        [("CS703", "Artificial Intelligence", "Dr. M. Priya", "CSE-301"), ("CS801", "Cloud Computing", "Dr. R. Senthil Kumar", "CSE-302"), ("CS803", "Machine Learning", "Dr. S. Arumugam", "CSE-303"), ("Library", "Library Hour", "Central Library", "Library")],
        [("CS803", "Machine Learning", "Dr. S. Arumugam", "ML LAB-1"), ("CS703", "Artificial Intelligence", "Dr. M. Priya", "CSE-301"), ("CS801", "Cloud Computing", "Dr. R. Senthil Kumar", "CSE-302"), ("CS804", "Big Data Analytics", "Prof. T. Suresh", "CSE-304")],
        [("CS801", "Cloud Computing", "Dr. R. Senthil Kumar", "Cloud LAB"), ("CS703", "Artificial Intelligence", "Dr. M. Priya", "CSE-301"), ("Seminar", "Technical Seminar", "Student Seminar Committee", "Seminar Hall"), ("CS803", "Machine Learning", "Dr. S. Arumugam", "CSE-303")],
        [("CS804", "Big Data Analytics", "Prof. T. Suresh", "CSE-304"), ("CS803", "Machine Learning Lab", "Dr. S. Arumugam", "ML LAB-1"), ("CS701", "Software Engineering", "Prof. A. Venkatesh", "CSE-302"), ("Library", "Library Hour", "Central Library", "Library")],
        [("CS703", "Artificial Intelligence", "Dr. M. Priya", "AI LAB"), ("CS804", "Big Data Analytics", "Prof. T. Suresh", "CSE-304"), ("CS801", "Cloud Computing", "Dr. R. Senthil Kumar", "CSE-302"), ("Seminar", "Department Seminar", "Faculty Coordinator", "Seminar Hall")],
        [("CS703", "Artificial Intelligence", "Dr. M. Priya", "CSE-301"), ("CS803", "Machine Learning", "Dr. S. Arumugam", "CSE-303"), ("CS801", "Cloud Computing", "Dr. R. Senthil Kumar", "CSE-302"), ("Library", "Library Hour", "Central Library", "Library")],
    ]
    period_times = ["09:00 - 09:50", "09:50 - 10:40", "10:40 - 11:30", "11:30 - 12:20", "01:00 - 01:50", "01:50 - 02:40", "02:40 - 03:30", "03:30 - 04:20"]
    for day_idx, day_sched in enumerate(schedules):
        for p_idx, p_time in enumerate(period_times):
            code, subj, fac, room = day_sched[p_idx % len(day_sched)]
            slot_type = "library" if code == "Library" else ("seminar" if code == "Seminar" else ("laboratory" if "lab" in subj.lower() or "LAB" in room else "regular"))
            db.add(TimetableSlot(
                day=days[day_idx], period=p_idx + 1, time=p_time, subject=subj, subject_code=code,
                faculty=fac, room=room, department_code="CSE", year=4, semester=7, section="A", type=slot_type,
            ))

    # 9. Scan Devices & Scan Events
    for did, dname, mod, loc, st, last, op in [
        ("SCAN-GATE-01", "Main Gate Scanner", "Campus Gate", "Main Entrance", "online", "2026-08-05 08:45", "Security"),
        ("SCAN-BUS-07", "Bus-07 Scanner", "Transport", "BUS-07", "online", "2026-08-05 07:42", "Karthik (Driver)"),
        ("SCAN-LIB-01", "Library Entry Scanner", "Library", "Central Library", "online", "2026-08-05 10:51", "S. Bhuvana"),
        ("SCAN-HOSTEL-A01", "Hostel Block-A Scanner", "Hostel", "Block-A Entrance", "online", "2026-08-05 07:18", "Prof. M. Rajesh"),
        ("SCAN-CLASS-CSE", "CSE Classroom Scanner", "Classroom", "CSE Block, Room 301", "online", "2026-08-05 09:02", "Dr. R. Senthil Kumar"),
        ("SCAN-LAB-01", "Lab-1 Scanner", "Laboratory", "Computer Lab-1", "offline", "2026-08-04 16:30", "Lab Assistant"),
        ("SCAN-MESS-01", "Mess Scanner", "Mess", "Main Mess Hall", "online", "2026-08-05 08:03", "Mess Manager"),
        ("SCAN-EXAM-01", "Exam Hall Scanner", "Examination", "Exam Hall-1", "offline", "2026-07-28 12:00", "Invigilator"),
    ]:
        db.add(ScanDevice(id=did, name=dname, module=mod, location=loc, status=st, last_online=last, operator=op))

    for sid, reg, sname, mod, loc, did, ts, act, det, st in [
        ("SE1", "TSAMS23CSE001", "Arjun Kumar", "Transport", "BUS-07", "SCAN-BUS-07", f"{today}T07:42:00", "BOARDING", "Salem → College", "success"),
        ("SE3", "TSAMS23CSE001", "Arjun Kumar", "Campus Gate", "Main Entrance", "SCAN-GATE-01", f"{today}T08:41:00", "CAMPUS ENTRY", None, "success"),
        ("SE4", "TSAMS23CSE001", "Arjun Kumar", "Classroom", "CSE Block, Room 301", "SCAN-CLASS-CSE", f"{today}T09:02:00", "ATTENDANCE", "CS703 - AI", "success"),
        ("SE5", "TSAMS23CSE001", "Arjun Kumar", "Library", "Central Library", "SCAN-LIB-01", f"{today}T10:51:00", "ENTRY", None, "success"),
        ("SE7", "TSAMS23CSE001", "Arjun Kumar", "Laboratory", "Computer Lab-1", "SCAN-LAB-01", f"{today}T13:32:00", "LAB ATTENDANCE", "CS803 - ML", "success"),
        ("SE11", "TSAMS23CSE001", "Arjun Kumar", "Hostel", "Block-A Entrance", "SCAN-HOSTEL-A01", f"{today}T19:18:00", "HOSTEL ENTRY", None, "success"),
    ]:
        db.add(ScanEvent(id=sid, student_reg_no=reg, student_name=sname, module=mod, location=loc, device_id=did, timestamp=ts, action=act, details=det, status=st))

    # 10. Notifications, Audit Logs, Leave Requests, Certificates
    for n in [
        Notification(id="N1", title="Attendance Alert", message="Your attendance in CS703 is below 75%. Please attend upcoming classes.", type="attendance", date="2026-08-04", read=False),
        Notification(id="N2", title="Placement Drive — InnovateX", message="InnovateX Technologies drive on Aug 25. Check eligibility and apply before Aug 20.", type="placement", date="2026-08-03", read=False),
        Notification(id="N3", title="Exam Announcement", message="Semester VII internal exams scheduled from Aug 28-31. Check timetable.", type="exam", date="2026-08-02", read=True),
        Notification(id="N4", title="Library Due Reminder", message='Your book "Introduction to Algorithms" is due on Aug 5. Please return on time.', type="library", date="2026-08-01", read=False),
        Notification(id="N5", title="Fee Due", message="Semester VII tuition fee of ₹45,000 due by Aug 15.", type="fee", date="2026-07-28", read=True),
    ]:
        db.add(n)

    for a in [
        AuditLog(id="A1", user="admin", role="admin", action="Student 360 Viewed", module="Student 360", target="TSAMS23CSE001", timestamp="2026-08-05T09:15:00"),
        AuditLog(id="A2", user="hr001", role="hr_placement", action="Placement Drive Published", module="Placement", target="InnovateX Technologies", timestamp="2026-08-04T14:20:00"),
        AuditLog(id="A3", user="faculty001", role="faculty", action="Attendance Marked", module="Attendance", target="CSE-A-VII", timestamp="2026-08-05T09:05:00"),
        AuditLog(id="A4", user="library001", role="librarian", action="Book Issued", module="Library", target="BK001 → TSAMS23CSE001", timestamp="2026-07-20T10:30:00"),
    ]:
        db.add(a)

    for lr in [
        LeaveRequest(id="LR1", requester_reg_no="TSAMS23CSE001", requester_name="Arjun Kumar", role="student", from_date="2026-08-08", to_date="2026-08-09", reason="Family function", status="pending", applied_date="2026-08-03"),
        LeaveRequest(id="LR2", requester_reg_no=None, requester_name="Dr. R. Senthil Kumar", role="faculty", from_date="2026-08-10", to_date="2026-08-10", reason="Conference attendance", status="approved", applied_date="2026-08-01"),
    ]:
        db.add(lr)

    for c in [
        Certificate(id="C1", student_reg_no="TSAMS23CSE001", type="Bonafide Certificate", status="ready", applied_date="2026-07-15"),
        Certificate(id="C2", student_reg_no="TSAMS23CSE001", type="No Due Certificate", status="approved", applied_date="2026-07-20"),
    ]:
        db.add(c)

    db.commit()
    seed_phase2_data(db)
    seed_phase3_data(db)
    seed_phase4b_data(db)
