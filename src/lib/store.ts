import type {
  Student, ScanEvent, BookIssue, LibraryVisit, LeaveRequest,
  Notification, AuditLog, Certificate, PlacementDrive, TimetableSlot,
  Department, Faculty, Subject, Book, ScanDevice, Role,
  Hostel, Bus, ExamSchedule, Assignment, FeeAccount, FeePayment,
  AdmissionApplication, InventoryItem, MaintenanceRequest, AttendanceSession,
  ResearchItem, Event, Club, InstitutionSettings,
} from '@/types';
import {
  DEPARTMENTS, FACULTY, SUBJECTS, BOOKS, COMPANIES,
  HOSTELS, BUSES, EVENTS, CLUBS, SPORTS, RESEARCH,
  NEWS, TESTIMONIALS, SCAN_DEVICES, INVENTORY, MAINTENANCE, FACILITIES,
} from '@/data/seed';
import { apiDownload, apiRequest } from '@/lib/api';

interface DataStore {
  students: Student[];
  departments: Department[];
  faculty: Faculty[];
  subjects: Subject[];
  books: Book[];
  bookIssues: BookIssue[];
  libraryVisits: LibraryVisit[];
  scanEvents: ScanEvent[];
  scanDevices: ScanDevice[];
  leaveRequests: LeaveRequest[];
  notifications: Notification[];
  auditLogs: AuditLog[];
  certificates: Certificate[];
  drives: PlacementDrive[];
  timetable: TimetableSlot[];
  hostels: Hostel[];
  buses: Bus[];
  exams: ExamSchedule[];
  assignments: Assignment[];
  feeAccounts: FeeAccount[];
  feePayments: FeePayment[];
  admissions: AdmissionApplication[];
  inventory: InventoryItem[];
  maintenance: MaintenanceRequest[];
  attendanceSessions: AttendanceSession[];
  research: ResearchItem[];
  events: Event[];
  clubs: Club[];
  institutionSettings: InstitutionSettings | null;
}

function emptyStore(): DataStore {
  return {
    students: [],
    departments: [...DEPARTMENTS],
    faculty: [...FACULTY],
    subjects: [...SUBJECTS],
    books: BOOKS.map(b => ({ ...b })),
    bookIssues: [],
    libraryVisits: [],
    scanEvents: [],
    scanDevices: [...SCAN_DEVICES],
    leaveRequests: [],
    notifications: [],
    auditLogs: [],
    certificates: [],
    drives: [],
    timetable: [],
    hostels: [...HOSTELS],
    buses: [...BUSES],
    exams: [],
    assignments: [],
    feeAccounts: [],
    feePayments: [],
    admissions: [],
    inventory: [...INVENTORY],
    maintenance: [...MAINTENANCE],
    attendanceSessions: [],
    research: [...RESEARCH],
    events: [...EVENTS],
    clubs: [...CLUBS],
    institutionSettings: null,
  };
}

let cache: DataStore = emptyStore();

export async function hydrateFromBackend(): Promise<void> {
  try {
    localStorage.removeItem('smartams_data_v1');
    localStorage.removeItem('smartams_auth_v1');
  } catch {
    // ignore storage errors
  }

  const data = await apiRequest<DataStore>('/api/v1/bootstrap');
  cache = {
    students: data.students ?? [],
    departments: data.departments?.length ? data.departments : [...DEPARTMENTS],
    faculty: data.faculty?.length ? data.faculty : [...FACULTY],
    subjects: data.subjects?.length ? data.subjects : [...SUBJECTS],
    books: data.books?.length ? data.books : BOOKS.map(b => ({ ...b })),
    bookIssues: data.bookIssues ?? [],
    libraryVisits: data.libraryVisits ?? [],
    scanEvents: data.scanEvents ?? [],
    scanDevices: data.scanDevices?.length ? data.scanDevices : [...SCAN_DEVICES],
    leaveRequests: data.leaveRequests ?? [],
    notifications: data.notifications ?? [],
    auditLogs: data.auditLogs ?? [],
    certificates: data.certificates ?? [],
    drives: data.drives ?? [],
    timetable: data.timetable ?? [],
    hostels: data.hostels?.length ? data.hostels : [...HOSTELS],
    buses: data.buses?.length ? data.buses : [...BUSES],
    exams: data.exams ?? [],
    assignments: data.assignments ?? [],
    feeAccounts: data.feeAccounts ?? [],
    feePayments: data.feePayments ?? [],
    admissions: data.admissions ?? [],
    inventory: data.inventory?.length ? data.inventory : [...INVENTORY],
    maintenance: data.maintenance?.length ? data.maintenance : [...MAINTENANCE],
    attendanceSessions: data.attendanceSessions ?? [],
    research: data.research ?? [],
    events: data.events ?? [],
    clubs: data.clubs ?? [],
    institutionSettings: data.institutionSettings ?? null,
  };
  staticData.DEPARTMENTS = cache.departments;
  staticData.FACULTY = cache.faculty;
  staticData.SUBJECTS = cache.subjects;
  staticData.BOOKS = cache.books;
  staticData.SCAN_DEVICES = cache.scanDevices;
  staticData.HOSTELS = cache.hostels;
  staticData.BUSES = cache.buses;
  staticData.INVENTORY = cache.inventory;
  staticData.MAINTENANCE = cache.maintenance;
}

