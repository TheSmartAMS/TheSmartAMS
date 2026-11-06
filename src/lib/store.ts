import type {
  Student, ScanEvent, BookIssue, LibraryVisit, LeaveRequest,
  Notification, AuditLog, Certificate, PlacementDrive, TimetableSlot,
} from '@/types';
import {
  DEMO_USERS, DEPARTMENTS, FACULTY, SUBJECTS, BOOKS, COMPANIES,
  PLACEMENT_DRIVES, HOSTELS, BUSES, EVENTS, CLUBS, SPORTS, RESEARCH,
  NEWS, TESTIMONIALS, SCAN_DEVICES, INVENTORY, MAINTENANCE, FACILITIES,
  generateStudents, ensureArjun,
} from '@/data/seed';
import type { User, Role } from '@/types';

const STORE_KEY = 'smartams_data_v1';
const AUTH_KEY = 'smartams_auth_v1';

interface DataStore {
  students: Student[];
  bookIssues: BookIssue[];
  libraryVisits: LibraryVisit[];
  scanEvents: ScanEvent[];
  leaveRequests: LeaveRequest[];
  notifications: Notification[];
  auditLogs: AuditLog[];
  certificates: Certificate[];
  drives: PlacementDrive[];
  timetable: TimetableSlot[];
}

function computeEligibility(drive: PlacementDrive, students: Student[]): PlacementDrive {
  const eligible: string[] = [];
  const notEligible: { regNo: string; name: string; reason: string }[] = [];
  for (const s of students) {
    if (!drive.eligibleDepts.includes(s.departmentCode)) {
      notEligible.push({ regNo: s.registerNo, name: s.name, reason: `Department ${s.departmentCode} not eligible` });
      continue;
    }
    if (s.batch !== drive.batch) {
      notEligible.push({ regNo: s.registerNo, name: s.name, reason: `Batch ${s.batch} not matching` });
      continue;
    }
    const reasons: string[] = [];
    if (s.cgpa < drive.minCgpa) reasons.push(`CGPA ${s.cgpa} < ${drive.minCgpa}`);
    if (s.arrearCount > drive.maxArrears) reasons.push(`Arrears ${s.arrearCount} > ${drive.maxArrears}`);
    if (s.tenthMarks < drive.minTenth) reasons.push(`10th ${s.tenthMarks}% < ${drive.minTenth}%`);
    if (s.twelfthMarks < drive.minTwelfth) reasons.push(`12th ${s.twelfthMarks}% < ${drive.minTwelfth}%`);
    if (reasons.length > 0) {
      notEligible.push({ regNo: s.registerNo, name: s.name, reason: reasons.join(', ') });
    } else {
      eligible.push(s.registerNo);
    }
  }
  return { ...drive, eligibleStudents: eligible, notEligibleStudents: notEligible };
}

