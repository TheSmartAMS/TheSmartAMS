import { useState } from 'react';
import {
  BookOpen, Search, Library, Users, Plus, ArrowRightLeft, DollarSign,
  BedDouble, Bus, FileText, BarChart3, FileClock, Package, Wrench,
  Calendar, ScrollText, FlaskConical, Trophy, Users2, Building2,
  GraduationCap, ClipboardList, Settings, Bell, CheckCircle2, XCircle,
  Clock, Download, Filter, Award,
} from 'lucide-react';
import { db, staticData } from '@/lib/store';
import { Card, Badge, Button, Input, Select, StatCard, SectionHeader, DataTable, EmptyState, Avatar, ProgressBar } from '@/components/ui';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/context/ToastContext';
import { useAuth } from '@/context/AuthContext';
import { formatDate, formatTime } from '@/lib/crypto';
import {
  ChartCard, DepartmentStrengthChart, AttendanceTrendChart, FeeCollectionChart,
  PlacementChart, HostelOccupancyChart,
} from '@/components/charts';

export function FacultyPage() {
  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-navy-900">Faculty Management</h1>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={<GraduationCap className="w-5 h-5" />} label="Total Faculty" value={staticData.FACULTY.length} color="royal" />
        <StatCard icon={<Users className="w-5 h-5" />} label="Departments" value={staticData.DEPARTMENTS.length} color="navy" />
        <StatCard icon={<BookOpen className="w-5 h-5" />} label="Subjects" value={staticData.SUBJECTS.length} color="gold" />
        <StatCard icon={<Award className="w-5 h-5" />} label="Avg Experience" value={`${Math.round(staticData.FACULTY.reduce((a, f) => a + f.experience, 0) / staticData.FACULTY.length)} yrs`} color="success" />
      </div>
      <Card className="p-4">
        <SectionHeader title="Faculty Directory" />
        <DataTable
          columns={[
            { key: 'name', label: 'Name', render: (f: any) => <div className="flex items-center gap-2"><Avatar name={f.name} size="sm" /><div><p className="font-medium text-navy-900">{f.name}</p><p className="text-xs text-gray-500">{f.email}</p></div></div> },
            { key: 'departmentCode', label: 'Dept' },
            { key: 'designation', label: 'Designation' },
            { key: 'qualification', label: 'Qualification' },
            { key: 'specialization', label: 'Specialization' },
            { key: 'experience', label: 'Experience', render: (f: any) => `${f.experience} years` },
          ]}
          data={staticData.FACULTY}
        />
      </Card>
    </div>
  );
}