export function resetStoreCache(): void {
  cache = emptyStore();
  staticData.DEPARTMENTS = DEPARTMENTS;
  staticData.FACULTY = FACULTY;
  staticData.SUBJECTS = SUBJECTS;
  staticData.BOOKS = BOOKS;
  staticData.SCAN_DEVICES = SCAN_DEVICES;
  staticData.HOSTELS = HOSTELS;
  staticData.BUSES = BUSES;
  staticData.INVENTORY = INVENTORY;
  staticData.MAINTENANCE = MAINTENANCE;
}

export const db = {
  getStudents(): Student[] { return cache.students; },
  getStudent(regNo: string): Student | undefined { return cache.students.find(s => s.registerNo === regNo); },
  getDepartments(): Department[] { return cache.departments; },
  getFaculty(): Faculty[] { return cache.faculty; },
  getSubjects(): Subject[] { return cache.subjects; },
  getTimetable(): TimetableSlot[] { return cache.timetable ?? []; },
  saveTimetable(slots: TimetableSlot[]) { cache.timetable = slots; },

  updateStudent(regNo: string, patch: Partial<Student>) {
    const s = cache.students.find(x => x.registerNo === regNo);
    if (s) Object.assign(s, patch);
  },

  async saveStudentUpdate(regNo: string, patch: Partial<Student>): Promise<Student> {
    const updated = await apiRequest<Student>(`/api/v1/students/${encodeURIComponent(regNo)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    const idx = cache.students.findIndex(s => s.registerNo === updated.registerNo);
    if (idx >= 0) cache.students[idx] = updated;
    return updated;
  },

  async createStudent(payload: {
    name: string; departmentCode: string; section: string;
    cgpa: number; attendance: number; phone: string; email: string;
  }): Promise<Student> {
    const created = await apiRequest<Student>('/api/v1/students', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    cache.students.push(created);
    return created;
  },

  async deactivateCard(regNo: string): Promise<Student> {
    const updated = await apiRequest<Student>(`/api/v1/students/${encodeURIComponent(regNo)}/card/deactivate`, {
      method: 'POST',
    });
    const idx = cache.students.findIndex(s => s.registerNo === updated.registerNo);
    if (idx >= 0) cache.students[idx] = updated;
    return updated;
  },

  async replaceCard(regNo: string): Promise<Student> {
    const updated = await apiRequest<Student>(`/api/v1/students/${encodeURIComponent(regNo)}/card/replace`, {
      method: 'POST',
    });
    const idx = cache.students.findIndex(s => s.registerNo === updated.registerNo);
    if (idx >= 0) cache.students[idx] = updated;
    return updated;
  },

  async createFaculty(payload: Omit<Faculty, 'id' | 'joinDate'>): Promise<Faculty> {
    const created = await apiRequest<Faculty>('/api/v1/faculty', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    cache.faculty.push(created);
    return created;
  },

  async deleteFaculty(id: string): Promise<void> {
    await apiRequest(`/api/v1/faculty/${encodeURIComponent(id)}`, { method: 'DELETE' });
    cache.faculty = cache.faculty.filter(f => f.id !== id);
    staticData.FACULTY = cache.faculty;
  },

  async createSubject(payload: Subject): Promise<Subject> {
    const created = await apiRequest<Subject>('/api/v1/subjects', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    cache.subjects.push(created);
    return created;
  },

  async createTimetableSlot(payload: Omit<TimetableSlot, 'id'>): Promise<TimetableSlot> {
    const created = await apiRequest<TimetableSlot>('/api/v1/timetable/slots', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    cache.timetable.push(created);
    return created;
  },

  async deleteTimetableSlot(slotId: number): Promise<void> {
    await apiRequest(`/api/v1/timetable/slots/${slotId}`, { method: 'DELETE' });
    cache.timetable = cache.timetable.filter(s => s.id !== slotId);
  },

  getAttendanceSessions(): AttendanceSession[] { return cache.attendanceSessions; },
  async startAttendanceSession(payload: {
    departmentCode: string; year: number; semester: number; section: string; subjectCode: string; period: number;
  }): Promise<AttendanceSession> {
    const sess = await apiRequest<AttendanceSession>('/api/v1/attendance/sessions', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    cache.attendanceSessions.unshift(sess);
    return sess;
  },
  async markAttendance(sessionId: string, tokenOrReg: string, status: 'present' | 'absent' | 'late', markedVia: 'qr' | 'manual'): Promise<AttendanceSession> {
    const sess = await apiRequest<AttendanceSession>(`/api/v1/attendance/sessions/${encodeURIComponent(sessionId)}/mark`, {
      method: 'POST',
      body: JSON.stringify({ tokenOrReg, status, markedVia }),
    });
    const idx = cache.attendanceSessions.findIndex(s => s.id === sessionId);
    if (idx >= 0) cache.attendanceSessions[idx] = sess;
    return sess;
  },
  async endAttendanceSession(sessionId: string): Promise<AttendanceSession> {
    const sess = await apiRequest<AttendanceSession>(`/api/v1/attendance/sessions/${encodeURIComponent(sessionId)}/end`, {
      method: 'POST',
    });
    await hydrateFromBackend();
    return sess;
  },

  getExams(): ExamSchedule[] { return cache.exams; },
  async createExam(payload: Omit<ExamSchedule, 'id' | 'status'>): Promise<ExamSchedule> {
    const created = await apiRequest<ExamSchedule>('/api/v1/exams', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    cache.exams.push(created);
    return created;
  },
  async upsertMarks(payload: {
    studentRegNo: string; semester: number; subjectCode: string; subjectName: string;
    credits: number; internal: number; external: number;
  }): Promise<Student> {
    const updated = await apiRequest<Student>('/api/v1/results/marks', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    const idx = cache.students.findIndex(s => s.registerNo === updated.registerNo);
    if (idx >= 0) cache.students[idx] = updated;
    return updated;
  },

  getAssignments(): Assignment[] { return cache.assignments; },
  async createAssignment(payload: {
    title: string; subject: string; departmentCode: string; semester: number; section: string; dueDate: string; maxMarks: number; description?: string;
  }): Promise<Assignment> {
    const created = await apiRequest<Assignment>('/api/v1/assignments', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    cache.assignments.push(created);
    return created;
  },
  async submitAssignment(assignmentId: string): Promise<Assignment> {
    const updated = await apiRequest<Assignment>(`/api/v1/assignments/${encodeURIComponent(assignmentId)}/submit`, {
      method: 'POST',
    });
    const idx = cache.assignments.findIndex(a => a.id === assignmentId);
    if (idx >= 0) cache.assignments[idx] = updated;
    return updated;
  },

  getDrives(): PlacementDrive[] { return cache.drives; },
  getDrive(id: string): PlacementDrive | undefined { return cache.drives.find(d => d.id === id); },
  async createDrive(payload: Omit<PlacementDrive, 'id' | 'eligibleStudents' | 'notEligibleStudents' | 'applicants'>): Promise<PlacementDrive> {
    const created = await apiRequest<PlacementDrive>('/api/v1/drives', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    cache.drives.unshift(created);
    return created;
  },

  getScanEvents(): ScanEvent[] { return cache.scanEvents; },
  async recordSmartScan(payload: {
    tokenOrReg: string; module: string; location: string; deviceId: string; action: string;
  }): Promise<ScanEvent> {
    const ev = await apiRequest<ScanEvent>('/api/v1/smart-id/scan', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    cache.scanEvents.unshift(ev);
    return ev;
  },

  getBooks(): Book[] { return cache.books; },
  async addBook(payload: { title: string; author: string; isbn: string; category: string; copies: number; shelf: string }): Promise<Book> {
    const created = await apiRequest<Book>('/api/v1/books', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    cache.books.push(created);
    return created;
  },
  getBookIssues(): BookIssue[] { return cache.bookIssues; },
  async issueBook(bookId: string, studentRegNo: string): Promise<BookIssue> {
    const issue = await apiRequest<BookIssue>('/api/v1/library/issues', {
      method: 'POST',
      body: JSON.stringify({ bookId, studentRegNo }),
    });
    cache.bookIssues.unshift(issue);
    const book = cache.books.find(b => b.id === bookId);
    if (book && book.available > 0) book.available -= 1;
    return issue;
  },
  async returnBook(issueId: string): Promise<BookIssue> {
    const updated = await apiRequest<BookIssue>(`/api/v1/library/issues/${encodeURIComponent(issueId)}/return`, {
      method: 'POST',
    });
    const idx = cache.bookIssues.findIndex(i => i.id === issueId);
    if (idx >= 0) cache.bookIssues[idx] = updated;
    const book = cache.books.find(b => b.id === updated.bookId);
    if (book && book.available < book.copies) book.available += 1;
    return updated;
  },

  getLibraryVisits(): LibraryVisit[] { return cache.libraryVisits; },
  getLeaveRequests(): LeaveRequest[] { return cache.leaveRequests; },
  async applyLeave(payload: { from: string; to: string; reason: string }): Promise<LeaveRequest> {
    const created = await apiRequest<LeaveRequest>('/api/v1/leaves', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    cache.leaveRequests.unshift(created);
    return created;
  },
  async updateLeaveStatus(id: string, status: 'approved' | 'rejected'): Promise<LeaveRequest> {
    const updated = await apiRequest<LeaveRequest>(`/api/v1/leaves/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    const idx = cache.leaveRequests.findIndex(l => l.id === id);
    if (idx >= 0) cache.leaveRequests[idx] = updated;
    return updated;
  },

  getFeeAccounts(): FeeAccount[] { return cache.feeAccounts; },
  getFeePayments(): FeePayment[] { return cache.feePayments; },
  async payFee(regNo: string, payload: { component: FeePayment['component']; amount: number; mode: string }): Promise<FeeAccount> {
    const updated = await apiRequest<FeeAccount>(`/api/v1/fees/${encodeURIComponent(regNo)}/pay`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    await hydrateFromBackend();
    return updated;
  },

  getHostels(): Hostel[] { return cache.hostels; },
  async allocateHostel(studentRegNo: string, block: string, room: string): Promise<Hostel> {
    const updated = await apiRequest<Hostel>('/api/v1/hostel/allocate', {
      method: 'POST',
      body: JSON.stringify({ studentRegNo, block, room }),
    });
    await hydrateFromBackend();
    return updated;
  },

  getBuses(): Bus[] { return cache.buses; },
  async assignBus(studentRegNo: string, busNo: string, stop: string): Promise<Bus> {
    const updated = await apiRequest<Bus>('/api/v1/transport/assign', {
      method: 'POST',
      body: JSON.stringify({ studentRegNo, busNo, stop }),
    });
    await hydrateFromBackend();
    return updated;
  },

  getAdmissions(): AdmissionApplication[] { return cache.admissions; },
  async createAdmission(payload: Omit<AdmissionApplication, 'id' | 'status' | 'appliedDate'>): Promise<AdmissionApplication> {
    const created = await apiRequest<AdmissionApplication>('/api/v1/admissions', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    cache.admissions.unshift(created);
    return created;
  },
  async updateAdmissionStatus(id: string, status: AdmissionApplication['status']): Promise<AdmissionApplication> {
    const updated = await apiRequest<AdmissionApplication>(`/api/v1/admissions/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    const idx = cache.admissions.findIndex(a => a.id === id);
    if (idx >= 0) cache.admissions[idx] = updated;
    return updated;
  },

  getInventory(): InventoryItem[] { return cache.inventory; },
  async addInventory(payload: Omit<InventoryItem, 'id'>): Promise<InventoryItem> {
    const created = await apiRequest<InventoryItem>('/api/v1/inventory', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    cache.inventory.push(created);
    return created;
  },

  getMaintenance(): MaintenanceRequest[] { return cache.maintenance; },
  async createMaintenance(payload: { category: string; description: string; location: string }): Promise<MaintenanceRequest> {
    const created = await apiRequest<MaintenanceRequest>('/api/v1/maintenance', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    cache.maintenance.unshift(created);
    return created;
  },
  async updateMaintenanceStatus(id: string, status: MaintenanceRequest['status'], assignedTo?: string): Promise<MaintenanceRequest> {
    const updated = await apiRequest<MaintenanceRequest>(`/api/v1/maintenance/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, assignedTo }),
    });
    const idx = cache.maintenance.findIndex(m => m.id === id);
    if (idx >= 0) cache.maintenance[idx] = updated;
    return updated;
  },

  getNotifications(): Notification[] { return cache.notifications; },
  async refreshNotifications(): Promise<Notification[]> {
    const list = await apiRequest<Notification[]>('/api/v1/notifications');
    cache.notifications = list;
    return list;
  },
  async createNotification(payload: {
    title: string; message: string; type: string;
    targetRole?: string; targetRegNo?: string; departmentCode?: string; priority?: 'normal' | 'high';
  }): Promise<Notification> {
    const created = await apiRequest<Notification>('/api/v1/notifications', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    cache.notifications.unshift(created);
    return created;
  },
  async markNotificationRead(id: string): Promise<Notification> {
    const updated = await apiRequest<Notification>(`/api/v1/notifications/${encodeURIComponent(id)}/read`, {
      method: 'PATCH',
    });
    const idx = cache.notifications.findIndex(n => n.id === id);
    if (idx >= 0) cache.notifications[idx] = updated;
    return updated;
  },
  async markAllRead(): Promise<void> {
    cache.notifications.forEach(n => { n.read = true; });
    await apiRequest('/api/v1/notifications/read-all', { method: 'POST' });
  },

  getResearch(): ResearchItem[] { return cache.research; },
  async createResearch(payload: {
    title: string; type: 'Publication' | 'Patent' | 'Project'; author: string; departmentCode: string; year: number;
  }): Promise<ResearchItem> {
    const created = await apiRequest<ResearchItem>('/api/v1/research', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    cache.research.unshift(created);
    return created;
  },

  getEvents(): Event[] { return cache.events; },
  async createEvent(payload: {
    title: string; type: string; date: string; venue: string; description: string; organizer: string; status?: 'upcoming' | 'completed';
  }): Promise<Event> {
    const created = await apiRequest<Event>('/api/v1/events', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    cache.events.unshift(created);
    return created;
  },
  async registerEvent(eventId: string): Promise<Event> {
    const updated = await apiRequest<Event>(`/api/v1/events/${encodeURIComponent(eventId)}/register`, { method: 'POST' });
    const idx = cache.events.findIndex(e => e.id === eventId);
    if (idx >= 0) cache.events[idx] = updated;
    return updated;
  },
  async unregisterEvent(eventId: string): Promise<Event> {
    const updated = await apiRequest<Event>(`/api/v1/events/${encodeURIComponent(eventId)}/register`, { method: 'DELETE' });
    const idx = cache.events.findIndex(e => e.id === eventId);
    if (idx >= 0) cache.events[idx] = updated;
    return updated;
  },

  getClubs(): Club[] { return cache.clubs; },
  async createClub(payload: {
    name: string; category: string; coordinator: string; description: string;
  }): Promise<Club> {
    const created = await apiRequest<Club>('/api/v1/clubs', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    cache.clubs.push(created);
    return created;
  },
  async joinClub(clubId: string): Promise<Club> {
    const updated = await apiRequest<Club>(`/api/v1/clubs/${encodeURIComponent(clubId)}/join`, { method: 'POST' });
    const idx = cache.clubs.findIndex(c => c.id === clubId);
    if (idx >= 0) cache.clubs[idx] = updated;
    return updated;
  },
  async leaveClub(clubId: string): Promise<Club> {
    const updated = await apiRequest<Club>(`/api/v1/clubs/${encodeURIComponent(clubId)}/join`, { method: 'DELETE' });
    const idx = cache.clubs.findIndex(c => c.id === clubId);
    if (idx >= 0) cache.clubs[idx] = updated;
    return updated;
  },

  getInstitutionSettings(): InstitutionSettings | null { return cache.institutionSettings; },
  async updateInstitutionSettings(payload: {
    institutionName: string; academicYear: string; currentSemesterMode: 'odd' | 'even'; attendanceThresholdPct: number;
  }): Promise<InstitutionSettings> {
    const updated = await apiRequest<InstitutionSettings>('/api/v1/settings/institution', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    cache.institutionSettings = updated;
    return updated;
  },

  getAuditLogs(): AuditLog[] { return cache.auditLogs; },
  addAuditLog(log: Omit<AuditLog, 'id' | 'timestamp'>) {
    const optimistic: AuditLog = { ...log, id: `A${Date.now()}`, timestamp: new Date().toISOString() };
    cache.auditLogs.unshift(optimistic);
    void apiRequest('/api/v1/audit-logs', {
      method: 'POST',
      body: JSON.stringify({ action: log.action, module: log.module, target: log.target }),
    }).catch(() => {});
  },

  getCertificates(): Certificate[] { return cache.certificates; },
  async applyCertificate(type: string): Promise<Certificate> {
    const cert = await apiRequest<Certificate>('/api/v1/certificates', {
      method: 'POST',
      body: JSON.stringify({ type }),
    });
    cache.certificates.unshift(cert);
    return cert;
  },
  async updateCertificateStatus(certId: string, status: Certificate['status']): Promise<Certificate> {
    const cert = await apiRequest<Certificate>(`/api/v1/certificates/${encodeURIComponent(certId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    const idx = cache.certificates.findIndex(c => c.id === certId);
    if (idx >= 0) cache.certificates[idx] = cert;
    return cert;
  },

  async reset() {
    await hydrateFromBackend();
  },

  ai: {
    getFacultyConstraints(departmentCode?: string) {
      const qs = departmentCode ? `?departmentCode=${encodeURIComponent(departmentCode)}` : '';
      return apiRequest<any[]>(`/api/v1/ai/workload/constraints${qs}`);
    },
    updateFacultyConstraint(facultyId: string, payload: {
      maxWeeklyHours: number; minWeeklyHours: number; preferredSubjects: string[]; unavailableSlots: string[];
    }) {
      return apiRequest<any>(`/api/v1/ai/workload/constraints/${encodeURIComponent(facultyId)}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
    },
    optimizeWorkload(payload: { departmentCode: string; sections: string[]; semester?: number | null; saveRun?: boolean }) {
      return apiRequest<any>('/api/v1/ai/workload/optimize', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
    getCampusRooms() {
      return apiRequest<any[]>('/api/v1/ai/timetable/rooms');
    },
    async generateTimetable(payload: {
      departmentCode: string; year: number; semester: number; section: string;
      courses?: any[]; studentCount?: number | null; saveToDb?: boolean;
    }) {
      const res = await apiRequest<any>('/api/v1/ai/timetable/generate', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      if (payload.saveToDb !== false && res.status !== 'INFEASIBLE') {
        await hydrateFromBackend();
      }
      return res;
    },
    getCoSubjects() {
      return apiRequest<any[]>('/api/v1/ai/co-attainment/subjects');
    },
    analyzeCoAttainment(payload: {
      subjectCode: string; targetThresholdPct?: number; directWeight?: number;
      indirectWeight?: number; internalWeight?: number; externalWeight?: number;
      indirectAttainmentPct?: number; level1Cutoff?: number; level2Cutoff?: number; level3Cutoff?: number;
    }) {
      return apiRequest<any>('/api/v1/ai/co-attainment/analyze', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
    getStudentPrediction(regNo: string, conductedClasses?: number, remainingClasses?: number) {
      const params = new URLSearchParams();
      if (conductedClasses !== undefined) params.set('conducted_classes', String(conductedClasses));
      if (remainingClasses !== undefined) params.set('remaining_classes', String(remainingClasses));
      const qs = params.toString();
      return apiRequest<any>(
        `/api/v1/ai/predictions/student/${encodeURIComponent(regNo)}${qs ? `?${qs}` : ''}`,
      );
    },
    getCohortPredictions(departmentCode?: string, limit = 60) {
      const params = new URLSearchParams({ limit: String(limit) });
      if (departmentCode) params.set('departmentCode', departmentCode);
      return apiRequest<any>(`/api/v1/ai/predictions/cohort?${params.toString()}`);
    },
    getLibraryRecommendations(regNo: string, topN = 6) {
      return apiRequest<any>(`/api/v1/ai/library/recommendations/${encodeURIComponent(regNo)}?top_n=${topN}`);
    },
  },

  analytics: {
    getDashboard(departmentCode?: string) {
      const qs = departmentCode ? `?departmentCode=${encodeURIComponent(departmentCode)}` : '';
      return apiRequest<any>(`/api/v1/analytics/dashboard${qs}`);
    },
    getAcademics(params?: { departmentCode?: string; semester?: number; page?: number; pageSize?: number }) {
      const p = new URLSearchParams();
      if (params?.departmentCode) p.set('departmentCode', params.departmentCode);
      if (params?.semester) p.set('semester', String(params.semester));
      if (params?.page) p.set('page', String(params.page));
      if (params?.pageSize) p.set('pageSize', String(params.pageSize));
      const qs = p.toString();
      return apiRequest<any>(`/api/v1/analytics/academics${qs ? `?${qs}` : ''}`);
    },
    getAttendance(params?: { departmentCode?: string; semester?: number; page?: number; pageSize?: number }) {
      const p = new URLSearchParams();
      if (params?.departmentCode) p.set('departmentCode', params.departmentCode);
      if (params?.semester) p.set('semester', String(params.semester));
      if (params?.page) p.set('page', String(params.page));
      if (params?.pageSize) p.set('pageSize', String(params.pageSize));
      const qs = p.toString();
      return apiRequest<any>(`/api/v1/analytics/attendance${qs ? `?${qs}` : ''}`);
    },
    getWorkload(params?: { departmentCode?: string; page?: number; pageSize?: number }) {
      const p = new URLSearchParams();
      if (params?.departmentCode) p.set('departmentCode', params.departmentCode);
      if (params?.page) p.set('page', String(params.page));
      if (params?.pageSize) p.set('pageSize', String(params.pageSize));
      const qs = p.toString();
      return apiRequest<any>(`/api/v1/analytics/workload${qs ? `?${qs}` : ''}`);
    },
    getCoAttainment(params?: { departmentCode?: string; page?: number; pageSize?: number }) {
      const p = new URLSearchParams();
      if (params?.departmentCode) p.set('departmentCode', params.departmentCode);
      if (params?.page) p.set('page', String(params.page));
      if (params?.pageSize) p.set('pageSize', String(params.pageSize));
      const qs = p.toString();
      return apiRequest<any>(`/api/v1/analytics/co-attainment${qs ? `?${qs}` : ''}`);
    },
    getFees(params?: { departmentCode?: string; page?: number; pageSize?: number }) {
      const p = new URLSearchParams();
      if (params?.departmentCode) p.set('departmentCode', params.departmentCode);
      if (params?.page) p.set('page', String(params.page));
      if (params?.pageSize) p.set('pageSize', String(params.pageSize));
      const qs = p.toString();
      return apiRequest<any>(`/api/v1/analytics/fees${qs ? `?${qs}` : ''}`);
    },
  },

  reports: {
    getCatalog() {
      return apiRequest<Array<{ id: string; title: string; description: string }>>('/api/v1/reports/catalog');
    },
    downloadReport(reportType: string, format: 'xlsx' | 'pdf' | 'csv', departmentCode?: string, semester?: number) {
      const p = new URLSearchParams({ reportType, format });
      if (departmentCode) p.set('departmentCode', departmentCode);
      if (semester) p.set('semester', String(semester));
      return apiDownload(`/api/v1/reports/export?${p.toString()}`, `${reportType}.${format}`);
    },
  },
};

export function hasAccess(role: Role, ...allowed: Role[]): boolean {
  return allowed.includes(role);
}

export const staticData = {
  DEPARTMENTS, FACULTY, SUBJECTS, BOOKS, COMPANIES, HOSTELS, BUSES,
  EVENTS, CLUBS, SPORTS, RESEARCH, NEWS, TESTIMONIALS, SCAN_DEVICES,
  INVENTORY, MAINTENANCE, FACILITIES,
};