function initData(): DataStore {
  const students = generateStudents();
  ensureArjun(students);

  const drives = PLACEMENT_DRIVES.map(d => computeEligibility(d, students));

  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const scanEvents: ScanEvent[] = [
    { id: 'SE1', studentRegNo: 'TSAMS23CSE001', studentName: 'Arjun Kumar', module: 'Transport', location: 'BUS-07', deviceId: 'SCAN-BUS-07', timestamp: `${today}T07:42:00`, action: 'BOARDING', details: 'Salem → College', status: 'success' },
    { id: 'SE2', studentRegNo: 'TSAMS23CSE001', studentName: 'Arjun Kumar', module: 'Transport', location: 'BUS-07', deviceId: 'SCAN-BUS-07', timestamp: `${today}T08:37:00`, action: 'EXIT', details: 'College Campus', status: 'success' },
    { id: 'SE3', studentRegNo: 'TSAMS23CSE001', studentName: 'Arjun Kumar', module: 'Campus Gate', location: 'Main Entrance', deviceId: 'SCAN-GATE-01', timestamp: `${today}T08:41:00`, action: 'CAMPUS ENTRY', status: 'success' },
    { id: 'SE4', studentRegNo: 'TSAMS23CSE001', studentName: 'Arjun Kumar', module: 'Classroom', location: 'CSE Block, Room 301', deviceId: 'SCAN-CLASS-CSE', timestamp: `${today}T09:02:00`, action: 'ATTENDANCE', details: 'CS703 - AI', status: 'success' },
    { id: 'SE5', studentRegNo: 'TSAMS23CSE001', studentName: 'Arjun Kumar', module: 'Library', location: 'Central Library', deviceId: 'SCAN-LIB-01', timestamp: `${today}T10:51:00`, action: 'ENTRY', status: 'success' },
    { id: 'SE6', studentRegNo: 'TSAMS23CSE001', studentName: 'Arjun Kumar', module: 'Library', location: 'Central Library', deviceId: 'SCAN-LIB-01', timestamp: `${today}T11:34:00`, action: 'EXIT', details: '43m visit', status: 'success' },
    { id: 'SE7', studentRegNo: 'TSAMS23CSE001', studentName: 'Arjun Kumar', module: 'Laboratory', location: 'Computer Lab-1', deviceId: 'SCAN-LAB-01', timestamp: `${today}T13:32:00`, action: 'LAB ATTENDANCE', details: 'CS803 - ML', status: 'success' },
    { id: 'SE8', studentRegNo: 'TSAMS23CSE001', studentName: 'Arjun Kumar', module: 'Campus Gate', location: 'Main Entrance', deviceId: 'SCAN-GATE-01', timestamp: `${today}T16:12:00`, action: 'CAMPUS EXIT', status: 'success' },
    { id: 'SE9', studentRegNo: 'TSAMS23CSE001', studentName: 'Arjun Kumar', module: 'Transport', location: 'BUS-07', deviceId: 'SCAN-BUS-07', timestamp: `${today}T16:18:00`, action: 'BOARDING', details: 'College → Salem', status: 'success' },
    { id: 'SE10', studentRegNo: 'TSAMS23CSE001', studentName: 'Arjun Kumar', module: 'Transport', location: 'BUS-07', deviceId: 'SCAN-BUS-07', timestamp: `${today}T17:12:00`, action: 'EXIT', details: 'Main Bus Stand', status: 'success' },
    { id: 'SE11', studentRegNo: 'TSAMS23CSE001', studentName: 'Arjun Kumar', module: 'Hostel', location: 'Block-A Entrance', deviceId: 'SCAN-HOSTEL-A01', timestamp: `${today}T19:18:00`, action: 'HOSTEL ENTRY', status: 'success' },
    { id: 'SE12', studentRegNo: 'TSAMS23CSE001', studentName: 'Arjun Kumar', module: 'Mess', location: 'Main Mess Hall', deviceId: 'SCAN-MESS-01', timestamp: `${today}T20:03:00`, action: 'DINNER', status: 'success' },
  ];

  const bookIssues: BookIssue[] = [
    { id: 'BI001', bookId: 'BK001', bookTitle: 'Introduction to Algorithms', studentRegNo: 'TSAMS23CSE001', studentName: 'Arjun Kumar', issueDate: '2026-07-20', dueDate: '2026-08-05', fine: 0, status: 'issued' },
    { id: 'BI002', bookId: 'BK005', bookTitle: 'AI: A Modern Approach', studentRegNo: 'TSAMS23CSE001', studentName: 'Arjun Kumar', issueDate: '2026-06-15', dueDate: '2026-06-30', returnDate: '2026-06-28', fine: 0, status: 'returned' },
    { id: 'BI003', bookId: 'BK015', bookTitle: 'Clean Code', studentRegNo: 'TSAMS23CSE002', studentName: 'Karthik Raj', issueDate: '2026-07-25', dueDate: '2026-08-10', fine: 0, status: 'issued' },
    { id: 'BI004', bookId: 'BK028', bookTitle: 'Hands-On ML', studentRegNo: 'TSAMS24AIDS001', studentName: 'Divya Lakshmi', issueDate: '2026-07-10', dueDate: '2026-07-25', returnDate: '2026-07-27', fine: 10, status: 'returned' },
  ];

  const libraryVisits: LibraryVisit[] = [
    { id: 'LV1', studentRegNo: 'TSAMS23CSE001', studentName: 'Arjun Kumar', entryTime: `${today}T10:51:00`, exitTime: `${today}T11:34:00`, duration: '43m' },
    { id: 'LV2', studentRegNo: 'TSAMS23CSE002', studentName: 'Karthik Raj', entryTime: `${today}T09:15:00`, exitTime: `${today}T10:00:00`, duration: '45m' },
  ];

  const notifications: Notification[] = [
    { id: 'N1', title: 'Attendance Alert', message: 'Your attendance in CS703 is below 75%. Please attend upcoming classes.', type: 'attendance', date: '2026-08-04', read: false },
    { id: 'N2', title: 'Placement Drive — InnovateX', message: 'InnovateX Technologies drive on Aug 25. Check eligibility and apply before Aug 20.', type: 'placement', date: '2026-08-03', read: false },
    { id: 'N3', title: 'Exam Announcement', message: 'Semester VII internal exams scheduled from Aug 28-31. Check timetable.', type: 'exam', date: '2026-08-02', read: true },
    { id: 'N4', title: 'Library Due Reminder', message: 'Your book "Introduction to Algorithms" is due on Aug 5. Please return on time.', type: 'library', date: '2026-08-01', read: false },
    { id: 'N5', title: 'Fee Due', message: 'Semester VII tuition fee of ₹45,000 due by Aug 15.', type: 'fee', date: '2026-07-28', read: true },
  ];

  const auditLogs: AuditLog[] = [
    { id: 'A1', user: 'admin', role: 'admin', action: 'Student 360 Viewed', module: 'Student 360', target: 'TSAMS23CSE001', timestamp: '2026-08-05T09:15:00' },
    { id: 'A2', user: 'hr001', role: 'hr_placement', action: 'Placement Drive Published', module: 'Placement', target: 'InnovateX Technologies', timestamp: '2026-08-04T14:20:00' },
    { id: 'A3', user: 'faculty001', role: 'faculty', action: 'Attendance Marked', module: 'Attendance', target: 'CSE-A-VII', timestamp: '2026-08-05T09:05:00' },
    { id: 'A4', user: 'library001', role: 'librarian', action: 'Book Issued', module: 'Library', target: 'BK001 → TSAMS23CSE001', timestamp: '2026-07-20T10:30:00' },
  ];

  const leaveRequests: LeaveRequest[] = [
    { id: 'LR1', requesterRegNo: 'TSAMS23CSE001', requesterName: 'Arjun Kumar', role: 'student', from: '2026-08-08', to: '2026-08-09', reason: 'Family function', status: 'pending', appliedDate: '2026-08-03' },
    { id: 'LR2', requesterName: 'Dr. R. Senthil Kumar', role: 'faculty', from: '2026-08-10', to: '2026-08-10', reason: 'Conference attendance', status: 'approved', appliedDate: '2026-08-01' },
  ];

  const certificates: Certificate[] = [
    { id: 'C1', studentRegNo: 'TSAMS23CSE001', type: 'Bonafide Certificate', status: 'ready', appliedDate: '2026-07-15' },
    { id: 'C2', studentRegNo: 'TSAMS23CSE001', type: 'No Due Certificate', status: 'approved', appliedDate: '2026-07-20' },
  ];

  return { students, bookIssues, libraryVisits, scanEvents, leaveRequests, notifications, auditLogs, certificates, drives, timetable: seedTimetable };
};

