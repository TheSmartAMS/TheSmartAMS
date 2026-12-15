import { useMemo, useState } from 'react';
import {
  BookOpen, Users, Plus, Calendar, GraduationCap, ClipboardList,
  FileText, CheckCircle2, XCircle, Clock, Award, Trash2, Cpu, Sparkles, Search,
} from 'lucide-react';
import { db } from '@/lib/store';
import {
  Card, Badge, Button, Input, Select, StatCard, SectionHeader,
  DataTable, EmptyState, Avatar, Textarea, ProgressBar,
} from '@/components/ui';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/Toast';
import { useToast } from '@/context/ToastContext';
import { useAuth, EXEC_ROLES } from '@/context/AuthContext';
import type { AttendanceSession } from '@/types';

export function FacultyPage() {
  const { show } = useToast();
  const [facultyList, setFacultyList] = useState(db.getFaculty());
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [optOpen, setOptOpen] = useState(false);
  const [optDept, setOptDept] = useState('CSE');
  const [optSections, setOptSections] = useState('A, B');
  const [optSem, setOptSem] = useState('');
  const [optResult, setOptResult] = useState<any>(null);
  const [optLoading, setOptLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<{ id: string; name: string } | null>(null);
  const [form, setForm] = useState({
    name: '', departmentCode: 'CSE', designation: 'Assistant Professor',
    email: '', phone: '+919800000000', experience: '5', qualification: 'Ph.D.', specialization: 'Machine Learning',
  });

  const handleOptimize = async () => {
    setOptLoading(true);
    try {
      const secs = optSections.split(',').map(s => s.trim()).filter(Boolean);
      const res = await db.ai.optimizeWorkload({
        departmentCode: optDept,
        sections: secs.length ? secs : ['A'],
        semester: optSem ? parseInt(optSem, 10) : null,
        saveRun: true,
      });
      setOptResult(res);
      if (res.status === 'INFEASIBLE') {
        show('warning', res.diagnostics?.[0] || 'Workload optimization infeasible.');
      } else {
        show('success', `Workload optimized (${res.status}) in ${res.metrics.solverTimeMs}ms — 0 overloaded faculty.`);
      }
    } catch (err: any) {
      show('error', err?.message || 'Optimization failed.');
    } finally {
      setOptLoading(false);
    }
  };

  const filtered = useMemo(
    () => facultyList.filter(f =>
      (!deptFilter || f.departmentCode === deptFilter) &&
      (!search || f.name.toLowerCase().includes(search.toLowerCase()) || f.specialization.toLowerCase().includes(search.toLowerCase())),
    ),
    [facultyList, deptFilter, search],
  );

  const handleAdd = async () => {
    if (!form.name.trim() || !form.email.trim()) { show('error', 'Name and email are required.'); return; }
    setSubmitting(true);
    try {
      await db.createFaculty({
        name: form.name.trim(),
        departmentCode: form.departmentCode,
        designation: form.designation,
        email: form.email.trim(),
        phone: form.phone.trim(),
        experience: parseInt(form.experience, 10) || 1,
        qualification: form.qualification,
        specialization: form.specialization,
        subjects: [],
      });
      setFacultyList([...db.getFaculty()]);
      setAddOpen(false);
      setForm({ name: '', departmentCode: 'CSE', designation: 'Assistant Professor', email: '', phone: '+919800000000', experience: '5', qualification: 'Ph.D.', specialization: 'Machine Learning' });
      show('success', 'Faculty member added.');
    } catch (err: any) {
      show('error', err?.message || 'Failed to add faculty.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    try {
      await db.deleteFaculty(id);
      setFacultyList([...db.getFaculty()]);
      show('info', `Removed ${name}`);
    } catch (err: any) {
      show('error', err?.message || 'Failed to remove faculty.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="font-display text-2xl font-bold text-navy-900">Faculty Management</h1>
        <div className="flex gap-2">
          <Button variant="gold" icon={<Cpu className="w-4 h-4" />} onClick={() => setOptOpen(true)}>Optimize Workload</Button>
          <Button variant="primary" icon={<Plus className="w-4 h-4" />} onClick={() => setAddOpen(true)}>Add Faculty</Button>
        </div>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={<GraduationCap className="w-5 h-5" />} label="Total Faculty" value={facultyList.length} color="royal" />
        <StatCard icon={<Users className="w-5 h-5" />} label="Departments" value={db.getDepartments().length} color="navy" />
        <StatCard icon={<BookOpen className="w-5 h-5" />} label="Subjects" value={db.getSubjects().length} color="gold" />
        <StatCard icon={<Award className="w-5 h-5" />} label="Avg Experience" value={`${facultyList.length ? Math.round(facultyList.reduce((a, f) => a + f.experience, 0) / facultyList.length) : 0} yrs`} color="success" />
      </div>
      <Card className="p-4">
        <div className="flex gap-3 flex-wrap mb-4">
          <Input leftIcon={<Search className="w-4 h-4" />} placeholder="Search faculty or specialization..." value={search} onChange={e => setSearch(e.target.value)} className="flex-1 min-w-[200px]" />
          <Select value={deptFilter} onChange={e => setDeptFilter(e.target.value)} aria-label="Filter faculty by department" className="w-full sm:w-40">
            <option value="">All Departments</option>
            {db.getDepartments().map(d => <option key={d.code} value={d.code}>{d.code}</option>)}
          </Select>
        </div>
        <DataTable
          pageSize={15}
          columns={[
            { key: 'name', label: 'Name', render: (f: any) => <div className="flex items-center gap-2"><Avatar name={f.name} size="sm" /><div><p className="font-medium text-navy-900 dark:text-white">{f.name}</p><p className="text-xs text-gray-500 dark:text-navy-300">{f.email}</p></div></div> },
            { key: 'departmentCode', label: 'Dept' },
            { key: 'designation', label: 'Designation' },
            { key: 'qualification', label: 'Qualification', hideOnMobile: true },
            { key: 'specialization', label: 'Specialization', hideOnMobile: true },
            { key: 'experience', label: 'Experience', hideOnMobile: true, render: (f: any) => `${f.experience} years` },
            { key: 'actions', label: '', render: (f: any) => <Button size="sm" variant="ghost" aria-label={`Remove ${f.name}`} icon={<Trash2 className="w-3.5 h-3.5 text-error-500" />} onClick={() => setPendingDelete({ id: f.id, name: f.name })} /> },
          ]}
          data={filtered}
        />
      </Card>
      <ConfirmDialog
        open={!!pendingDelete}
        onClose={() => setPendingDelete(null)}
        onConfirm={() => { if (pendingDelete) void handleDelete(pendingDelete.id, pendingDelete.name); }}
        title="Remove Faculty Member?"
        message={pendingDelete ? `This will remove ${pendingDelete.name} from the faculty directory. Continue?` : ''}
        confirmLabel="Remove"
        danger
      />
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add Faculty Member" size="lg"
        footer={<><Button variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button><Button variant="primary" loading={submitting} onClick={() => void handleAdd()}>Save Faculty</Button></>}
      >
        <div className="grid md:grid-cols-2 gap-4">
          <Input label="Full Name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Dr. A. Kumar" />
          <Select label="Department" value={form.departmentCode} onChange={e => setForm({ ...form, departmentCode: e.target.value })}>
            {db.getDepartments().map(d => <option key={d.code} value={d.code}>{d.fullName}</option>)}
          </Select>
          <Input label="Designation" value={form.designation} onChange={e => setForm({ ...form, designation: e.target.value })} />
          <Input label="Qualification" value={form.qualification} onChange={e => setForm({ ...form, qualification: e.target.value })} />
          <Input label="Email" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="name@smartams.edu.in" />
          <Input label="Phone" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
          <Input label="Specialization" value={form.specialization} onChange={e => setForm({ ...form, specialization: e.target.value })} />
          <Input label="Experience (yrs)" type="number" value={form.experience} onChange={e => setForm({ ...form, experience: e.target.value })} />
        </div>
      </Modal>
      <Modal open={optOpen} onClose={() => setOptOpen(false)} title="Faculty Workload Optimizer (OR-Tools CP-SAT)" size="xl"
        footer={<Button variant="outline" onClick={() => setOptOpen(false)}>Close</Button>}
      >
        <div className="space-y-5">
          <div className="grid md:grid-cols-4 gap-3 items-end">
            <Select label="Department" value={optDept} onChange={e => setOptDept(e.target.value)}>
              {db.getDepartments().map(d => <option key={d.code} value={d.code}>{d.code}</option>)}
            </Select>
            <Input label="Sections" value={optSections} onChange={e => setOptSections(e.target.value)} placeholder="A, B" />
            <Select label="Semester (Optional)" value={optSem} onChange={e => setOptSem(e.target.value)}>
              <option value="">All Semesters</option>
              {[1, 2, 3, 4, 5, 6, 7, 8].map(s => <option key={s} value={s}>Sem {s}</option>)}
            </Select>
            <Button variant="primary" loading={optLoading} icon={<Sparkles className="w-4 h-4" />} onClick={() => void handleOptimize()}>Run Optimizer</Button>
          </div>
          {optResult && (
            <div className="space-y-4">
              {optResult.status === 'INFEASIBLE' ? (
                <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 space-y-1">
                  <p className="font-bold">Optimization Infeasible</p>
                  {(optResult.diagnostics || []).map((d: string, i: number) => <p key={i}>• {d}</p>)}
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <StatCard icon={<CheckCircle2 className="w-4 h-4" />} label="Status" value={optResult.status} color="success" />
                    <StatCard icon={<Clock className="w-4 h-4" />} label="Avg Load" value={`${optResult.metrics.avgHours}h`} color="royal" />
                    <StatCard icon={<Award className="w-4 h-4" />} label="Std Dev" value={`${optResult.metrics.workloadStdDev}h`} color="gold" />
                    <StatCard icon={<Users className="w-4 h-4" />} label="Overloaded" value={optResult.metrics.overloadedCount} color="success" />
                  </div>
                  <div className="space-y-2">
                    <p className="text-xs font-bold uppercase text-gray-500">Faculty Load Balance</p>
                    {optResult.facultySummary.map((f: any) => (
                      <div key={f.facultyId} className="p-3 rounded-xl bg-gray-50">
                        <div className="flex justify-between text-xs mb-1">
                          <span className="font-semibold text-navy-900">{f.facultyName} ({f.designation})</span>
                          <span>{f.assignedHours}h / {f.maxHours}h max · {f.coursesCount} courses</span>
                        </div>
                        <ProgressBar value={f.assignedHours} max={f.maxHours} color={f.assignedHours > f.maxHours ? 'error' : 'royal'} />
                      </div>
                    ))}
                  </div>
                  <DataTable
                    columns={[
                      { key: 'subjectCode', label: 'Code' },
                      { key: 'subjectName', label: 'Subject' },
                      { key: 'section', label: 'Sec' },
                      { key: 'facultyName', label: 'Assigned Faculty' },
                      { key: 'weeklyHours', label: 'Hours/Wk' },
                      { key: 'affinityScore', label: 'Affinity', render: (r: any) => <Badge variant={r.affinityScore >= 3 ? 'success' : 'info'}>{r.affinityScore}/3</Badge> },
                    ]}
                    data={optResult.allocations}
                  />
                </>
              )}
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}

export function DepartmentsPage() {
  const departments = db.getDepartments();
  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-navy-900">Departments</h1>
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
        {departments.map(d => (
          <Card key={d.code} hover className="p-5">
            <div className="flex items-start justify-between mb-3">
              <div className="w-12 h-12 rounded-xl bg-navy-800 flex items-center justify-center"><Users className="w-6 h-6 text-gold-400" /></div>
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
  const { show } = useToast();
  const { user } = useAuth();
  const [subjects, setSubjects] = useState(db.getSubjects());
  const [deptFilter, setDeptFilter] = useState('');
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ code: '', name: '', departmentCode: 'CSE', semester: '7', credits: '4' });
  const canEdit = ['super_admin', 'admin', 'principal', 'hod'].includes(user?.role || '');

  const filtered = useMemo(
    () => subjects.filter(s => !deptFilter || s.departmentCode === deptFilter),
    [subjects, deptFilter],
  );

  const handleCreate = async () => {
    if (!form.code.trim() || !form.name.trim()) { show('error', 'Code and name are required.'); return; }
    setSubmitting(true);
    try {
      await db.createSubject({
        code: form.code.trim().toUpperCase(),
        name: form.name.trim(),
        departmentCode: form.departmentCode,
        semester: parseInt(form.semester, 10),
        credits: parseInt(form.credits, 10),
      });
      setSubjects([...db.getSubjects()]);
      setOpen(false);
      setForm({ code: '', name: '', departmentCode: 'CSE', semester: '7', credits: '4' });
      show('success', 'Subject added.');
    } catch (err: any) {
      show('error', err?.message || 'Failed to add subject.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="font-display text-2xl font-bold text-navy-900">Subjects</h1>
        <div className="flex gap-2">
          <Select value={deptFilter} onChange={e => setDeptFilter(e.target.value)} className="w-40">
            <option value="">All Departments</option>
            {db.getDepartments().map(d => <option key={d.code} value={d.code}>{d.code}</option>)}
          </Select>
          {canEdit && <Button variant="primary" icon={<Plus className="w-4 h-4" />} onClick={() => setOpen(true)}>Add Subject</Button>}
        </div>
      </div>
      <Card className="p-4">
        <DataTable
          pageSize={15}
          rowKey={(s: any) => s.code}
          columns={[
            { key: 'code', label: 'Code' }, { key: 'name', label: 'Subject Name' },
            { key: 'departmentCode', label: 'Dept' }, { key: 'semester', label: 'Sem' },
            { key: 'credits', label: 'Credits' },
          ]}
          data={filtered}
        />
      </Card>
      <Modal open={open} onClose={() => setOpen(false)} title="Add Subject"
        footer={<><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button variant="primary" loading={submitting} onClick={() => void handleCreate()}>Save Subject</Button></>}
      >
        <div className="space-y-4">
          <Input label="Subject Code" value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} placeholder="CS805" />
          <Input label="Subject Name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Generative AI" />
          <Select label="Department" value={form.departmentCode} onChange={e => setForm({ ...form, departmentCode: e.target.value })}>
            {db.getDepartments().map(d => <option key={d.code} value={d.code}>{d.code}</option>)}
          </Select>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Semester" type="number" min={1} max={8} value={form.semester} onChange={e => setForm({ ...form, semester: e.target.value })} />
            <Input label="Credits" type="number" min={1} max={6} value={form.credits} onChange={e => setForm({ ...form, credits: e.target.value })} />
          </div>
        </div>
      </Modal>
    </div>
  );
}

export function AttendancePage() {
  const { show } = useToast();
  const { user } = useAuth();
  const [sessions, setSessions] = useState<AttendanceSession[]>(db.getAttendanceSessions());
  const [activeSession, setActiveSession] = useState<AttendanceSession | null>(
    sessions.find(s => s.status === 'active') || null,
  );
  const [dept, setDept] = useState(user?.departmentCode || 'CSE');
  const [section, setSection] = useState('A');
  const [subject, setSubject] = useState('CS703');
  const [period, setPeriod] = useState('1');
  const [busy, setBusy] = useState(false);

  const curDept = activeSession ? activeSession.departmentCode : dept;
  const curSection = activeSession ? activeSession.section : section;
  const students = db.getStudents().filter(s => s.departmentCode === curDept && s.section === curSection);

  const markedPresentRegs = new Set(
    (activeSession?.records || []).filter(r => r.status === 'present' || r.status === 'late').map(r => r.studentRegNo),
  );

  const handleStart = async () => {
    setBusy(true);
    try {
      const sess = await db.startAttendanceSession({
        departmentCode: dept,
        year: 4,
        semester: 7,
        section,
        subjectCode: subject,
        period: parseInt(period, 10),
      });
      setActiveSession(sess);
      setSessions([...db.getAttendanceSessions()]);
      show('success', 'Attendance session started and persisted.');
    } catch (err: any) {
      show('error', err?.message || 'Failed to start attendance session.');
    } finally {
      setBusy(false);
    }
  };

  const handleMark = async (tokenOrReg: string, status: 'present' | 'absent' | 'late', via: 'qr' | 'manual') => {
    if (!activeSession) return;
    try {
      const updated = await db.markAttendance(activeSession.id, tokenOrReg, status, via);
      setActiveSession(updated);
      setSessions([...db.getAttendanceSessions()]);
      if (via === 'qr') show('success', `QR Attendance recorded for ${tokenOrReg}`);
    } catch (err: any) {
      show(err?.status === 409 ? 'warning' : 'error', err?.message || 'Failed to mark attendance.');
    }
  };

  const handleSimulate = () => {
    if (!students.length) return;
    const random = students[Math.floor(Math.random() * students.length)];
    if (random) void handleMark(random.cardToken || random.registerNo, 'present', 'qr');
  };

  const handleEnd = async () => {
    if (!activeSession) return;
    setBusy(true);
    try {
      const ended = await db.endAttendanceSession(activeSession.id);
      setActiveSession(null);
      setSessions([...db.getAttendanceSessions()]);
      const presentCount = ended.records.filter(r => r.status === 'present' || r.status === 'late').length;
      show('info', `Session ended & saved. ${presentCount}/${students.length} students marked present.`);
    } catch (err: any) {
      show('error', err?.message || 'Failed to end session.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-navy-900">Classroom Attendance</h1>
      <Card className="p-5">
        <SectionHeader title="Attendance Session" subtitle="Persisted to database; updates student attendance percentages on completion." />
        <div className="flex gap-3 flex-wrap items-end">
          <Select label="Department" value={curDept} onChange={e => setDept(e.target.value)} disabled={!!activeSession} className="w-40">
            {db.getDepartments().map(d => <option key={d.code} value={d.code}>{d.code}</option>)}
          </Select>
          <Select label="Section" value={curSection} onChange={e => setSection(e.target.value)} disabled={!!activeSession} className="w-24">
            <option value="A">A</option><option value="B">B</option>
          </Select>
          <Select label="Subject" value={activeSession ? activeSession.subjectCode : subject} onChange={e => setSubject(e.target.value)} disabled={!!activeSession} className="w-56">
            {db.getSubjects().map(s => <option key={s.code} value={s.code}>{s.code} - {s.name}</option>)}
          </Select>
          <Select label="Period" value={activeSession ? String(activeSession.period) : period} onChange={e => setPeriod(e.target.value)} disabled={!!activeSession} className="w-24">
            {[1, 2, 3, 4, 5, 6, 7, 8].map(p => <option key={p} value={p}>{p}</option>)}
          </Select>
          {!activeSession ? (
            <Button variant="primary" loading={busy} onClick={() => void handleStart()}>Start Session</Button>
          ) : (
            <Button variant="danger" loading={busy} onClick={() => void handleEnd()}>End & Save Session</Button>
          )}
          {activeSession && <Button variant="gold" onClick={handleSimulate}>Simulate QR Scan</Button>}
        </div>

        {activeSession && (
          <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-3">
            <StatCard icon={<CheckCircle2 className="w-5 h-5" />} label="Present" value={markedPresentRegs.size} color="success" />
            <StatCard icon={<XCircle className="w-5 h-5" />} label="Absent" value={Math.max(0, students.length - markedPresentRegs.size)} color="error" />
            <StatCard icon={<Users className="w-5 h-5" />} label="Total" value={students.length} color="royal" />
            <StatCard icon={<Clock className="w-5 h-5" />} label="Status" value="Live" color="gold" />
          </div>
        )}
      </Card>

      {activeSession && (
        <Card className="p-4">
          <SectionHeader title="Student Roster" subtitle={`${curDept} - Section ${curSection} - ${activeSession.subjectCode}`} />
          <div className="space-y-2">
            {students.map(s => {
              const isPresent = markedPresentRegs.has(s.registerNo);
              return (
                <div key={s.registerNo} className="flex items-center justify-between p-3 rounded-xl bg-gray-50">
                  <div className="flex items-center gap-3">
                    <Avatar name={s.name} color={s.photoColor} size="sm" />
                    <div><p className="text-sm font-medium text-navy-900">{s.name}</p><p className="text-xs text-gray-500">{s.registerNo}</p></div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={isPresent ? 'success' : 'default'}>{isPresent ? 'Present' : 'Unmarked'}</Badge>
                    <Button size="sm" variant={isPresent ? 'outline' : 'primary'} onClick={() => void handleMark(s.registerNo, isPresent ? 'absent' : 'present', 'manual')}>
                      {isPresent ? 'Mark Absent' : 'Mark Present'}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      <Card className="p-4">
        <SectionHeader title="Recorded Attendance Sessions" />
        <DataTable
          columns={[
            { key: 'date', label: 'Date' },
            { key: 'departmentCode', label: 'Class', render: (r: AttendanceSession) => `${r.departmentCode}-${r.section}` },
            { key: 'subjectCode', label: 'Subject' },
            { key: 'period', label: 'Period', render: (r: AttendanceSession) => `P${r.period}` },
            { key: 'present', label: 'Present', render: (r: AttendanceSession) => `${r.records.filter(x => x.status !== 'absent').length}/${r.records.length}` },
            { key: 'status', label: 'Status', render: (r: AttendanceSession) => <Badge variant={r.status === 'completed' ? 'success' : 'warning'}>{r.status}</Badge> },
          ]}
          data={sessions}
          emptyMessage="No attendance sessions recorded yet"
        />
      </Card>
    </div>
  );
}

export function TimetablePage() {
  const { user } = useAuth();
  const { show } = useToast();
  const canGenerateCsp = Boolean(user && [...EXEC_ROLES, 'hod'].includes(user.role));
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const periods = [
    { p: 1, time: '09:00 - 09:50' }, { p: 2, time: '09:50 - 10:40' }, { p: 3, time: '10:40 - 11:30' },
    { p: 4, time: '11:30 - 12:20' }, { p: 5, time: '01:00 - 01:50' }, { p: 6, time: '01:50 - 02:40' },
    { p: 7, time: '02:40 - 03:30' }, { p: 8, time: '03:30 - 04:20' },
  ];
  const [department, setDepartment] = useState('CSE');
  const [semester, setSemester] = useState(7);
  const [section, setSection] = useState('A');
  const [allSlots, setAllSlots] = useState(db.getTimetable());
  const [addOpen, setAddOpen] = useState(false);
  const [cspOpen, setCspOpen] = useState(false);
  const [cspCount, setCspCount] = useState('55');
  const [cspResult, setCspResult] = useState<any>(null);
  const [cspLoading, setCspLoading] = useState(false);
  const [slotForm, setSlotForm] = useState({
    day: 'Monday', period: '1', subjectCode: 'CS703', subject: 'Artificial Intelligence',
    faculty: 'Dr. R. Senthil Kumar', room: 'CSE-301', type: 'regular' as 'regular' | 'laboratory' | 'library' | 'seminar' | 'break',
  });

  const handleCspGenerate = async () => {
    setCspLoading(true);
    try {
      const res = await db.ai.generateTimetable({
        departmentCode: department,
        year: Math.ceil(semester / 2),
        semester,
        section,
        studentCount: parseInt(cspCount, 10) || 55,
        saveToDb: true,
      });
      setCspResult(res);
      if (res.status === 'INFEASIBLE') {
        show('warning', res.conflicts?.[0] || 'CSP solver reported conflicts.');
      } else {
        setAllSlots([...db.getTimetable()]);
        show('success', `Generated ${res.slots.length} clash-free slots (${res.status}) in ${res.metrics.solverTimeMs}ms.`);
      }
    } catch (err: any) {
      show('error', err?.message || 'CSP generation failed.');
    } finally {
      setCspLoading(false);
    }
  };

  const slots = allSlots.filter(slot => slot.departmentCode === department && slot.semester === semester && slot.section === section);

  const handleAddSlot = async () => {
    const pNum = parseInt(slotForm.period, 10);
    const pObj = periods.find(x => x.p === pNum)!;
    try {
      await db.createTimetableSlot({
        day: slotForm.day,
        period: pNum,
        time: pObj.time,
        subject: slotForm.subject,
        subjectCode: slotForm.subjectCode,
        faculty: slotForm.faculty,
        room: slotForm.room,
        departmentCode: department,
        year: Math.ceil(semester / 2),
        semester,
        section,
        type: slotForm.type,
      });
      setAllSlots([...db.getTimetable()]);
      setAddOpen(false);
      show('success', `Scheduled ${slotForm.subjectCode} on ${slotForm.day} P${pNum}`);
    } catch (err: any) {
      show('error', err?.message || 'Timetable clash detected.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="font-display text-2xl font-bold text-navy-900">Timetable Management</h1><p className="text-sm text-gray-500">Published schedules with server-side faculty, room & class clash validation.</p></div>
        <div className="flex gap-2 flex-wrap">
          <Select value={department} onChange={e => setDepartment(e.target.value)}>{db.getDepartments().map(d => <option key={d.code} value={d.code}>{d.code}</option>)}</Select>
          <Select value={String(semester)} onChange={e => setSemester(Number(e.target.value))}>{[1, 2, 3, 4, 5, 6, 7, 8].map(s => <option key={s} value={s}>Semester {s}</option>)}</Select>
          <Select value={section} onChange={e => setSection(e.target.value)}><option>A</option><option>B</option><option>C</option></Select>
          {canGenerateCsp && <Button variant="gold" icon={<Sparkles className="w-4 h-4" />} onClick={() => { setCspResult(null); setCspOpen(true); }}>CSP Auto-Generate</Button>}
          <Button variant="primary" icon={<Plus className="w-4 h-4" />} onClick={() => setAddOpen(true)}>Add Slot</Button>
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
                  return (
                    <td key={p.p} className={`px-3 py-3 text-xs ${slot ? (isSpecial ? 'bg-gold-50 text-gold-700' : 'bg-royal-50/50 text-navy-700') : 'bg-gray-50 text-gray-300'} rounded-lg`}>
                      {slot ? (
                        <div>
                          <p className="font-semibold">{slot.subjectCode} · {slot.subject}</p>
                          <p className="text-[10px] opacity-75">{slot.faculty} · {slot.room}</p>
                        </div>
                      ) : '—'}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      <Modal open={cspOpen} onClose={() => setCspOpen(false)} title={`CSP Automated Timetable — ${department} Sem ${semester} Sec ${section}`} size="lg"
        footer={<><Button variant="outline" onClick={() => setCspOpen(false)}>Close</Button><Button variant="primary" loading={cspLoading} icon={<Sparkles className="w-4 h-4" />} onClick={() => void handleCspGenerate()}>Solve & Publish</Button></>}
      >
        <div className="space-y-4">
          <p className="text-sm text-gray-600">Uses Google OR-Tools CP-SAT to prevent faculty, room, and student-group clashes across the institution while enforcing room capacity and consecutive lab pairs.</p>
          <Input label="Student Group Size (for Room Capacity check)" type="number" min={10} max={200} value={cspCount} onChange={e => setCspCount(e.target.value)} />
          {cspResult && cspResult.status === 'INFEASIBLE' && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 space-y-1">
              <p className="font-bold">Conflict Report (No Valid Timetable Exists)</p>
              {(cspResult.conflicts || []).map((c: string, i: number) => <p key={i}>• {c}</p>)}
            </div>
          )}
          {cspResult && cspResult.status !== 'INFEASIBLE' && (
            <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">
              <p className="font-bold">Schedule Published ({cspResult.status})</p>
              <p>{cspResult.metrics.totalScheduledSlots} periods scheduled in {cspResult.metrics.solverTimeMs}ms with 0 conflicts.</p>
            </div>
          )}
        </div>
      </Modal>
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title={`Add Slot — ${department} Sem ${semester} Sec ${section}`}
        footer={<><Button variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button><Button variant="primary" onClick={() => void handleAddSlot()}>Save Slot</Button></>}
      >
        <div className="grid md:grid-cols-2 gap-4">
          <Select label="Day" value={slotForm.day} onChange={e => setSlotForm({ ...slotForm, day: e.target.value })}>{days.map(d => <option key={d} value={d}>{d}</option>)}</Select>
          <Select label="Period" value={slotForm.period} onChange={e => setSlotForm({ ...slotForm, period: e.target.value })}>{periods.map(p => <option key={p.p} value={p.p}>P{p.p} ({p.time})</option>)}</Select>
          <Select label="Subject" value={slotForm.subjectCode} onChange={e => {
            const found = db.getSubjects().find(s => s.code === e.target.value);
            setSlotForm({ ...slotForm, subjectCode: e.target.value, subject: found?.name || e.target.value });
          }}>{db.getSubjects().map(s => <option key={s.code} value={s.code}>{s.code} - {s.name}</option>)}</Select>
          <Select label="Faculty" value={slotForm.faculty} onChange={e => setSlotForm({ ...slotForm, faculty: e.target.value })}>{db.getFaculty().map(f => <option key={f.id} value={f.name}>{f.name}</option>)}</Select>
          <Input label="Room / Lab" value={slotForm.room} onChange={e => setSlotForm({ ...slotForm, room: e.target.value })} />
          <Select label="Type" value={slotForm.type} onChange={e => setSlotForm({ ...slotForm, type: e.target.value as any })}>
            <option value="regular">Regular</option><option value="laboratory">Laboratory</option><option value="library">Library</option><option value="seminar">Seminar</option>
          </Select>
        </div>
      </Modal>
    </div>
  );
}

export function AssignmentsPage() {
  const { user } = useAuth();
  const { show } = useToast();
  const [assignments, setAssignments] = useState(db.getAssignments());
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: '', subject: 'CS703', departmentCode: 'CSE', semester: '7', section: 'A', dueDate: '2026-09-01', maxMarks: '25', description: '' });
  const isStudent = user?.role === 'student';

  const handleSubmit = async (id: string, title: string) => {
    try {
      await db.submitAssignment(id);
      setAssignments([...db.getAssignments()]);
      show('success', `${title} submitted successfully.`);
    } catch (err: any) {
      show('error', err?.message || 'Failed to submit assignment.');
    }
  };

  const handleCreate = async () => {
    if (!form.title.trim()) { show('error', 'Title is required.'); return; }
    try {
      await db.createAssignment({
        title: form.title.trim(),
        subject: form.subject,
        departmentCode: form.departmentCode,
        semester: parseInt(form.semester, 10),
        section: form.section,
        dueDate: form.dueDate,
        maxMarks: parseInt(form.maxMarks, 10),
        description: form.description,
      });
      setAssignments([...db.getAssignments()]);
      setOpen(false);
      setForm({ title: '', subject: 'CS703', departmentCode: 'CSE', semester: '7', section: 'A', dueDate: '2026-09-01', maxMarks: '25', description: '' });
      show('success', 'Assignment created.');
    } catch (err: any) {
      show('error', err?.message || 'Failed to create assignment.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="font-display text-2xl font-bold text-navy-900">Assignments</h1>
        {!isStudent && <Button variant="primary" icon={<Plus className="w-4 h-4" />} onClick={() => setOpen(true)}>Create Assignment</Button>}
      </div>
      {assignments.length === 0 ? (
        <Card className="p-10"><EmptyState icon={<ClipboardList className="w-6 h-6" />} title="No assignments" message="No assignments found." /></Card>
      ) : (
        <div className="space-y-3">
          {assignments.map(a => (
            <Card key={a.id} hover className="p-4 flex items-start justify-between flex-wrap gap-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-royal-50 flex items-center justify-center"><ClipboardList className="w-5 h-5 text-royal-600" /></div>
                <div>
                  <h3 className="font-semibold text-navy-900 text-sm">{a.title}</h3>
                  <p className="text-xs text-gray-500 mt-1">{a.subject} · {a.departmentCode}-{a.section} · Due: {a.dueDate}</p>
                  <p className="text-xs text-gray-400">Faculty: {a.faculty} · Max Marks: {a.maxMarks}{a.obtainedMarks !== undefined && a.obtainedMarks !== null ? ` · Scored: ${a.obtainedMarks}` : ''}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={a.status === 'submitted' || a.status === 'graded' ? 'success' : 'warning'}>{a.status}</Badge>
                {isStudent && a.status === 'pending' && (
                  <Button size="sm" variant="primary" onClick={() => void handleSubmit(a.id, a.title)}>Submit</Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
      <Modal open={open} onClose={() => setOpen(false)} title="Create Assignment"
        footer={<><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button variant="primary" onClick={() => void handleCreate()}>Publish</Button></>}
      >
        <div className="space-y-4">
          <Input label="Title" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Assignment title" />
          <div className="grid grid-cols-2 gap-3">
            <Select label="Subject" value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })}>{db.getSubjects().map(s => <option key={s.code} value={s.code}>{s.code}</option>)}</Select>
            <Select label="Department" value={form.departmentCode} onChange={e => setForm({ ...form, departmentCode: e.target.value })}>{db.getDepartments().map(d => <option key={d.code} value={d.code}>{d.code}</option>)}</Select>
            <Input label="Semester" type="number" min={1} max={8} value={form.semester} onChange={e => setForm({ ...form, semester: e.target.value })} />
            <Select label="Section" value={form.section} onChange={e => setForm({ ...form, section: e.target.value })}><option value="A">A</option><option value="B">B</option></Select>
            <Input label="Due Date" type="date" value={form.dueDate} onChange={e => setForm({ ...form, dueDate: e.target.value })} />
            <Input label="Max Marks" type="number" value={form.maxMarks} onChange={e => setForm({ ...form, maxMarks: e.target.value })} />
          </div>
          <Textarea label="Instructions" rows={2} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
        </div>
      </Modal>
    </div>
  );
}

export function ExamsPage() {
  const { user } = useAuth();
  const { show } = useToast();
  const [exams, setExams] = useState(db.getExams());
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: 'Semester VII Internal Assessment', subjectCode: 'CS703', subjectName: 'Artificial Intelligence', departmentCode: 'CSE', semester: '7', examDate: '2026-09-05', time: '09:00-12:00', hall: 'Exam Hall-1', mode: 'Offline' as 'Offline' | 'Online', maxMarks: '100' });
  const isStudent = user?.role === 'student';

  const handleCreate = async () => {
    try {
      await db.createExam({
        title: form.title,
        subjectCode: form.subjectCode,
        subjectName: form.subjectName,
        departmentCode: form.departmentCode,
        semester: parseInt(form.semester, 10),
        examDate: form.examDate,
        time: form.time,
        hall: form.hall,
        mode: form.mode,
        maxMarks: parseInt(form.maxMarks, 10),
      });
      setExams([...db.getExams()]);
      setOpen(false);
      show('success', 'Exam scheduled.');
    } catch (err: any) {
      show('error', err?.message || 'Failed to schedule exam.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="font-display text-2xl font-bold text-navy-900">Examinations</h1>
        {!isStudent && <Button variant="primary" icon={<Plus className="w-4 h-4" />} onClick={() => setOpen(true)}>Schedule Exam</Button>}
      </div>
      {!isStudent && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard icon={<FileText className="w-5 h-5" />} label="Upcoming Exams" value={exams.filter(e => e.status === 'upcoming').length} color="royal" />
          <StatCard icon={<Clock className="w-5 h-5" />} label="Ongoing" value={exams.filter(e => e.status === 'ongoing').length} color="warning" />
          <StatCard icon={<CheckCircle2 className="w-5 h-5" />} label="Completed" value={exams.filter(e => e.status === 'completed').length} color="success" />
          <StatCard icon={<Users className="w-5 h-5" />} label="Total Students" value={db.getStudents().length} color="navy" />
        </div>
      )}
      <Card className="p-4">
        <SectionHeader title="Examination Schedule" />
        <DataTable
          columns={[
            { key: 'examDate', label: 'Date' },
            { key: 'subjectCode', label: 'Subject', render: (r: any) => `${r.subjectCode} - ${r.subjectName}` },
            { key: 'departmentCode', label: 'Dept' },
            { key: 'semester', label: 'Sem' },
            { key: 'time', label: 'Time' },
            { key: 'hall', label: 'Hall' },
            { key: 'mode', label: 'Mode' },
          ]}
          data={exams}
          emptyMessage="No examinations scheduled"
        />
      </Card>
      <Modal open={open} onClose={() => setOpen(false)} title="Schedule Examination"
        footer={<><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button variant="primary" onClick={() => void handleCreate()}>Schedule</Button></>}
      >
        <div className="grid md:grid-cols-2 gap-4">
          <Input label="Exam Title" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
          <Select label="Subject" value={form.subjectCode} onChange={e => {
            const sub = db.getSubjects().find(s => s.code === e.target.value);
            setForm({ ...form, subjectCode: e.target.value, subjectName: sub?.name || e.target.value, departmentCode: sub?.departmentCode || form.departmentCode });
          }}>{db.getSubjects().map(s => <option key={s.code} value={s.code}>{s.code} - {s.name}</option>)}</Select>
          <Input label="Date" type="date" value={form.examDate} onChange={e => setForm({ ...form, examDate: e.target.value })} />
          <Input label="Time" value={form.time} onChange={e => setForm({ ...form, time: e.target.value })} />
          <Input label="Hall" value={form.hall} onChange={e => setForm({ ...form, hall: e.target.value })} />
          <Select label="Mode" value={form.mode} onChange={e => setForm({ ...form, mode: e.target.value as any })}><option value="Offline">Offline</option><option value="Online">Online</option></Select>
        </div>
      </Modal>
    </div>
  );
}

export function ResultsPage() {
  const { user } = useAuth();
  const { show } = useToast();
  const [students, setStudents] = useState(db.getStudents());
  const isStudent = user?.role === 'student';
  const [selectedReg, setSelectedReg] = useState(user?.linkedStudentRegNo || students[0]?.registerNo || '');
  const [marksOpen, setMarksOpen] = useState(false);
  const [marksForm, setMarksForm] = useState({ semester: '7', subjectCode: 'CS703', subjectName: 'Artificial Intelligence', credits: '4', internal: '35', external: '50' });

  const student = isStudent
    ? students.find(s => s.registerNo === user?.linkedStudentRegNo)
    : students.find(s => s.registerNo === selectedReg) || students[0];

  if (!student) return <Card className="p-10"><EmptyState icon={<Award className="w-6 h-6" />} title="Results unavailable" message="No student record is available." /></Card>;

  const handleSaveMarks = async () => {
    try {
      await db.upsertMarks({
        studentRegNo: student.registerNo,
        semester: parseInt(marksForm.semester, 10),
        subjectCode: marksForm.subjectCode,
        subjectName: marksForm.subjectName,
        credits: parseInt(marksForm.credits, 10),
        internal: parseInt(marksForm.internal, 10),
        external: parseInt(marksForm.external, 10),
      });
      setStudents([...db.getStudents()]);
      setMarksOpen(false);
      show('success', `Updated marks & recalculated GPA/CGPA for ${student.registerNo}`);
    } catch (err: any) {
      show('error', err?.message || 'Failed to update marks.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-bold text-navy-900">Results — {student.name}</h1>
        {!isStudent && (
          <div className="flex gap-2 flex-wrap">
            <Select value={student.registerNo} onChange={e => setSelectedReg(e.target.value)} className="w-72">
              {students.map(s => <option key={s.registerNo} value={s.registerNo}>{s.registerNo} · {s.name} ({s.departmentCode})</option>)}
            </Select>
            <Button variant="primary" icon={<Plus className="w-4 h-4" />} onClick={() => setMarksOpen(true)}>Enter / Update Marks</Button>
          </div>
        )}
      </div>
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
      {student.semesterResults.length > 0 && (
        <Card className="p-4">
          <SectionHeader title="Subject-wise Marks" subtitle={`CGPA: ${student.cgpa} · Arrears: ${student.arrearCount}`} />
          <DataTable
            columns={[
              { key: 'semester', label: 'Semester', render: row => `Semester ${row.semester}` },
              { key: 'code', label: 'Subject Code' },
              { key: 'name', label: 'Subject' },
              { key: 'internal', label: 'Internal' },
              { key: 'external', label: 'External' },
              { key: 'total', label: 'Total' },
              { key: 'grade', label: 'Grade' },
              { key: 'result', label: 'Result', render: row => <Badge variant={row.result === 'PASS' ? 'success' : 'error'}>{row.result}</Badge> },
            ]}
            data={student.semesterResults.flatMap(result => result.subjects.map(subject => ({ ...subject, semester: result.semester })))}
            emptyMessage="No subject marks available"
          />
        </Card>
      )}
      <Modal open={marksOpen} onClose={() => setMarksOpen(false)} title={`Enter Marks — ${student.registerNo}`}
        footer={<><Button variant="outline" onClick={() => setMarksOpen(false)}>Cancel</Button><Button variant="primary" onClick={() => void handleSaveMarks()}>Save & Recalculate</Button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <Input label="Semester" type="number" min={1} max={8} value={marksForm.semester} onChange={e => setMarksForm({ ...marksForm, semester: e.target.value })} />
          <Select label="Subject" value={marksForm.subjectCode} onChange={e => {
            const sub = db.getSubjects().find(s => s.code === e.target.value);
            setMarksForm({ ...marksForm, subjectCode: e.target.value, subjectName: sub?.name || e.target.value, credits: String(sub?.credits || 4) });
          }}>{db.getSubjects().map(s => <option key={s.code} value={s.code}>{s.code} - {s.name}</option>)}</Select>
          <Input label="Internal (0–40)" type="number" min={0} max={40} value={marksForm.internal} onChange={e => setMarksForm({ ...marksForm, internal: e.target.value })} />
          <Input label="External (0–60)" type="number" min={0} max={60} value={marksForm.external} onChange={e => setMarksForm({ ...marksForm, external: e.target.value })} />
        </div>
      </Modal>
    </div>
  );
}