export function DepartmentsPage() {
  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-navy-900">Departments</h1>
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
        {staticData.DEPARTMENTS.map(d => (
          <Card key={d.code} hover className="p-5">
            <div className="flex items-start justify-between mb-3">
              <div className="w-12 h-12 rounded-xl bg-navy-800 flex items-center justify-center"><Building2 className="w-6 h-6 text-gold-400" /></div>
              <Badge variant="navy">{d.code}</Badge>
            </div>
            <h3 className="font-display font-bold text-navy-900 text-sm mb-1">{d.fullName}</h3>
            <p className="text-xs text-gray-500 mb-3">HOD: {d.hod}</p>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div><p className="text-gray-400">Students</p><p className="font-bold text-navy-900">{d.studentCount}</p></div>
              <div><p className="text-gray-400">Faculty</p><p className="font-bold text-navy-900">{d.facultyCount}</p></div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function SubjectsPage() {
  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-navy-900">Subjects</h1>
      <Card className="p-4">
        <DataTable
          columns={[
            { key: 'code', label: 'Code' }, { key: 'name', label: 'Subject Name' },
            { key: 'departmentCode', label: 'Dept' }, { key: 'semester', label: 'Sem' },
            { key: 'credits', label: 'Credits' },
          ]}
          data={staticData.SUBJECTS}
        />
      </Card>
    </div>
  );
}

export function AttendancePage() {
  const { show } = useToast();
  const { user } = useAuth();
  const [sessionActive, setSessionActive] = useState(false);
  const [dept, setDept] = useState(user?.departmentCode || 'CSE');
  const [section, setSection] = useState('A');
  const [subject, setSubject] = useState('CS703');
  const [scanned, setScanned] = useState<string[]>([]);

  const students = db.getStudents().filter(s => s.departmentCode === dept && s.section === section);

  const handleSimulate = () => {
    const random = students[Math.floor(Math.random() * students.length)];
    if (random && !scanned.includes(random.registerNo)) {
      setScanned(prev => [...prev, random.registerNo]);
      show('success', `Attendance recorded: ${random.name} (${random.registerNo})`);
    } else if (random) {
      show('warning', `ATTENDANCE ALREADY RECORDED for ${random.name}`);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-navy-900">Classroom Attendance</h1>
      <Card className="p-5">
        <SectionHeader title="Start Attendance Session" />
        <div className="flex gap-3 flex-wrap items-end">
          <Select label="Department" value={dept} onChange={e => setDept(e.target.value)} className="w-40">{staticData.DEPARTMENTS.map(d => <option key={d.code} value={d.code}>{d.code}</option>)}</Select>
          <Select label="Section" value={section} onChange={e => setSection(e.target.value)} className="w-24"><option value="A">A</option><option value="B">B</option></Select>
          <Select label="Subject" value={subject} onChange={e => setSubject(e.target.value)} className="w-48">{staticData.SUBJECTS.map(s => <option key={s.code} value={s.code}>{s.code} - {s.name}</option>)}</Select>
          <Select label="Period" className="w-24"><option>1</option><option>2</option><option>3</option><option>4</option><option>5</option><option>6</option></Select>
          {!sessionActive ? (
            <Button variant="primary" onClick={() => { setSessionActive(true); setScanned([]); show('success', 'Attendance session started. Students can now scan their Smart IDs.'); }}>Start Session</Button>
          ) : (
            <Button variant="danger" onClick={() => { setSessionActive(false); show('info', `Session ended. ${scanned.length}/${students.length} students marked present.`); }}>End Session</Button>
          )}
          {sessionActive && <Button variant="gold" onClick={handleSimulate}>Simulate Scan</Button>}
        </div>
        {sessionActive && (
          <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-3">
            <StatCard icon={<CheckCircle2 className="w-5 h-5" />} label="Present" value={scanned.length} color="success" />
            <StatCard icon={<XCircle className="w-5 h-5" />} label="Absent" value={students.length - scanned.length} color="error" />
            <StatCard icon={<Users className="w-5 h-5" />} label="Total" value={students.length} color="royal" />
            <StatCard icon={<Clock className="w-5 h-5" />} label="Status" value="Live" color="gold" />
          </div>
        )}
      </Card>
      {sessionActive && (
        <Card className="p-4">
          <SectionHeader title="Student Attendance" subtitle={`${dept} - Section ${section} - ${subject}`} />
          <div className="space-y-2">
            {students.map(s => (
              <div key={s.registerNo} className="flex items-center justify-between p-3 rounded-xl bg-gray-50">
                <div className="flex items-center gap-3"><Avatar name={s.name} color={s.photoColor} size="sm" /><div><p className="text-sm font-medium text-navy-900">{s.name}</p><p className="text-xs text-gray-500">{s.registerNo}</p></div></div>
                <Badge variant={scanned.includes(s.registerNo) ? 'success' : 'default'}>{scanned.includes(s.registerNo) ? 'Present' : 'Absent'}</Badge>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}

export function TimetablePage() {
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const periods = [
    { p: 1, time: '09:00-09:50' }, { p: 2, time: '09:50-10:40' }, { p: 3, time: '10:40-11:30' },
    { p: 4, time: '11:30-12:20' }, { p: 5, time: '01:00-01:50' }, { p: 6, time: '01:50-02:40' },
    { p: 7, time: '02:40-03:30' }, { p: 8, time: '03:30-04:20' },
  ];
  const [department, setDepartment] = useState('CSE');
  const [semester, setSemester] = useState(7);
  const [section, setSection] = useState('A');
  const slots = db.getTimetable().filter(slot => slot.departmentCode === department && slot.semester === semester && slot.section === section);
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="font-display text-2xl font-bold text-navy-900">Timetable Management</h1><p className="text-sm text-gray-500">Published schedules grouped by academic class.</p></div>
        <div className="flex gap-2">
          <Select value={department} onChange={e => setDepartment(e.target.value)}>{staticData.DEPARTMENTS.map(d => <option key={d.code} value={d.code}>{d.code}</option>)}</Select>
          <Select value={String(semester)} onChange={e => setSemester(Number(e.target.value))}>{[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s}>Semester {s}</option>)}</Select>
          <Select value={section} onChange={e => setSection(e.target.value)}><option>A</option><option>B</option><option>C</option></Select>
        </div>
      </div>
      <Card className="p-4 overflow-x-auto">
        {slots.length === 0 && <div className="mb-3 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-700">No timetable is published for {department} · Semester {semester} · Section {section}.</div>}
        <table className="w-full text-sm">
          <thead><tr className="border-b border-gray-100"><th className="px-3 py-2 text-left text-xs font-semibold text-navy-600">Day / Period</th>{periods.map(p => <th key={p.p} className="px-3 py-2 text-left text-xs font-semibold text-navy-600">P{p.p}<br /><span className="text-gray-400 font-normal">{p.time}</span></th>)}</tr></thead>
          <tbody>
            {days.map(day => (
              <tr key={day} className="border-b border-gray-50">
                <td className="px-3 py-3 font-medium text-navy-900">{day}</td>
                {periods.map(p => {
                  const slot = slots.find(item => item.day === day && item.period === p.p);
                  const isSpecial = slot?.type === 'laboratory' || slot?.type === 'seminar' || slot?.type === 'library';
                  return <td key={p.p} className={`px-3 py-3 text-xs ${slot ? (isSpecial ? 'bg-gold-50 text-gold-700' : 'bg-royal-50/50 text-navy-700') : 'bg-gray-50 text-gray-300'} rounded-lg`}>{slot ? `${slot.subjectCode} · ${slot.subject}` : '—'}</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

export function AssignmentsPage() {
  const { user } = useAuth();
  const { show } = useToast();
  const student = db.getStudent(user?.linkedStudentRegNo || '');
  if (user?.role === 'student' && student) {
    const applicable = [
      { id: 'A1', title: 'AI Assignment 3 - Search Algorithms', subject: 'CS703', departmentCode: 'CSE', semester: 7, section: 'A', dueDate: '2026-08-10', faculty: 'Dr. R. Senthil Kumar', status: 'submitted', maxMarks: 20 },
      { id: 'A2', title: 'ML Project - Image Classification', subject: 'CS803', departmentCode: 'CSE', semester: 7, section: 'A', dueDate: '2026-08-15', faculty: 'Dr. M. Priya', status: 'pending', maxMarks: 50 },
      { id: 'A3', title: 'Cloud Lab - Deploy Microservices', subject: 'CS801', departmentCode: 'CSE', semester: 7, section: 'A', dueDate: '2026-08-08', faculty: 'Dr. R. Senthil Kumar', status: 'graded', maxMarks: 30 },
    ].filter(a => a.departmentCode === student.departmentCode && a.semester === student.semester && a.section === student.section);
    return (
      <div className="space-y-6">
        <div><h1 className="font-display text-2xl font-bold text-navy-900">Assignments</h1><p className="text-sm text-gray-500">{student.departmentCode} · Semester {student.semester} · Section {student.section}</p></div>
        {applicable.length === 0 ? <Card className="p-10"><EmptyState icon={<ClipboardList className="w-6 h-6" />} title="No assignments" message="No assignments are assigned to your class." /></Card> : <div className="space-y-3">{applicable.map(a => (
          <Card key={a.id} className="p-4 flex items-start justify-between gap-3">
            <div><h3 className="font-semibold text-navy-900 text-sm">{a.title}</h3><p className="text-xs text-gray-500 mt-1">{a.subject} · Due: {a.dueDate}</p><p className="text-xs text-gray-400">{a.faculty} · Max Marks: {a.maxMarks}</p></div>
            <div className="flex flex-col items-end gap-2"><Badge variant={a.status === 'submitted' || a.status === 'graded' ? 'success' : 'warning'}>{a.status}</Badge>{a.status === 'pending' && <Button size="sm" variant="primary" onClick={() => show('success', `${a.title} submitted successfully.`)}>Submit</Button>}</div>
          </Card>
        ))}</div>}
      </div>
    );
  }
  if (user?.role === 'student') return <Card className="p-10"><EmptyState icon={<ClipboardList className="w-6 h-6" />} title="Student record not found" message="No student profile is linked to this account." /></Card>;
  const assignments = [
    { id: 'A1', title: 'AI Assignment 3 — Search Algorithms', subject: 'CS703', departmentCode: 'CSE', semester: 7, section: 'A', dueDate: '2026-08-10', faculty: 'Dr. R. Senthil Kumar', status: 'pending', maxMarks: 20 },
    { id: 'A2', title: 'ML Project — Image Classification', subject: 'CS803', departmentCode: 'CSE', semester: 7, section: 'A', dueDate: '2026-08-15', faculty: 'Dr. M. Priya', status: 'pending', maxMarks: 50 },
    { id: 'A3', title: 'Cloud Lab — Deploy Microservices', subject: 'CS801', departmentCode: 'CSE', semester: 7, section: 'A', dueDate: '2026-08-08', faculty: 'Dr. R. Senthil Kumar', status: 'submitted', maxMarks: 30 },
  ];
  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-navy-900">Assignments</h1>
      <div className="space-y-3">
        {assignments.map(a => (
          <Card key={a.id} hover className="p-4 flex items-start justify-between flex-wrap gap-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-royal-50 flex items-center justify-center"><ClipboardList className="w-5 h-5 text-royal-600" /></div>
              <div><h3 className="font-semibold text-navy-900 text-sm">{a.title}</h3><p className="text-xs text-gray-500 mt-1">{a.subject} · {a.departmentCode}-{a.section} · Due: {a.dueDate}</p><p className="text-xs text-gray-400">Faculty: {a.faculty} · Max Marks: {a.maxMarks}</p></div>
            </div>
            <Badge variant={a.status === 'submitted' ? 'success' : a.status === 'graded' ? 'navy' : 'warning'}>{a.status}</Badge>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function ExamsPage() {
  const { user } = useAuth();
  const student = db.getStudent(user?.linkedStudentRegNo || '');
  if (user?.role === 'student') {
    if (!student) return <Card className="p-10"><EmptyState icon={<FileText className="w-6 h-6" />} title="Student record not found" message="No student profile is linked to this account." /></Card>;
    const schedules = [
      { date: '2026-08-28', subject: 'CS703 - Artificial Intelligence', time: '09:00-12:00', hall: 'Exam Hall-1', mode: 'Offline' },
      { date: '2026-08-29', subject: 'CS801 - Cloud Computing', time: '09:00-12:00', hall: 'Exam Hall-2', mode: 'Offline' },
      { date: '2026-08-30', subject: 'CS803 - Machine Learning', time: '09:00-12:00', hall: 'Exam Hall-1', mode: 'Offline' },
    ].filter(schedule => schedule.subject.startsWith(student.departmentCode === 'CSE' ? 'CS' : 'XX'));
    return (
      <div className="space-y-6">
        <div><h1 className="font-display text-2xl font-bold text-navy-900">Examinations</h1><p className="text-sm text-gray-500">Registration: {student.registerNo}</p></div>
        <Card className="p-4"><SectionHeader title={`Semester ${student.semester} Examination Schedule`} /><DataTable columns={[{ key: 'date', label: 'Date' }, { key: 'subject', label: 'Subject' }, { key: 'time', label: 'Time' }, { key: 'hall', label: 'Hall' }, { key: 'mode', label: 'Mode' }]} data={schedules} emptyMessage="No examinations scheduled for your class" /></Card>
      </div>
    );
  }
  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-navy-900">Examinations</h1>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={<FileText className="w-5 h-5" />} label="Upcoming Exams" value={6} color="royal" />
        <StatCard icon={<Clock className="w-5 h-5" />} label="Ongoing" value={0} color="warning" />
        <StatCard icon={<CheckCircle2 className="w-5 h-5" />} label="Completed" value={12} color="success" />
        <StatCard icon={<Users className="w-5 h-5" />} label="Registered" value={5248} color="navy" />
      </div>
      <Card className="p-4">
        <SectionHeader title="Exam Schedule — Semester VII" />
        <DataTable
          columns={[
            { key: 'date', label: 'Date' }, { key: 'subject', label: 'Subject' }, { key: 'time', label: 'Time' },
            { key: 'hall', label: 'Hall' }, { key: 'mode', label: 'Mode' },
          ]}
          data={[
            { date: '2026-08-28', subject: 'CS703 - AI', time: '09:00-12:00', hall: 'Exam Hall-1', mode: 'Online' },
            { date: '2026-08-29', subject: 'CS801 - Cloud', time: '09:00-12:00', hall: 'Exam Hall-2', mode: 'Online' },
            { date: '2026-08-30', subject: 'CS803 - ML', time: '09:00-12:00', hall: 'Exam Hall-1', mode: 'Online' },
            { date: '2026-08-31', subject: 'CS702 - Web Tech', time: '09:00-12:00', hall: 'Exam Hall-2', mode: 'Online' },
          ]}
        />
      </Card>
    </div>
  );
}

export function ResultsPage() {
  const { user } = useAuth();
  const student = db.getStudents().find(s => s.registerNo === user?.linkedStudentRegNo);
  if (!student) return <Card className="p-10"><EmptyState icon={<Award className="w-6 h-6" />} title="Results unavailable" message="No student record is linked to this account." /></Card>;
  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-navy-900">Results — {student.name}</h1>
      <Card className="p-4">
        <DataTable
          columns={[
            { key: 'semester', label: 'Semester', render: (r: any) => `Semester ${r.semester}` },
            { key: 'gpa', label: 'GPA', render: (r: any) => <span className="font-bold text-royal-600">{r.gpa}</span> },
            { key: 'credits', label: 'Credits' },
            { key: 'result', label: 'Result', render: (r: any) => <Badge variant={r.result === 'PASS' ? 'success' : 'error'}>{r.result}</Badge> },
          ]}
          data={student.semesterResults}
        />
      </Card>
      {student.semesterResults.length > 0 && <Card className="p-4"><SectionHeader title="Subject-wise Marks" subtitle={`CGPA: ${student.cgpa} · Arrears: ${student.arrearCount}`} /><DataTable columns={[{ key: 'semester', label: 'Semester', render: row => `Semester ${row.semester}` }, { key: 'code', label: 'Subject Code' }, { key: 'name', label: 'Subject' }, { key: 'internal', label: 'Internal' }, { key: 'external', label: 'External' }, { key: 'total', label: 'Total' }, { key: 'grade', label: 'Grade' }, { key: 'result', label: 'Result', render: row => <Badge variant={row.result === 'PASS' ? 'success' : 'error'}>{row.result}</Badge> }]} data={student.semesterResults.flatMap(result => result.subjects.map(subject => ({ ...subject, semester: result.semester })))} emptyMessage="No subject marks available" /></Card>}
    </div>
  );
}

export function AdmissionsPage() {
  const { show } = useToast();
  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-navy-900">Admissions</h1>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={<Users className="w-5 h-5" />} label="Applications" value={320} color="royal" />
        <StatCard icon={<CheckCircle2 className="w-5 h-5" />} label="Verified" value={185} color="success" />
        <StatCard icon={<Clock className="w-5 h-5" />} label="Pending" value={135} color="warning" />
        <StatCard icon={<Award className="w-5 h-5" />} label="Admitted" value={120} color="gold" />
      </div>
      <Card className="p-5">
        <SectionHeader title="Recent Applications" action={<Button size="sm" variant="primary" onClick={() => show('info', 'Application review — demo feature.')}>Review</Button>} />
        <DataTable
          columns={[
            { key: 'name', label: 'Applicant' }, { key: 'dept', label: 'Program' }, { key: 'date', label: 'Applied' },
            { key: 'status', label: 'Status', render: (r: any) => <Badge variant={r.status === 'verified' ? 'success' : 'warning'}>{r.status}</Badge> },
          ]}
          data={[
            { name: 'Rahul Sharma', dept: 'B.E. CSE', date: '2026-08-01', status: 'verified' },
            { name: 'Sneha Reddy', dept: 'B.E. AIDS', date: '2026-08-02', status: 'pending' },
            { name: 'Vignesh Kumar', dept: 'B.Tech IT', date: '2026-08-03', status: 'verified' },
          ]}
        />
      </Card>
    </div>
  );
}

export function FeesPage() {
  const { user } = useAuth();
  const students = db.getStudents();
  if (user?.role === 'student') {
    const student = students.find(candidate => candidate.registerNo === user.linkedStudentRegNo);
    if (!student) {
      return (
        <Card className="p-10">
          <EmptyState icon={<DollarSign className="w-6 h-6" />} title="Fee Account Not Found" message="No fee account is linked to your authenticated registration number." />
        </Card>
      );
    }

    const tuition = { total: 85000, paid: 85000 };
    const hostel = { total: student.hostelBlock ? 45000 : 0, paid: student.hostelBlock ? 30000 : 0 };
    const transport = { total: student.busNo ? 24000 : 0, paid: student.busNo ? 24000 : 0 };
    const examination = { total: 5000, paid: 5000 };
    const other = { total: 11000, paid: 8000 };
    const total = tuition.total + hostel.total + transport.total + examination.total + other.total;
    const paid = tuition.paid + hostel.paid + transport.paid + examination.paid + other.paid;
    const pending = Math.max(0, total - paid);
    const progress = total > 0 ? Math.round(paid / total * 100) : 0;
    const breakdown = [
      { name: 'Tuition Fees', ...tuition },
      { name: 'Hostel Fees', ...hostel },
      { name: 'Transport Fees', ...transport },
      { name: 'Examination Fees', ...examination },
      { name: 'Other Fees', ...other },
    ];
    const paymentHistory = [
      { date: '2026-06-18', transactionId: `TXN-${student.registerNo.slice(-6)}-01`, mode: 'UPI', amount: tuition.paid, status: 'Paid' },
      { date: '2026-07-08', transactionId: `TXN-${student.registerNo.slice(-6)}-02`, mode: 'Net Banking', amount: transport.paid, status: 'Paid' },
      ...(hostel.paid > 0 ? [{ date: '2026-07-22', transactionId: `TXN-${student.registerNo.slice(-6)}-03`, mode: 'Bank Transfer', amount: hostel.paid, status: 'Paid' }] : []),
      { date: '2026-07-29', transactionId: `TXN-${student.registerNo.slice(-6)}-04`, mode: 'UPI', amount: examination.paid + other.paid, status: 'Paid' },
    ];
    const money = (amount: number) => `₹${amount.toLocaleString('en-IN')}`;

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold text-navy-900">My Fees</h1>
            <p className="text-sm text-gray-500 mt-1">Authenticated student fee account</p>
          </div>
          <Button variant="outline" icon={<Download className="w-4 h-4" />} onClick={() => window.print()}>Download Fee Receipt</Button>
        </div>

        <Card className="p-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Avatar name={student.name} color={student.photoColor} size="lg" />
              <div>
                <h2 className="font-display text-lg font-bold text-navy-900">{student.name}</h2>
                <p className="text-sm text-royal-600 font-medium">{student.registerNo}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-8 gap-y-2 text-sm">
              <div><p className="text-gray-400">Department</p><p className="font-medium text-navy-900">{student.departmentName}</p></div>
              <div><p className="text-gray-400">Year</p><p className="font-medium text-navy-900">{student.year}</p></div>
              <div><p className="text-gray-400">Semester</p><p className="font-medium text-navy-900">{student.semester}</p></div>
            </div>
          </div>
        </Card>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard icon={<DollarSign className="w-5 h-5" />} label="Total Fees" value={money(total)} color="royal" />
          <StatCard icon={<CheckCircle2 className="w-5 h-5" />} label="Paid Amount" value={money(paid)} color="success" />
          <StatCard icon={<XCircle className="w-5 h-5" />} label="Pending Amount" value={money(pending)} color={pending > 0 ? 'error' : 'success'} />
          <StatCard icon={<BarChart3 className="w-5 h-5" />} label="Payment Status" value={pending > 0 ? 'Partially Paid' : 'Fully Paid'} color={pending > 0 ? 'warning' : 'success'} />
        </div>

        <Card className="p-5">
          <div className="flex items-center justify-between gap-3 mb-3">
            <div><h3 className="font-display font-bold text-navy-900">Payment Progress</h3><p className="text-xs text-gray-500 mt-1">{progress}% of total fees paid</p></div>
            <Badge variant={progress === 100 ? 'success' : 'warning'}>{progress}% Paid</Badge>
          </div>
          <ProgressBar value={progress} />
        </Card>

        <div className="grid lg:grid-cols-3 gap-5">
          <Card className="p-5 lg:col-span-2">
            <SectionHeader title="Fee Breakdown" subtitle="Component-wise fee account" />
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="border-b border-gray-100 text-left text-gray-500"><th className="py-3 pr-4">Fee Component</th><th className="py-3 px-3">Total</th><th className="py-3 px-3">Paid</th><th className="py-3 px-3">Pending</th></tr></thead>
                <tbody>{breakdown.map(fee => (
                  <tr key={fee.name} className="border-b border-gray-50 last:border-0"><td className="py-3 pr-4 font-medium text-navy-900">{fee.name}</td><td className="py-3 px-3">{money(fee.total)}</td><td className="py-3 px-3 text-success-600">{money(fee.paid)}</td><td className="py-3 px-3 text-error-600">{money(fee.total - fee.paid)}</td></tr>
                ))}</tbody>
              </table>
            </div>
          </Card>
          <Card className="p-5">
            <SectionHeader title="Fee Alerts" />
            {pending > 0 ? (
              <div className="rounded-xl bg-warning-50 border border-warning-100 p-4">
                <p className="font-semibold text-warning-700">Payment pending</p>
                <p className="text-sm text-gray-600 mt-1">{money(pending)} is due for the current academic term.</p>
                <p className="text-xs text-gray-500 mt-3">Upcoming due date: 15 Aug 2026</p>
              </div>
            ) : (
              <div className="rounded-xl bg-success-50 border border-success-100 p-4">
                <p className="font-semibold text-success-700">No pending fees</p>
              </div>
            )}
          </Card>
        </div>

        <Card className="p-4">
          <SectionHeader title="Payment History" subtitle="Payments linked to your registration number" />
          <DataTable
            columns={[
              { key: 'date', label: 'Payment Date', render: row => formatDate(row.date) },
              { key: 'transactionId', label: 'Transaction ID' },
              { key: 'mode', label: 'Payment Mode' },
              { key: 'amount', label: 'Amount Paid', render: row => money(row.amount) },
              { key: 'status', label: 'Status', render: row => <Badge variant="success">{row.status}</Badge> },
            ]}
            data={paymentHistory}
            emptyMessage="No payment history found"
          />
        </Card>
      </div>
    );
  }

  const totalFees = students.length * 110000;
  const collectedFees = Math.round(totalFees * 0.85);
  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-navy-900">Fee Management</h1>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={<DollarSign className="w-5 h-5" />} label="Total Fees" value={`₹${(totalFees / 10000000).toFixed(1)}Cr`} color="royal" />
        <StatCard icon={<CheckCircle2 className="w-5 h-5" />} label="Collected" value={`₹${(collectedFees / 10000000).toFixed(1)}Cr`} color="success" />
        <StatCard icon={<XCircle className="w-5 h-5" />} label="Pending" value={`₹${((totalFees - collectedFees) / 100000).toFixed(0)}L`} color="error" />
        <StatCard icon={<BarChart3 className="w-5 h-5" />} label="Collection %" value="85%" color="gold" />
      </div>
      <Card className="p-4">
        <SectionHeader title="Fee Records" />
        <DataTable
          columns={[
            { key: 'studentName', label: 'Student', render: (s: any) => <div><p className="font-medium">{s.name}</p><p className="text-xs text-gray-500">{s.registerNo}</p></div> },
            { key: 'departmentCode', label: 'Dept' },
            { key: 'tuition', label: 'Tuition', render: () => <Badge variant="success">Paid</Badge> },
            { key: 'hostel', label: 'Hostel', render: (s: any) => <Badge variant={s.hostelBlock ? 'success' : 'default'}>{s.hostelBlock ? 'Paid' : 'N/A'}</Badge> },
            { key: 'transport', label: 'Transport', render: (s: any) => <Badge variant={s.busNo ? 'success' : 'default'}>{s.busNo ? 'Paid' : 'N/A'}</Badge> },
            { key: 'status', label: 'Overall', render: () => <Badge variant="success">Clear</Badge> },
          ]}
          data={students.slice(0, 20)}
        />
      </Card>
    </div>
  );
}

export function LibraryPage() {
  const { show } = useToast();
  const { user } = useAuth();
  const [search, setSearch] = useState('');
  const [issueOpen, setIssueOpen] = useState(false);
  const [issueBook, setIssueBook] = useState('');
  const [issueStudent, setIssueStudent] = useState('');
  const issues = db.getBookIssues();

  if (user?.role === 'student') {
    const student = db.getStudent(user.linkedStudentRegNo || '');
    const studentIssues = student ? issues.filter(issue => issue.studentRegNo === student.registerNo) : [];
    return (
      <div className="space-y-6">
        <div><h1 className="font-display text-2xl font-bold text-navy-900">My Library</h1><p className="text-sm text-gray-500">Books borrowed by {student?.registerNo || 'your account'}</p></div>
        {!student ? <Card className="p-10"><EmptyState icon={<Library className="w-6 h-6" />} title="Student record not found" message="No student profile is linked to this account." /></Card> : (
          <Card className="p-4"><SectionHeader title="Borrowed Books" />
            <div className="space-y-3">{studentIssues.length ? studentIssues.map(issue => <div key={issue.id} className="rounded-xl border border-gray-100 p-4 flex justify-between gap-3"><div><p className="font-medium text-navy-900">{issue.bookTitle}</p><p className="text-xs text-gray-500 mt-1">Issued: {issue.issueDate} · Due: {issue.dueDate}</p><p className="text-xs text-gray-400 mt-1">Fine: ₹{issue.fine}</p></div><Badge variant={issue.status === 'returned' ? 'success' : issue.status === 'overdue' ? 'error' : 'warning'}>{issue.status}</Badge></div>) : <EmptyState icon={<BookOpen className="w-6 h-6" />} title="No borrowed books" message="There are no library records for this student." />}</div>
          </Card>
        )}
      </div>
    );
  }

  const filteredBooks = staticData.BOOKS.filter(b => b.title.toLowerCase().includes(search.toLowerCase()) || b.author.toLowerCase().includes(search.toLowerCase()));

  const handleIssue = () => {
    if (!issueBook || !issueStudent) { show('error', 'Select both book and student.'); return; }
    const book = staticData.BOOKS.find(b => b.id === issueBook);
    const student = db.getStudents().find(s => s.registerNo === issueStudent);
    if (!book || !student) { show('error', 'Book or student not found.'); return; }
    db.addBookIssue({
      id: `BI${Date.now()}`, bookId: book.id, bookTitle: book.title,
      studentRegNo: student.registerNo, studentName: student.name,
      issueDate: new Date().toISOString().slice(0, 10),
      dueDate: new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10),
      fine: 0, status: 'issued',
    });
    db.addAuditLog({ user: user?.username || '', role: user?.role || 'librarian', action: 'Book Issued', module: 'Library', target: `${book.id} → ${student.registerNo}` });
    show('success', `Book issued: ${book.title} to ${student.name}`);
    setIssueOpen(false); setIssueBook(''); setIssueStudent('');
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-navy-900">Library Management</h1>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={<BookOpen className="w-5 h-5" />} label="Total Books" value={staticData.BOOKS.length} color="royal" />
        <StatCard icon={<ArrowRightLeft className="w-5 h-5" />} label="Issued" value={issues.filter(i => i.status === 'issued').length} color="warning" />
        <StatCard icon={<CheckCircle2 className="w-5 h-5" />} label="Returned" value={issues.filter(i => i.status === 'returned').length} color="success" />
        <StatCard icon={<Users className="w-5 h-5" />} label="Visits Today" value={db.getLibraryVisits().length} color="navy" />
      </div>
      <div className="grid lg:grid-cols-2 gap-5">
        <Card className="p-4">
          <div className="flex items-center justify-between mb-4"><SectionHeader title="Book Catalog" /><Button size="sm" variant="primary" icon={<Plus className="w-3.5 h-3.5" />} onClick={() => setIssueOpen(true)}>Issue Book</Button></div>
          <div className="relative mb-3"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" /><Input placeholder="Search books..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" /></div>
          <div className="max-h-96 overflow-y-auto space-y-2">
            {filteredBooks.map(b => (
              <div key={b.id} className="p-3 rounded-xl border border-gray-100">
                <div className="flex items-start justify-between"><div><p className="text-sm font-medium text-navy-900">{b.title}</p><p className="text-xs text-gray-500">{b.author}</p></div><Badge variant={b.available > 0 ? 'success' : 'error'}>{b.available > 0 ? `${b.available} avail` : 'Out'}</Badge></div>
              </div>
            ))}
          </div>
        </Card>
        <Card className="p-4">
          <SectionHeader title="Issue/Return Records" />
          <div className="max-h-96 overflow-y-auto space-y-2">
            {issues.map(i => (
              <div key={i.id} className="p-3 rounded-xl border border-gray-100">
                <div className="flex items-start justify-between"><div><p className="text-sm font-medium text-navy-900">{i.bookTitle}</p><p className="text-xs text-gray-500">{i.studentName} · {i.studentRegNo}</p><p className="text-xs text-gray-400">Due: {i.dueDate}</p></div>
                <div><Badge variant={i.status === 'returned' ? 'success' : i.status === 'overdue' ? 'error' : 'warning'}>{i.status}</Badge>{i.status === 'issued' && <Button size="sm" variant="ghost" className="mt-1" onClick={() => { db.returnBook(i.id); show('success', 'Book returned.'); }}>Return</Button>}</div></div>
              </div>
            ))}
          </div>
        </Card>
      </div>
      <Modal open={issueOpen} onClose={() => setIssueOpen(false)} title="Issue Book" footer={<><Button variant="outline" onClick={() => setIssueOpen(false)}>Cancel</Button><Button variant="primary" onClick={handleIssue}>Issue Book</Button></>}>
        <div className="space-y-4">
          <Select label="Book" value={issueBook} onChange={e => setIssueBook(e.target.value)}><option value="">Select book...</option>{staticData.BOOKS.filter(b => b.available > 0).map(b => <option key={b.id} value={b.id}>{b.title}</option>)}</Select>
          <Select label="Student" value={issueStudent} onChange={e => setIssueStudent(e.target.value)}><option value="">Select student...</option>{db.getStudents().slice(0, 30).map(s => <option key={s.registerNo} value={s.registerNo}>{s.name} ({s.registerNo})</option>)}</Select>
        </div>
      </Modal>
    </div>
  );
}

export function HostelPage() {
  const { show } = useToast();
  const { user } = useAuth();
  if (user?.role === 'student') {
    const student = db.getStudent(user.linkedStudentRegNo || '');
    if (!student || !student.hostelBlock || !student.hostelRoom) return <Card className="p-10"><EmptyState icon={<BedDouble className="w-6 h-6" />} title="No hostel allocation" message="No hostel room is assigned to your account." /></Card>;
    return (
      <div className="space-y-6"><h1 className="font-display text-2xl font-bold text-navy-900">My Hostel</h1><Card className="p-5"><div className="grid sm:grid-cols-3 gap-4"><div><p className="text-xs text-gray-400">Block</p><p className="font-bold text-navy-900">{student.hostelBlock}</p></div><div><p className="text-xs text-gray-400">Room</p><p className="font-bold text-navy-900">{student.hostelRoom}</p></div><div><p className="text-xs text-gray-400">Hostel Fee</p><p className="font-bold text-navy-900">₹45,000</p></div></div></Card></div>
    );
  }
  const students = db.getStudents().filter(s => s.hostelBlock);
  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-navy-900">Hostel Management</h1>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={<BedDouble className="w-5 h-5" />} label="Total Students" value={students.length} color="royal" />
        <StatCard icon={<CheckCircle2 className="w-5 h-5" />} label="Inside" value={Math.round(students.length * 0.85)} color="success" />
        <StatCard icon={<XCircle className="w-5 h-5" />} label="Outside" value={Math.round(students.length * 0.12)} color="warning" />
        <StatCard icon={<Clock className="w-5 h-5" />} label="Late Returns" value={5} color="error" />
      </div>
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {staticData.HOSTELS.map(h => (
          <Card key={h.block} className="p-5">
            <div className="flex items-start justify-between mb-3"><div><h3 className="font-display font-bold text-navy-900">{h.block}</h3><Badge variant={h.type === 'Boys' ? 'navy' : 'error'} className="mt-1">{h.type}</Badge></div><BedDouble className="w-8 h-8 text-royal-400" /></div>
            <ProgressBar value={h.occupied} max={h.capacity} color="royal" label={`${h.occupied}/${h.capacity} occupied`} />
            <p className="text-xs text-gray-400 mt-2">Warden: {h.warden}</p>
          </Card>
        ))}
      </div>
      <Card className="p-4">
        <SectionHeader title="Hostel Residents" />
        <DataTable
          columns={[
            { key: 'name', label: 'Student', render: (s: any) => <div><p className="font-medium">{s.name}</p><p className="text-xs text-gray-500">{s.registerNo}</p></div> },
            { key: 'hostelBlock', label: 'Block' }, { key: 'hostelRoom', label: 'Room' },
            { key: 'departmentCode', label: 'Dept' },
            { key: 'status', label: 'Status', render: () => <Badge variant="success">Checked In</Badge> },
          ]}
          data={students.slice(0, 20)}
        />
      </Card>
    </div>
  );
}

export function TransportPage() {
  const { user } = useAuth();
  if (user?.role === 'student') {
    const student = db.getStudent(user.linkedStudentRegNo || '');
    if (!student || !student.busNo) return <Card className="p-10"><EmptyState icon={<Bus className="w-6 h-6" />} title="No transport allocation" message="No bus route is assigned to your account." /></Card>;
    const bus = staticData.BUSES.find(item => item.busNo === student.busNo);
    return (
      <div className="space-y-6"><h1 className="font-display text-2xl font-bold text-navy-900">My Transport</h1><Card className="p-5"><div className="grid sm:grid-cols-2 gap-5"><div><p className="text-xs text-gray-400">Bus</p><p className="font-bold text-navy-900">{student.busNo}</p></div><div><p className="text-xs text-gray-400">Route</p><p className="font-medium">{student.busRoute || bus?.route || '-'}</p></div><div><p className="text-xs text-gray-400">Assigned Stop</p><p className="font-medium">{student.busStop || '-'}</p></div><div><p className="text-xs text-gray-400">Driver</p><p className="font-medium">{bus?.driver || '-'}</p></div></div></Card></div>
    );
  }
  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-navy-900">Transport Management</h1>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={<Bus className="w-5 h-5" />} label="Total Buses" value={staticData.BUSES.length} color="royal" />
        <StatCard icon={<Users className="w-5 h-5" />} label="Students" value={db.getStudents().filter(s => s.busNo).length} color="navy" />
        <StatCard icon={<CheckCircle2 className="w-5 h-5" />} label="Boarded" value={Math.round(db.getStudents().filter(s => s.busNo).length * 0.9)} color="success" />
        <StatCard icon={<XCircle className="w-5 h-5" />} label="Not Boarded" value={Math.round(db.getStudents().filter(s => s.busNo).length * 0.1)} color="warning" />
      </div>
      <div className="space-y-3">
        {staticData.BUSES.map(b => (
          <Card key={b.busNo} className="p-4">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-royal-50 flex items-center justify-center"><Bus className="w-6 h-6 text-royal-600" /></div>
                <div><p className="font-bold text-navy-900">{b.busNo}</p><p className="text-sm text-gray-500">{b.route}</p><p className="text-xs text-gray-400">Driver: {b.driver}</p></div>
              </div>
              <div className="flex items-center gap-3"><div className="w-32"><ProgressBar value={b.occupied} max={b.capacity} color="royal" /></div><span className="text-sm font-medium text-navy-900">{b.occupied}/{b.capacity}</span></div>
              <div className="flex gap-1 flex-wrap">{b.stops.map(s => <Badge key={s} variant="default">{s}</Badge>)}</div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function ResearchPage() {
  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-navy-900">Research & Innovation</h1>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={<FlaskConical className="w-5 h-5" />} label="Publications" value="120+" color="royal" />
        <StatCard icon={<FileText className="w-5 h-5" />} label="Patents" value="15" color="gold" />
        <StatCard icon={<Award className="w-5 h-5" />} label="Projects" value="30+" color="success" />
        <StatCard icon={<Users className="w-5 h-5" />} label="Scholars" value="45+" color="navy" />
      </div>
      <Card className="p-4">
        <SectionHeader title="Research Output" />
        <div className="space-y-2">
          {staticData.RESEARCH.map((r, i) => (
            <div key={i} className="p-3 rounded-xl border border-gray-100 flex items-start justify-between">
              <div><Badge variant={r.type === 'Patent' ? 'gold' : 'info'} className="mb-1">{r.type}</Badge><p className="font-medium text-navy-900 text-sm">{r.title}</p><p className="text-xs text-gray-500">{r.author} · {r.department} · {r.year}</p></div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

export function EventsPage() {
  const { user } = useAuth();
  const student = db.getStudent(user?.linkedStudentRegNo || '');
  if (user?.role === 'student') {
    if (!student) return <Card className="p-10"><EmptyState icon={<Calendar className="w-6 h-6" />} title="Student record not found" message="No student profile is linked to this account." /></Card>;
    const registeredIds = staticData.EVENTS.filter((_, index) => (student.registerNo.length + index) % 2 === 0).map(event => event.id);
    return <div className="space-y-6"><h1 className="font-display text-2xl font-bold text-navy-900">Events</h1>{staticData.EVENTS.map(event => <Card key={event.id} className="p-4"><div className="flex justify-between gap-3"><div><Badge variant={event.status === 'upcoming' ? 'gold' : 'default'}>{event.status}</Badge><h3 className="font-bold mt-2">{event.title}</h3><p className="text-sm text-gray-500">{event.description}</p></div><Badge variant={registeredIds.includes(event.id) ? 'success' : 'default'}>{registeredIds.includes(event.id) ? 'Registered' : 'Not Registered'}</Badge></div></Card>)}</div>;
  }
  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-navy-900">Events</h1>
      <div className="space-y-3">
        {staticData.EVENTS.map(e => (
          <Card key={e.id} hover className="p-4">
            <div className="flex items-start justify-between flex-wrap gap-3">
              <div className="flex-1">
                <div className="flex gap-2 mb-1"><Badge variant={e.status === 'upcoming' ? 'gold' : 'default'}>{e.status}</Badge><Badge variant="info">{e.type}</Badge></div>
                <h3 className="font-display font-bold text-navy-900">{e.title}</h3><p className="text-sm text-gray-500">{e.description}</p>
                <div className="flex gap-4 text-xs text-gray-400 mt-2"><span><Calendar className="w-3 h-3 inline" /> {e.date}</span><span>📍 {e.venue}</span></div>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function ClubsPage() {
  const { user } = useAuth();
  const student = db.getStudent(user?.linkedStudentRegNo || '');
  if (user?.role === 'student') {
    if (!student) return <Card className="p-10"><EmptyState icon={<Users2 className="w-6 h-6" />} title="Student record not found" message="No student profile is linked to this account." /></Card>;
    const joined = staticData.CLUBS.filter((_, index) => (student.registerNo.length + index) % 2 === 0);
    return <div className="space-y-6"><h1 className="font-display text-2xl font-bold text-navy-900">My Clubs</h1>{joined.length ? <div className="grid md:grid-cols-2 gap-4">{joined.map(club => <Card key={club.id} className="p-5"><Badge variant="success">Joined</Badge><h3 className="font-bold mt-2">{club.name}</h3><p className="text-sm text-gray-500">{club.description}</p><p className="text-xs text-gray-400 mt-2">Coordinator: {club.coordinator}</p></Card>)}</div> : <Card className="p-10"><EmptyState icon={<Users2 className="w-6 h-6" />} title="No clubs joined" message="You have not joined any clubs." /></Card>}</div>;
  }
  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-navy-900">Clubs & Societies</h1>
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {staticData.CLUBS.map(c => (
          <Card key={c.id} hover className="p-5"><div className="flex items-start justify-between mb-2"><Badge variant="info">{c.category}</Badge><span className="text-xs text-gray-500">{c.members} members</span></div><h3 className="font-display font-bold text-navy-900">{c.name}</h3><p className="text-sm text-gray-600 mt-1">{c.description}</p><p className="text-xs text-gray-400 mt-2">Coordinator: {c.coordinator}</p></Card>
        ))}
      </div>
    </div>
  );
}

export function CertificatesPage() {
  const { show } = useToast();
  const { user } = useAuth();
  const [certs, setCerts] = useState(db.getCertificates());
  const [open, setOpen] = useState(false);
  const [certType, setCertType] = useState('Bonafide Certificate');
  const student = db.getStudents().find(s => s.registerNo === user?.linkedStudentRegNo);

  const handleApply = () => {
    if (!student) return;
    const cert = { id: `C${Date.now()}`, studentRegNo: student.registerNo, type: certType, status: 'submitted' as const, appliedDate: new Date().toISOString().slice(0, 10) };
    db.addCertificate(cert);
    setCerts(db.getCertificates());
    setOpen(false);
    show('success', `Certificate request submitted: ${certType}`);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between"><h1 className="font-display text-2xl font-bold text-navy-900">Certificate Portal</h1><Button variant="primary" icon={<Plus className="w-4 h-4" />} onClick={() => setOpen(true)}>Request Certificate</Button></div>
      <Card className="p-4">
        <DataTable
          columns={[
            { key: 'type', label: 'Certificate Type' }, { key: 'appliedDate', label: 'Applied Date' },
            { key: 'status', label: 'Status', render: (r: any) => <Badge variant={r.status === 'ready' ? 'success' : r.status === 'approved' ? 'info' : 'warning'}>{r.status}</Badge> },
          ]}
                  data={student ? certs.filter(c => c.studentRegNo === student.registerNo) : []}
          emptyMessage="No certificate requests"
        />
      </Card>
      <Modal open={open} onClose={() => setOpen(false)} title="Request Certificate" footer={<><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button variant="primary" onClick={handleApply}>Submit Request</Button></>}>
        <Select label="Certificate Type" value={certType} onChange={e => setCertType(e.target.value)}>
          {['Bonafide Certificate', 'Conduct Certificate', 'Course Completion', 'Fee Certificate', 'No Due Certificate', 'Transfer Certificate'].map(c => <option key={c} value={c}>{c}</option>)}
        </Select>
      </Modal>
    </div>
  );
}

export function InventoryPage() {
  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-navy-900">Inventory Management</h1>
      <Card className="p-4">
        <DataTable
          columns={[
            { key: 'assetId', label: 'Asset ID' }, { key: 'name', label: 'Item' }, { key: 'category', label: 'Category' },
            { key: 'location', label: 'Location' }, { key: 'quantity', label: 'Qty' },
            { key: 'condition', label: 'Condition', render: (r: any) => <Badge variant={r.condition === 'good' ? 'success' : r.condition === 'fair' ? 'warning' : 'error'}>{r.condition}</Badge> },
          ]}
          data={staticData.INVENTORY}
        />
      </Card>
    </div>
  );
}

export function MaintenancePage() {
  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-navy-900">Maintenance</h1>
      <Card className="p-4">
        <DataTable
          columns={[
            { key: 'id', label: 'ID' }, { key: 'category', label: 'Category' }, { key: 'description', label: 'Description' },
            { key: 'location', label: 'Location' }, { key: 'reportedDate', label: 'Reported' },
            { key: 'status', label: 'Status', render: (r: any) => <Badge variant={r.status === 'completed' ? 'success' : r.status === 'in_progress' ? 'info' : r.status === 'assigned' ? 'warning' : 'error'}>{r.status}</Badge> },
          ]}
          data={staticData.MAINTENANCE}
        />
      </Card>
    </div>
  );
}

export function ReportsPage() {
  const students = db.getStudents();
  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-navy-900">Reports & Analytics</h1>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {['Attendance Report', 'Marks & Results', 'Student List', 'Faculty Report', 'Fee Report', 'Placement Report', 'Library Report', 'Smart Scan Report'].map(r => (
          <Card key={r} hover className="p-4 text-center"><BarChart3 className="w-8 h-8 text-royal-600 mx-auto mb-2" /><p className="text-sm font-medium text-navy-900">{r}</p><Button size="sm" variant="ghost" className="mt-2" icon={<Download className="w-3 h-3" />}>Export</Button></Card>
        ))}
      </div>
      <div className="grid lg:grid-cols-2 gap-5">
        <ChartCard title="Department Strength" subtitle="Students per department"><DepartmentStrengthChart data={staticData.DEPARTMENTS.map(d => ({ name: d.code, students: students.filter(s => s.departmentCode === d.code).length, faculty: staticData.FACULTY.filter(f => f.departmentCode === d.code).length }))} /></ChartCard>
        <ChartCard title="Attendance Trend" subtitle="Monthly average"><AttendanceTrendChart data={[{ month: 'Jan', rate: 85 }, { month: 'Feb', rate: 87 }, { month: 'Mar', rate: 83 }, { month: 'Apr', rate: 88 }, { month: 'May', rate: 86 }, { month: 'Jun', rate: 84 }, { month: 'Jul', rate: 89 }, { month: 'Aug', rate: 87 }]} /></ChartCard>
        <ChartCard title="Fee Collection" subtitle="Monthly collected vs pending"><FeeCollectionChart data={[{ month: 'Jan', collected: 4200000, pending: 800000 }, { month: 'Feb', collected: 3800000, pending: 1200000 }, { month: 'Mar', collected: 5100000, pending: 600000 }, { month: 'Apr', collected: 4500000, pending: 900000 }]} /></ChartCard>
        <ChartCard title="Placement Status" subtitle="Overall placement"><PlacementChart data={[{ name: 'Placed', value: students.filter(s => s.placementStatus === 'placed').length }, { name: 'In Process', value: students.filter(s => s.placementStatus === 'in_process').length }, { name: 'Not Placed', value: students.filter(s => s.placementStatus === 'not_placed').length }]} /></ChartCard>
      </div>
    </div>
  );
}

export function AuditLogsPage() {
  const logs = db.getAuditLogs();
  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-navy-900">Audit Logs</h1>
      <Card className="p-4">
        <DataTable
          columns={[
            { key: 'timestamp', label: 'Timestamp', render: (r: any) => new Date(r.timestamp).toLocaleString('en-IN') },
            { key: 'user', label: 'User' }, { key: 'role', label: 'Role' },
            { key: 'action', label: 'Action' }, { key: 'module', label: 'Module' }, { key: 'target', label: 'Target' },
          ]}
          data={logs}
          emptyMessage="No audit logs"
        />
      </Card>
    </div>
  );
}

export function NotificationsPage() {
  const { show } = useToast();
  const { user } = useAuth();
  const [notifs, setNotifs] = useState(db.getNotifications());
  const student = db.getStudent(user?.linkedStudentRegNo || '');
  if (user?.role === 'student' && !student) return <Card className="p-10"><EmptyState icon={<Bell className="w-6 h-6" />} title="Notifications unavailable" message="No student profile is linked to this account." /></Card>;
  const visibleNotifs = user?.role === 'student' ? notifs.filter(n => ['attendance', 'exam', 'fee', 'assignment'].includes(n.type) || !['placement', 'library'].includes(n.type)) : notifs;
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between"><h1 className="font-display text-2xl font-bold text-navy-900">Notifications</h1><Button variant="outline" onClick={() => { db.markAllRead(); setNotifs(db.getNotifications()); show('success', 'All marked as read.'); }}>Mark All Read</Button></div>
      <div className="space-y-2">
        {visibleNotifs.map(n => (
          <Card key={n.id} className={`p-4 ${!n.read ? 'border-royal-200 bg-royal-50/20' : ''}`}>
            <div className="flex items-start justify-between">
              <div><div className="flex items-center gap-2"><Badge variant="info">{n.type}</Badge><p className="font-medium text-navy-900 text-sm">{n.title}</p></div><p className="text-sm text-gray-500 mt-1">{n.message}</p><p className="text-xs text-gray-400 mt-1">{n.date}</p></div>
              {!n.read && <span className="w-2 h-2 bg-royal-500 rounded-full" />}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function SettingsPage() {
  const { show } = useToast();
  const { user } = useAuth();
  const student = db.getStudent(user?.linkedStudentRegNo || '');
  if (user?.role === 'student') {
    if (!student) return <Card className="p-10"><EmptyState icon={<Settings className="w-6 h-6" />} title="Profile unavailable" message="No student profile is linked to this account." /></Card>;
    return <div className="space-y-6"><h1 className="font-display text-2xl font-bold text-navy-900">My Settings</h1><Card className="p-6 max-w-2xl"><SectionHeader title="Personal Profile & Account" /><div className="grid sm:grid-cols-2 gap-4 text-sm">{[['Name', student.name], ['Registration Number', student.registerNo], ['Email', student.email], ['Phone', student.phone], ['Department', student.departmentName], ['Semester', `Semester ${student.semester}`]].map(([label, value]) => <div key={label} className="rounded-xl bg-gray-50 p-3"><p className="text-xs text-gray-400">{label}</p><p className="mt-1 font-medium text-navy-900">{value}</p></div>)}</div><div className="mt-5 border-t pt-4"><p className="text-sm font-medium text-navy-900">Account</p><p className="text-xs text-gray-500 mt-1">Username: {user?.username}</p><Button className="mt-3" variant="outline" onClick={() => show('success', 'Profile settings are up to date.')}>Save Preferences</Button></div></Card></div>;
  }
  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-navy-900">Settings</h1>
      <Card className="p-6 max-w-2xl">
        <SectionHeader title="System Settings" />
        <div className="space-y-4">
          <div className="flex items-center justify-between py-3 border-b border-gray-50"><div><p className="font-medium text-navy-900 text-sm">Institution Name</p><p className="text-xs text-gray-500">THE SMART AMS</p></div><Button size="sm" variant="outline" onClick={() => show('info', 'Settings — demo feature.')}>Edit</Button></div>
          <div className="flex items-center justify-between py-3 border-b border-gray-50"><div><p className="font-medium text-navy-900 text-sm">Academic Year</p><p className="text-xs text-gray-500">2026-2027</p></div><Button size="sm" variant="outline">Edit</Button></div>
          <div className="flex items-center justify-between py-3 border-b border-gray-50"><div><p className="font-medium text-navy-900 text-sm">Demo Mode</p><p className="text-xs text-gray-500">Data is stored in browser localStorage</p></div><Badge variant="warning">Active</Badge></div>
          <div className="flex items-center justify-between py-3 border-b border-gray-50"><div><p className="font-medium text-navy-900 text-sm">Reset Demo Data</p><p className="text-xs text-gray-500">Clear all localStorage and regenerate sample data</p></div><Button size="sm" variant="danger" onClick={() => { db.reset(); show('success', 'Demo data reset. Refreshing...'); setTimeout(() => window.location.reload(), 1000); }}>Reset Data</Button></div>
        </div>
      </Card>
    </div>
  );
}

export function ScanHistoryPage() {
  const { user } = useAuth();
  const student = db.getStudents().find(s => s.registerNo === user?.linkedStudentRegNo);
  if (!student) return <Card className="p-10"><EmptyState icon={<Clock className="w-6 h-6" />} title="Scan history unavailable" message="No student profile is linked to this account." /></Card>;
  const scans = db.getScanEvents().filter(e => e.studentRegNo === student.registerNo);
  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-navy-900">My Scan History</h1>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={<Calendar className="w-5 h-5" />} label="Today" value={scans.filter(e => e.timestamp.slice(0, 10) === new Date().toISOString().slice(0, 10)).length} color="royal" />
        <StatCard icon={<CheckCircle2 className="w-5 h-5" />} label="This Week" value={scans.length} color="success" />
        <StatCard icon={<Clock className="w-5 h-5" />} label="Total Scans" value={scans.length} color="navy" />
        <StatCard icon={<XCircle className="w-5 h-5" />} label="Invalid" value={scans.filter(s => s.status !== 'success').length} color="error" />
      </div>
      <Card className="p-4">
        <SectionHeader title="All Scans" />
        <DataTable
          columns={[
            { key: 'timestamp', label: 'Time', render: (r: any) => formatTime(r.timestamp) },
            { key: 'module', label: 'Module' }, { key: 'action', label: 'Action' },
            { key: 'location', label: 'Location' }, { key: 'deviceId', label: 'Device' },
            { key: 'status', label: 'Status', render: (r: any) => <Badge variant={r.status === 'success' ? 'success' : 'error'}>{r.status}</Badge> },
          ]}
          data={scans}
          emptyMessage="No scan history"
        />
      </Card>
    </div>
  );
}