const seedTimetable: TimetableSlot[] = (() => {
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const schedules: Array<[string, string, string, string]>[] = [
    [['CS703', 'Artificial Intelligence', 'Dr. M. Priya', 'CSE-301'], ['CS801', 'Cloud Computing', 'Dr. R. Senthil Kumar', 'CSE-302'], ['CS803', 'Machine Learning', 'Dr. S. Arumugam', 'CSE-303'], ['Library', 'Library Hour', 'Central Library', 'Library']],
    [['CS803', 'Machine Learning', 'Dr. S. Arumugam', 'ML LAB-1'], ['CS703', 'Artificial Intelligence', 'Dr. M. Priya', 'CSE-301'], ['CS801', 'Cloud Computing', 'Dr. R. Senthil Kumar', 'CSE-302'], ['CS804', 'Big Data Analytics', 'Prof. T. Suresh', 'CSE-304']],
    [['CS801', 'Cloud Computing', 'Dr. R. Senthil Kumar', 'Cloud LAB'], ['CS703', 'Artificial Intelligence', 'Dr. M. Priya', 'CSE-301'], ['Seminar', 'Technical Seminar', 'Student Seminar Committee', 'Seminar Hall'], ['CS803', 'Machine Learning', 'Dr. S. Arumugam', 'CSE-303']],
    [['CS804', 'Big Data Analytics', 'Prof. T. Suresh', 'CSE-304'], ['CS803', 'Machine Learning Lab', 'Dr. S. Arumugam', 'ML LAB-1'], ['CS701', 'Software Engineering', 'Prof. A. Venkatesh', 'CSE-302'], ['Library', 'Library Hour', 'Central Library', 'Library']],
    [['CS703', 'Artificial Intelligence', 'Dr. M. Priya', 'AI LAB'], ['CS804', 'Big Data Analytics', 'Prof. T. Suresh', 'CSE-304'], ['CS801', 'Cloud Computing', 'Dr. R. Senthil Kumar', 'CSE-302'], ['Seminar', 'Department Seminar', 'Faculty Coordinator', 'Seminar Hall']],
    [['CS703', 'Artificial Intelligence', 'Dr. M. Priya', 'CSE-301'], ['CS803', 'Machine Learning', 'Dr. S. Arumugam', 'CSE-303'], ['CS801', 'Cloud Computing', 'Dr. R. Senthil Kumar', 'CSE-302'], ['Library', 'Library Hour', 'Central Library', 'Library']],
  ];
  const periodTimes = ['09:00 - 09:50', '09:50 - 10:40', '10:40 - 11:30', '11:30 - 12:20', '01:00 - 01:50', '01:50 - 02:40', '02:40 - 03:30', '03:30 - 04:20'];
  const slots: TimetableSlot[] = [];
  schedules.forEach((daySchedule, dayIndex) => {
    periodTimes.forEach((time, periodIndex) => {
      const [code, subject, faculty, room] = daySchedule[periodIndex % daySchedule.length];
      const lab = /lab/i.test(subject) || room.includes('LAB');
      const type = code === 'Library' ? 'library' : code === 'Seminar' ? 'seminar' : lab ? 'laboratory' : 'regular';
      slots.push({ day: days[dayIndex], period: periodIndex + 1, time, subject, subjectCode: code, faculty, room, departmentCode: 'CSE', year: 4, semester: 7, section: 'A', type });
    });
  });
  return slots;
})();

