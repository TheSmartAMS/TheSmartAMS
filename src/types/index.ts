export type Role =
  | 'super_admin' | 'admin' | 'chairman' | 'principal' | 'vice_principal'
  | 'dean' | 'hod' | 'hr_placement' | 'placement_coordinator'
  | 'faculty' | 'class_advisor' | 'student' | 'parent'
  | 'librarian' | 'hostel_warden' | 'transport_manager'
  | 'accountant' | 'hr_manager' | 'security';

export interface User {
  id: string;
  username: string;
  role: Role;
  name: string;
  email: string;
  phone?: string;
  avatarColor?: string;
  linkedStudentRegNo?: string; // for student/parent
  departmentCode?: string;
}

export interface Department {
  code: string; // CSE, IT, AIDS, AIML, ECE, EEE, MECH, CIVIL
  name: string;
  fullName: string;
  hod: string;
  hodId?: string;
  facultyCount: number;
  studentCount: number;
  programs: string[];
  description: string;
  established: number;
  vision: string;
  mission: string;
}

export interface Subject {
  code: string;
  name: string;
  departmentCode: string;
  semester: number;
  credits: number;
  facultyId?: string;
}

export interface Faculty {
  id: string;
  name: string;
  departmentCode: string;
  designation: string;
  email: string;
  phone: string;
  experience: number;
  qualification: string;
  specialization: string;
  subjects: string[];
  joinDate: string;
}

export interface SemesterResult {
  semester: number;
  subjects: { code: string; name: string; credits: number; internal: number; external: number; total: number; grade: string; result: 'PASS' | 'FAIL' }[];
  gpa: number;
  credits: number;
  result: 'PASS' | 'FAIL';
}

export interface PlacementRoundStatus {
  registered: boolean;
  eligible: boolean;
  aptitude: 'pending' | 'cleared' | 'rejected' | null;
  coding: 'pending' | 'cleared' | 'rejected' | null;
  technical: 'pending' | 'cleared' | 'rejected' | null;
  hr: 'pending' | 'cleared' | 'rejected' | null;
  selected: boolean;
  offered: boolean;
  joined: boolean;
}

export interface PlacementApplication {
  driveId: string;
  company: string;
  status: PlacementRoundStatus;
  package?: string;
}

export interface Student {
  id: string;
  registerNo: string;
  name: string;
  departmentCode: string;
  departmentName: string;
  batch: string; // 2023-2027
  admissionYear: number;
  year: number; // 1-4
  semester: number; // 1-8
  section: string;
  cgpa: number;
  attendance: number;
  arrearCount: number;
  status: 'active' | 'inactive';
  email: string;
  phone: string;
  bloodGroup: string;
  gender: 'Male' | 'Female';
  dob: string;
  address: string;
  parentName: string;
  parentPhone: string;
  guardianRelation: string;
  photoColor: string;
  placementStatus: 'placed' | 'not_placed' | 'in_process';
  placementCompany?: string;
  placementPackage?: string;
  tenthMarks: number;
  twelfthMarks: number;
  diplomaMarks?: number;
  skills: string[];
  certifications: { name: string; issuer: string; date: string }[];
  projects: { title: string; description: string; duration: string }[];
  internships: { company: string; role: string; duration: string; stipend: string }[];
  achievements: { title: string; date: string; description: string }[];
  semesterResults: SemesterResult[];
  hostelBlock?: string;
  hostelRoom?: string;
  busNo?: string;
  busRoute?: string;
  busStop?: string;
  cardToken: string; // secure QR token
  cardActive: boolean;
  readinessScore?: {
    academics: number;
    technical: number;
    aptitude: number;
    communication: number;
    projects: number;
    internships: number;
    training: number;
  };
}

export interface Book {
  id: string;
  title: string;
  author: string;
  isbn: string;
  category: string;
  copies: number;
  available: number;
  shelf: string;
}

export interface BookIssue {
  id: string;
  bookId: string;
  bookTitle: string;
  studentRegNo: string;
  studentName: string;
  issueDate: string;
  dueDate: string;
  returnDate?: string;
  fine: number;
  status: 'issued' | 'returned' | 'overdue';
}

export interface LibraryVisit {
  id: string;
  studentRegNo: string;
  studentName: string;
  entryTime: string;
  exitTime?: string;
  duration?: string;
}

export interface Hostel {
  block: string;
  type: 'Boys' | 'Girls';
  capacity: number;
  occupied: number;
  warden: string;
}

export interface HostelAllocation {
  studentRegNo: string;
  studentName: string;
  block: string;
  room: string;
  type: 'Boys' | 'Girls';
}

export interface Bus {
  busNo: string;
  driver: string;
  route: string;
  stops: string[];
  capacity: number;
  occupied: number;
}

export interface BusAssignment {
  studentRegNo: string;
  studentName: string;
  busNo: string;
  route: string;
  stop: string;
}

export interface Company {
  id: string;
  name: string;
  industry: string;
  logoColor: string;
  packageRange: string;
  visitedDate?: string;
}

export interface PlacementDrive {
  id: string;
  company: string;
  logoColor: string;
  jobRole: string;
  description: string;
  location: string;
  package: string;
  stipend?: string;
  minCgpa: number;
  maxArrears: number;
  minTenth: number;
  minTwelfth: number;
  eligibleDepts: string[];
  batch: string;
  skills: string[];
  deadline: string;
  driveDate: string;
  time: string;
  venue: string;
  vacancies: number;
  process: string[];
  hrContact: string;
  status: 'draft' | 'published';
  eligibleStudents: string[];
  notEligibleStudents: { regNo: string; name: string; reason: string }[];
  applicants: string[];
}