let cache: DataStore | null = null;

function load(): DataStore {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      cache = JSON.parse(raw);
      if (!cache!.timetable) cache!.timetable = seedTimetable;
      return cache!;
    }

  } catch {}
  cache = initData();
  save(cache);
  return cache;
}

function save(data: DataStore) {
  cache = data;
  try { localStorage.setItem(STORE_KEY, JSON.stringify(data)); } catch {}
}

export const db = {
  getStudents(): Student[] { return load().students; },
  getStudent(regNo: string): Student | undefined { return load().students.find(s => s.registerNo === regNo); },
  getTimetable(): TimetableSlot[] { return load().timetable ?? []; },
  saveTimetable(slots: TimetableSlot[]) {
    const d = load();
    d.timetable = slots;
    save(d);
  },
  updateStudent(regNo: string, patch: Partial<Student>) {
    const d = load();
    const s = d.students.find(x => x.registerNo === regNo);
    if (s) Object.assign(s, patch);
    save(d);
  },
  addStudent(student: Student) {
    const d = load();
    d.students.push(student);
    save(d);
  },

  getDrives(): PlacementDrive[] { return load().drives; },
  getDrive(id: string): PlacementDrive | undefined { return load().drives.find(d => d.id === id); },
  saveDrive(drive: PlacementDrive) {
    const d = load();
    const idx = d.drives.findIndex(x => x.id === drive.id);
    const computed = computeEligibility(drive, d.students);
    if (idx >= 0) d.drives[idx] = computed; else d.drives.push(computed);
    save(d);
  },

  getScanEvents(): ScanEvent[] { return load().scanEvents; },
  addScanEvent(ev: ScanEvent) {
    const d = load();
    d.scanEvents.unshift(ev);
    save(d);
  },

  getBookIssues(): BookIssue[] { return load().bookIssues; },
  addBookIssue(issue: BookIssue) {
    const d = load();
    d.bookIssues.unshift(issue);
    save(d);
  },
  returnBook(issueId: string) {
    const d = load();
    const issue = d.bookIssues.find(i => i.id === issueId);
    if (issue) { issue.returnDate = new Date().toISOString().slice(0, 10); issue.status = 'returned'; }
    save(d);
  },

  getLibraryVisits(): LibraryVisit[] { return load().libraryVisits; },
  addLibraryVisit(visit: LibraryVisit) {
    const d = load();
    d.libraryVisits.unshift(visit);
    save(d);
  },

  getLeaveRequests(): LeaveRequest[] { return load().leaveRequests; },
  addLeaveRequest(lr: LeaveRequest) {
    const d = load();
    d.leaveRequests.unshift(lr);
    save(d);
  },
  updateLeaveStatus(id: string, status: 'approved' | 'rejected') {
    const d = load();
    const lr = d.leaveRequests.find(x => x.id === id);
    if (lr) lr.status = status;
    save(d);
  },

  getNotifications(): Notification[] { return load().notifications; },
  markNotificationRead(id: string) {
    const d = load();
    const n = d.notifications.find(x => x.id === id);
    if (n) n.read = true;
    save(d);
  },
  markAllRead() {
    const d = load();
    d.notifications.forEach(n => n.read = true);
    save(d);
  },

  getAuditLogs(): AuditLog[] { return load().auditLogs; },
  addAuditLog(log: Omit<AuditLog, 'id' | 'timestamp'>) {
    const d = load();
    d.auditLogs.unshift({ ...log, id: `A${d.auditLogs.length + 1}`, timestamp: new Date().toISOString() });
    save(d);
  },

  getCertificates(): Certificate[] { return load().certificates; },
  addCertificate(cert: Certificate) {
    const d = load();
    d.certificates.unshift(cert);
    save(d);
  },

  reset() {
    cache = null;
    localStorage.removeItem(STORE_KEY);
    load();
  },
};

export function login(username: string, password: string): User | null {
  const user = DEMO_USERS.find(u => u.username === username && u.password === password && u.role !== 'student');
  if (user) {
    localStorage.setItem(AUTH_KEY, JSON.stringify({ id: user.id, username: user.username, role: user.role, name: user.name, email: user.email, linkedStudentRegNo: user.linkedStudentRegNo, departmentCode: user.departmentCode, avatarColor: user.avatarColor }));
    return user;
  }
  return null;
}

async function sha256(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}

export async function loginStudent(registrationNumber: string, password: string): Promise<User | null> {
  const normalizedRegNo = registrationNumber.trim().toUpperCase();
  const user = DEMO_USERS.find(candidate =>
    candidate.role === 'student'
    && candidate.linkedStudentRegNo?.toUpperCase() === normalizedRegNo
    && Boolean(candidate.passwordHash),
  );
  if (!user?.linkedStudentRegNo || !user.passwordHash) return null;

  const hash = await sha256(`SMARTAMS-STUDENT::${password}::${user.linkedStudentRegNo}`);
  if (hash !== user.passwordHash) return null;

  localStorage.setItem(AUTH_KEY, JSON.stringify({ id: user.id, username: user.username, role: user.role, name: user.name, email: user.email, linkedStudentRegNo: user.linkedStudentRegNo, departmentCode: user.departmentCode, avatarColor: user.avatarColor }));
  return user;
}

export function getCurrentUser(): Omit<User, 'password'> | null {
  try {
    const raw = localStorage.getItem(AUTH_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

export function logout() {
  localStorage.removeItem(AUTH_KEY);
}

export function hasAccess(role: Role, ...allowed: Role[]): boolean {
  return allowed.includes(role);
}

export const staticData = {
  DEPARTMENTS, FACULTY, SUBJECTS, BOOKS, COMPANIES, HOSTELS, BUSES,
  EVENTS, CLUBS, SPORTS, RESEARCH, NEWS, TESTIMONIALS, SCAN_DEVICES,
  INVENTORY, MAINTENANCE, FACILITIES, DEMO_USERS,
};