export interface FeeRecord {
  studentRegNo: string;
  studentName: string;
  departmentCode: string;
  tuition: { total: number; paid: number };
  exam: { total: number; paid: number };
  library: { total: number; paid: number };
  lab: { total: number; paid: number };
  hostel: { total: number; paid: number };
  transport: { total: number; paid: number };
}

export interface Event {
  id: string;
  title: string;
  type: string;
  date: string;
  venue: string;
  description: string;
  organizer: string;
  status: 'upcoming' | 'completed';
  registrationCount?: number;
  registered?: boolean;
}

export interface Club {
  id: string;
  name: string;
  category: string;
  coordinator: string;
  members: number;
  description: string;
  joined?: boolean;
}

export interface LeaveRequest {
  id: string;
  requesterRegNo?: string;
  requesterName: string;
  role: Role;
  from: string;
  to: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  appliedDate: string;
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: string;
  date: string;
  read: boolean;
  targetRole?: string;
  targetRegNo?: string;
  departmentCode?: string;
  priority?: 'normal' | 'high';
  createdBy?: string;
}

export interface ScanEvent {
  id: string;
  studentRegNo: string;
  studentName: string;
  module: string;
  location: string;
  deviceId: string;
  timestamp: string;
  action: string;
  details?: string;
  status: 'success' | 'duplicate' | 'invalid';
}

export interface ScanDevice {
  id: string;
  name: string;
  module: string;
  location: string;
  status: 'online' | 'offline';
  lastOnline: string;
  operator: string;
}

export interface AuditLog {
  id: string;
  user: string;
  role: Role;
  action: string;
  module: string;
  target?: string;
  timestamp: string;
}

export interface Certificate {
  id: string;
  studentRegNo: string;
  type: string;
  status: 'submitted' | 'verification' | 'approved' | 'ready';
  appliedDate: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  category: string;
  assetId: string;
  location: string;
  condition: 'good' | 'fair' | 'damaged';
  quantity: number;
}

export interface MaintenanceRequest {
  id: string;
  category: string;
  description: string;
  location: string;
  status: 'open' | 'assigned' | 'in_progress' | 'completed';
  reportedDate: string;
  assignedTo?: string;
}

export interface TimetableSlot {
  id?: number;
  day: string;
  period: number;
  time: string;
  subject: string;
  subjectCode: string;
  faculty: string;
  room: string;
  departmentCode?: string;
  year?: number;
  semester?: number;
  section?: string;
  type?: 'regular' | 'laboratory' | 'library' | 'seminar' | 'break';
}

export interface Assignment {
  id: string;
  title: string;
  subject: string;
  departmentCode: string;
  semester: number;
  section: string;
  dueDate: string;
  faculty: string;
  status: 'pending' | 'submitted' | 'graded';
  maxMarks: number;
  obtainedMarks?: number;
  description?: string;
  submissionCount?: number;
}

export interface AttendanceRecord {
  id: number;
  sessionId: string;
  studentRegNo: string;
  studentName: string;
  status: 'present' | 'absent' | 'late';
  markedVia: 'qr' | 'manual';
  markedAt: string;
}

export interface AttendanceSession {
  id: string;
  departmentCode: string;
  year: number;
  semester: number;
  section: string;
  subjectCode: string;
  facultyUsername: string;
  date: string;
  period: number;
  status: 'active' | 'completed';
  createdAt: string;
  endedAt?: string;
  records: AttendanceRecord[];
}

export interface ExamSchedule {
  id: string;
  title: string;
  subjectCode: string;
  subjectName: string;
  departmentCode: string;
  semester: number;
  examDate: string;
  time: string;
  hall: string;
  mode: 'Offline' | 'Online';
  maxMarks: number;
  status: 'upcoming' | 'ongoing' | 'completed';
}

export interface FeeAccount {
  studentRegNo: string;
  studentName: string;
  departmentCode: string;
  tuitionTotal: number;
  tuitionPaid: number;
  examTotal: number;
  examPaid: number;
  libraryTotal: number;
  libraryPaid: number;
  labTotal: number;
  labPaid: number;
  hostelTotal: number;
  hostelPaid: number;
  transportTotal: number;
  transportPaid: number;
}

export interface FeePayment {
  id: string;
  studentRegNo: string;
  component: 'tuition' | 'exam' | 'library' | 'lab' | 'hostel' | 'transport';
  amount: number;
  mode: string;
  transactionId: string;
  paidAt: string;
}

export interface AdmissionApplication {
  id: string;
  applicantName: string;
  email: string;
  phone: string;
  departmentCode: string;
  program: string;
  tenthMarks: number;
  twelfthMarks: number;
  status: 'pending' | 'verified' | 'admitted' | 'rejected';
  appliedDate: string;
}

export interface NewsArticle {
  id: string;
  title: string;
  date: string;
  category: string;
  excerpt: string;
  content: string;
}

export interface Testimonial {
  id: string;
  name: string;
  role: string;
  batch: string;
  quote: string;
}

export interface SportsItem {
  name: string;
  coach: string;
  achievements: string;
  captain: string;
}

export interface ResearchItem {
  id?: string;
  title: string;
  type: string;
  author: string;
  department: string;
  year: number;
  createdAt?: string;
}

export interface InstitutionSettings {
  id: string;
  institutionName: string;
  academicYear: string;
  currentSemesterMode: 'odd' | 'even';
  attendanceThresholdPct: number;
  updatedAt: string;
  updatedBy?: string;
}
