import { useState } from 'react';
import {
  FileText, Plus, Calendar, FlaskConical, Users2, Settings,
  Bell, CheckCircle2, XCircle, Clock, Award,
} from 'lucide-react';
import { db } from '@/lib/store';
import {
  Card, Badge, Button, Input, Select, StatCard, SectionHeader, DataTable, EmptyState, Textarea,
} from '@/components/ui';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/context/ToastContext';
import { ACADEMIC_STAFF_ROLES, EXEC_ROLES, useAuth } from '@/context/AuthContext';
import { formatTime } from '@/lib/crypto';

export function ResearchPage() {
  const { user } = useAuth();
  const { show } = useToast();
  const [items, setItems] = useState(db.getResearch());
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    title: '', type: 'Publication' as 'Publication' | 'Patent' | 'Project',
    author: user?.name || '', departmentCode: user?.departmentCode || 'CSE', year: '2026',
  });
  const canAdd = Boolean(user && ACADEMIC_STAFF_ROLES.includes(user.role));

  const handleAdd = async () => {
    if (!form.title.trim() || !form.author.trim()) { show('error', 'Title and author are required.'); return; }
    try {
      await db.createResearch({
        title: form.title.trim(),
        type: form.type,
        author: form.author.trim(),
        departmentCode: form.departmentCode,
        year: parseInt(form.year, 10) || 2026,
      });
      setItems([...db.getResearch()]);
      setOpen(false);
      setForm({ ...form, title: '' });
      show('success', 'Research record saved.');
    } catch (err: any) {
      show('error', err?.message || 'Failed to save research record.');
    }
  };

  const pubCount = items.filter(r => r.type === 'Publication').length;
  const patentCount = items.filter(r => r.type === 'Patent').length;
  const projectCount = items.filter(r => r.type === 'Project').length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="font-display text-2xl font-bold text-navy-900">Research & Innovation</h1>
        {canAdd && <Button variant="primary" icon={<Plus className="w-4 h-4" />} onClick={() => setOpen(true)}>Add Research</Button>}
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={<FlaskConical className="w-5 h-5" />} label="Total Output" value={items.length} color="navy" />
        <StatCard icon={<FileText className="w-5 h-5" />} label="Publications" value={pubCount} color="royal" />
        <StatCard icon={<Award className="w-5 h-5" />} label="Patents" value={patentCount} color="gold" />
        <StatCard icon={<Users2 className="w-5 h-5" />} label="Projects" value={projectCount} color="success" />
      </div>
      <Card className="p-4">
        <SectionHeader title="Research Output" />
        <div className="space-y-2">
          {items.map((r, i) => (
            <div key={r.id || i} className="p-3 rounded-xl border border-gray-100 flex items-start justify-between">
              <div><Badge variant={r.type === 'Patent' ? 'gold' : 'info'} className="mb-1">{r.type}</Badge><p className="font-medium text-navy-900 text-sm">{r.title}</p><p className="text-xs text-gray-500">{r.author} · {r.department} · {r.year}</p></div>
            </div>
          ))}
        </div>
      </Card>
      <Modal open={open} onClose={() => setOpen(false)} title="Add Research Record" footer={<><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button variant="primary" onClick={() => void handleAdd()}>Save</Button></>}>
        <div className="space-y-4">
          <Input label="Title" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Paper, patent, or funded project title" />
          <div className="grid grid-cols-2 gap-3">
            <Select label="Type" value={form.type} onChange={e => setForm({ ...form, type: e.target.value as any })}>
              <option value="Publication">Publication</option><option value="Patent">Patent</option><option value="Project">Project</option>
            </Select>
            <Select label="Department" value={form.departmentCode} onChange={e => setForm({ ...form, departmentCode: e.target.value })}>
              {db.getDepartments().map(d => <option key={d.code} value={d.code}>{d.code}</option>)}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Author / Principal Investigator" value={form.author} onChange={e => setForm({ ...form, author: e.target.value })} />
            <Input label="Year" type="number" min={2000} max={2035} value={form.year} onChange={e => setForm({ ...form, year: e.target.value })} />
          </div>
        </div>
      </Modal>
    </div>
  );
}

export function EventsPage() {
  const { user } = useAuth();
  const { show } = useToast();
  const [events, setEvents] = useState(db.getEvents());
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: '', type: 'Workshop', date: '2026-09-12', venue: 'Auditorium', organizer: 'CSE Department', description: '' });
  const isStudent = user?.role === 'student';
  const canCreate = Boolean(user && [...EXEC_ROLES, 'hod'].includes(user.role));

  const toggleRegister = async (eventId: string, registered?: boolean) => {
    try {
      if (registered) {
        await db.unregisterEvent(eventId);
        show('info', 'Event registration cancelled.');
      } else {
        await db.registerEvent(eventId);
        show('success', 'Registered for event!');
      }
      setEvents([...db.getEvents()]);
    } catch (err: any) {
      show('error', err?.message || 'Unable to update registration.');
    }
  };

  const handleCreate = async () => {
    if (!form.title.trim()) { show('error', 'Event title is required.'); return; }
    try {
      await db.createEvent(form);
      setEvents([...db.getEvents()]);
      setOpen(false);
      setForm({ ...form, title: '', description: '' });
      show('success', 'Event created & students notified.');
    } catch (err: any) {
      show('error', err?.message || 'Failed to create event.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="font-display text-2xl font-bold text-navy-900">Campus Events</h1>
        {canCreate && <Button variant="primary" icon={<Plus className="w-4 h-4" />} onClick={() => setOpen(true)}>Create Event</Button>}
      </div>
      <div className="space-y-3">
        {events.map(e => (
          <Card key={e.id} hover className="p-4">
            <div className="flex items-start justify-between flex-wrap gap-3">
              <div className="flex-1">
                <div className="flex gap-2 mb-1">
                  <Badge variant={e.status === 'upcoming' ? 'gold' : 'default'}>{e.status}</Badge>
                  <Badge variant="info">{e.type}</Badge>
                  {e.registered && <Badge variant="success">Registered</Badge>}
                </div>
                <h3 className="font-display font-bold text-navy-900">{e.title}</h3>
                <p className="text-sm text-gray-500">{e.description}</p>
                <div className="flex gap-4 text-xs text-gray-400 mt-2">
                  <span><Calendar className="w-3 h-3 inline" /> {e.date}</span>
                  <span>Venue: {e.venue}</span>
                  <span>Organizer: {e.organizer}</span>
                  <span>Registrations: {e.registrationCount ?? 0}</span>
                </div>
              </div>
              {isStudent && e.status === 'upcoming' && (
                <Button size="sm" variant={e.registered ? 'outline' : 'primary'} onClick={() => void toggleRegister(e.id, e.registered)}>
                  {e.registered ? 'Unregister' : 'Register'}
                </Button>
              )}
            </div>
          </Card>
        ))}
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title="Create Campus Event" footer={<><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button variant="primary" onClick={() => void handleCreate()}>Publish Event</Button></>}>
        <div className="space-y-4">
          <Input label="Event Title" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Type" value={form.type} onChange={e => setForm({ ...form, type: e.target.value })} />
            <Input label="Date" type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Venue" value={form.venue} onChange={e => setForm({ ...form, venue: e.target.value })} />
            <Input label="Organizer" value={form.organizer} onChange={e => setForm({ ...form, organizer: e.target.value })} />
          </div>
          <Textarea label="Description" rows={3} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
        </div>
      </Modal>
    </div>
  );
}

export function ClubsPage() {
  const { user } = useAuth();
  const { show } = useToast();
  const [clubs, setClubs] = useState(db.getClubs());
  const isStudent = user?.role === 'student';

  const toggleJoin = async (clubId: string, joined?: boolean) => {
    try {
      if (joined) {
        await db.leaveClub(clubId);
        show('info', 'Left club.');
      } else {
        await db.joinClub(clubId);
        show('success', 'Joined club!');
      }
      setClubs([...db.getClubs()]);
    } catch (err: any) {
      show('error', err?.message || 'Unable to update club membership.');
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-navy-900">{isStudent ? 'Clubs & Societies' : 'Clubs & Societies'}</h1>
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {clubs.map(c => (
          <Card key={c.id} hover className="p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between mb-2">
                <div className="flex gap-1.5">
                  <Badge variant="info">{c.category}</Badge>
                  {c.joined && <Badge variant="success">Joined</Badge>}
                </div>
                <span className="text-xs text-gray-500">{c.members} members</span>
              </div>
              <h3 className="font-display font-bold text-navy-900">{c.name}</h3>
              <p className="text-sm text-gray-600 mt-1">{c.description}</p>
              <p className="text-xs text-gray-400 mt-2">Coordinator: {c.coordinator}</p>
            </div>
            {isStudent && (
              <div className="mt-4 pt-3 border-t border-gray-100">
                <Button size="sm" variant={c.joined ? 'outline' : 'primary'} onClick={() => void toggleJoin(c.id, c.joined)}>
                  {c.joined ? 'Leave Club' : 'Join Club'}
                </Button>
              </div>
            )}
          </Card>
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
  const isStudent = user?.role === 'student';
  const student = db.getStudents().find(s => s.registerNo === user?.linkedStudentRegNo);

  const handleApply = async () => {
    if (!student) return;
    try {
      await db.applyCertificate(certType);
      setCerts([...db.getCertificates()]);
      setOpen(false);
      show('success', `Certificate request submitted: ${certType}`);
    } catch (err: any) {
      show('error', err?.message || 'Failed to submit certificate request.');
    }
  };

  const handleStatusUpdate = async (certId: string, status: 'verification' | 'approved' | 'ready') => {
    try {
      await db.updateCertificateStatus(certId, status);
      setCerts([...db.getCertificates()]);
      show('success', `Certificate status updated to ${status}.`);
    } catch (err: any) {
      show('error', err?.message || 'Failed to update certificate status.');
    }
  };

  const rows = isStudent ? (student ? certs.filter(c => c.studentRegNo === student.registerNo) : []) : certs;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold text-navy-900">Certificate Portal</h1>
        {isStudent && <Button variant="primary" icon={<Plus className="w-4 h-4" />} onClick={() => setOpen(true)}>Request Certificate</Button>}
      </div>
      <Card className="p-4">
        <DataTable
          columns={[
            ...(!isStudent ? [{ key: 'studentRegNo', label: 'Register No' }] : []),
            { key: 'type', label: 'Certificate Type' },
            { key: 'appliedDate', label: 'Applied Date' },
            { key: 'status', label: 'Status', render: (r: any) => <Badge variant={r.status === 'ready' ? 'success' : r.status === 'approved' ? 'info' : 'warning'}>{r.status}</Badge> },
            ...(!isStudent ? [{
              key: 'actions',
              label: 'Actions',
              render: (r: any) => (
                <div className="flex gap-1">
                  {r.status === 'submitted' && <Button size="sm" variant="outline" onClick={() => void handleStatusUpdate(r.id, 'verification')}>Verify</Button>}
                  {(r.status === 'submitted' || r.status === 'verification') && <Button size="sm" variant="primary" onClick={() => void handleStatusUpdate(r.id, 'approved')}>Approve</Button>}
                  {r.status === 'approved' && <Button size="sm" variant="gold" onClick={() => void handleStatusUpdate(r.id, 'ready')}>Mark Ready</Button>}
                </div>
              ),
            }] : []),
          ]}
          data={rows}
          emptyMessage="No certificate requests"
        />
      </Card>
      <Modal open={open} onClose={() => setOpen(false)} title="Request Certificate" footer={<><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button variant="primary" onClick={() => void handleApply()}>Submit Request</Button></>}>
        <Select label="Certificate Type" value={certType} onChange={e => setCertType(e.target.value)}>
          {['Bonafide Certificate', 'Conduct Certificate', 'Course Completion', 'Fee Certificate', 'No Due Certificate', 'Transfer Certificate'].map(c => <option key={c} value={c}>{c}</option>)}
        </Select>
      </Modal>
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
          pageSize={20}
          columns={[
            { key: 'timestamp', label: 'Timestamp', render: (r: any) => new Date(r.timestamp).toLocaleString('en-IN') },
            { key: 'user', label: 'User' }, { key: 'role', label: 'Role', hideOnMobile: true },
            { key: 'action', label: 'Action' }, { key: 'module', label: 'Module' }, { key: 'target', label: 'Target', hideOnMobile: true },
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
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    title: '', message: '', type: 'general', targetRole: '', departmentCode: '', priority: 'normal' as 'normal' | 'high',
  });
  const canBroadcast = Boolean(user && [...EXEC_ROLES, 'hod'].includes(user.role));

  if (user?.role === 'student' && !db.getStudent(user.linkedStudentRegNo || '')) {
    return <Card className="p-10"><EmptyState icon={<Bell className="w-6 h-6" />} title="Notifications unavailable" message="No student profile is linked to this account." /></Card>;
  }

  const handlePublish = async () => {
    if (!form.title.trim() || !form.message.trim()) { show('error', 'Title and message are required.'); return; }
    try {
      await db.createNotification({
        title: form.title.trim(),
        message: form.message.trim(),
        type: form.type,
        targetRole: form.targetRole || undefined,
        departmentCode: form.departmentCode || undefined,
        priority: form.priority,
      });
      setNotifs([...db.getNotifications()]);
      setOpen(false);
      setForm({ ...form, title: '', message: '' });
      show('success', 'Notification published.');
    } catch (err: any) {
      show('error', err?.message || 'Failed to publish notification.');
    }
  };

  const handleMarkSingle = async (id: string) => {
    await db.markNotificationRead(id);
    setNotifs([...db.getNotifications()]);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="font-display text-2xl font-bold text-navy-900">Notifications</h1>
        <div className="flex gap-2">
          {canBroadcast && <Button variant="primary" icon={<Plus className="w-4 h-4" />} onClick={() => setOpen(true)}>Compose Notice</Button>}
          <Button variant="outline" onClick={() => { void db.markAllRead().then(() => { setNotifs([...db.getNotifications()]); show('success', 'All marked as read.'); }); }}>Mark All Read</Button>
        </div>
      </div>
      <div className="space-y-2">
        {notifs.length === 0 ? (
          <Card className="p-8"><EmptyState icon={<Bell className="w-6 h-6" />} title="No notifications" message="You are all caught up." /></Card>
        ) : notifs.map(n => (
          <Card key={n.id} className={`p-4 transition ${!n.read ? 'border-royal-200 bg-royal-50/20' : ''}`}>
            <div onClick={() => { if (!n.read) void handleMarkSingle(n.id); }} className={`flex items-start justify-between gap-3 ${!n.read ? 'cursor-pointer' : ''}`}>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge variant={n.priority === 'high' ? 'error' : 'info'}>{n.type}</Badge>
                  {n.targetRole && <Badge variant="gold">Role: {n.targetRole}</Badge>}
                  {n.departmentCode && <Badge variant="default">Dept: {n.departmentCode}</Badge>}
                  <p className="font-medium text-navy-900 text-sm">{n.title}</p>
                </div>
                <p className="text-sm text-gray-500 mt-1">{n.message}</p>
                <p className="text-xs text-gray-400 mt-1">{n.date}</p>
              </div>
              {!n.read && <span className="w-2.5 h-2.5 bg-royal-500 rounded-full flex-shrink-0 mt-1" title="Unread" />}
            </div>
          </Card>
        ))}
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title="Compose Notice / Announcement" footer={<><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button variant="primary" onClick={() => void handlePublish()}>Send Notice</Button></>}>
        <div className="space-y-4">
          <Input label="Title" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Select label="Category" value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>
              <option value="general">General</option><option value="exam">Exam</option><option value="attendance">Attendance</option><option value="fee">Fee</option><option value="placement">Placement</option>
            </Select>
            <Select label="Target Role" value={form.targetRole} onChange={e => setForm({ ...form, targetRole: e.target.value })}>
              <option value="">All Roles</option><option value="student">Students</option><option value="faculty">Faculty</option><option value="parent">Parents</option>
            </Select>
            <Select label="Department" value={form.departmentCode} onChange={e => setForm({ ...form, departmentCode: e.target.value })}>
              <option value="">All Depts</option>{db.getDepartments().map(d => <option key={d.code} value={d.code}>{d.code}</option>)}
            </Select>
          </div>
          <Textarea label="Message" rows={3} value={form.message} onChange={e => setForm({ ...form, message: e.target.value })} />
        </div>
      </Modal>
    </div>
  );
}

export function SettingsPage() {
  const { show } = useToast();
  const { user } = useAuth();
  const student = db.getStudent(user?.linkedStudentRegNo || '');
  const initial = db.getInstitutionSettings();
  const [editOpen, setEditOpen] = useState(false);
  const [instForm, setInstForm] = useState({
    institutionName: initial?.institutionName || 'THE SMART AMS',
    academicYear: initial?.academicYear || '2026-2027',
    currentSemesterMode: (initial?.currentSemesterMode || 'odd') as 'odd' | 'even',
    attendanceThresholdPct: String(initial?.attendanceThresholdPct ?? 75),
  });
  const canEdit = Boolean(user && EXEC_ROLES.includes(user.role));

  if (user?.role === 'student') {
    if (!student) return <Card className="p-10"><EmptyState icon={<Settings className="w-6 h-6" />} title="Profile unavailable" message="No student profile is linked to this account." /></Card>;
    return <div className="space-y-6"><h1 className="font-display text-2xl font-bold text-navy-900">My Settings</h1><Card className="p-6 max-w-2xl"><SectionHeader title="Personal Profile & Account" /><div className="grid sm:grid-cols-2 gap-4 text-sm">{[['Name', student.name], ['Registration Number', student.registerNo], ['Email', student.email], ['Phone', student.phone], ['Department', student.departmentName], ['Semester', `Semester ${student.semester}`]].map(([label, value]) => <div key={label} className="rounded-xl bg-gray-50 p-3"><p className="text-xs text-gray-400">{label}</p><p className="mt-1 font-medium text-navy-900">{value}</p></div>)}</div><div className="mt-5 border-t pt-4"><p className="text-sm font-medium text-navy-900">Account</p><p className="text-xs text-gray-500 mt-1">Username: {user?.username}</p></div></Card></div>;
  }

  const handleSave = async () => {
    try {
      await db.updateInstitutionSettings({
        institutionName: instForm.institutionName.trim(),
        academicYear: instForm.academicYear.trim(),
        currentSemesterMode: instForm.currentSemesterMode,
        attendanceThresholdPct: parseFloat(instForm.attendanceThresholdPct) || 75,
      });
      setEditOpen(false);
      show('success', 'Institution settings saved to database.');
    } catch (err: any) {
      show('error', err?.message || 'Failed to update settings.');
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-navy-900">Settings</h1>
      <Card className="p-6 max-w-2xl">
        <div className="flex items-center justify-between mb-4">
          <SectionHeader title="System Settings" />
          {canEdit && <Button size="sm" variant="outline" onClick={() => setEditOpen(true)}>Edit Settings</Button>}
        </div>
        <div className="space-y-4">
          <div className="flex items-center justify-between py-3 border-b border-gray-50"><div><p className="font-medium text-navy-900 text-sm">Institution Name</p><p className="text-xs text-gray-500">{db.getInstitutionSettings()?.institutionName || instForm.institutionName}</p></div></div>
          <div className="flex items-center justify-between py-3 border-b border-gray-50"><div><p className="font-medium text-navy-900 text-sm">Academic Year & Mode</p><p className="text-xs text-gray-500">{db.getInstitutionSettings()?.academicYear || instForm.academicYear} ({db.getInstitutionSettings()?.currentSemesterMode || instForm.currentSemesterMode} semester)</p></div></div>
          <div className="flex items-center justify-between py-3 border-b border-gray-50"><div><p className="font-medium text-navy-900 text-sm">Minimum Attendance Threshold</p><p className="text-xs text-gray-500">{db.getInstitutionSettings()?.attendanceThresholdPct ?? 75}%</p></div></div>
          <div className="flex items-center justify-between py-3 border-b border-gray-50"><div><p className="font-medium text-navy-900 text-sm">API & Database Mode</p><p className="text-xs text-gray-500">Authenticated via FastAPI JWT & SQLAlchemy database</p></div><Badge variant="success">Connected</Badge></div>
          <div className="flex items-center justify-between py-3 border-b border-gray-50"><div><p className="font-medium text-navy-900 text-sm">Refresh Portal Data</p><p className="text-xs text-gray-500">Re-fetch latest records from backend API</p></div><Button size="sm" variant="outline" onClick={() => { void db.reset().then(() => show('success', 'Portal data refreshed from backend.')); }}>Sync Data</Button></div>
        </div>
      </Card>
      <Modal open={editOpen} onClose={() => setEditOpen(false)} title="Edit Institution Settings" footer={<><Button variant="outline" onClick={() => setEditOpen(false)}>Cancel</Button><Button variant="primary" onClick={() => void handleSave()}>Save</Button></>}>
        <div className="space-y-4">
          <Input label="Institution Name" value={instForm.institutionName} onChange={e => setInstForm({ ...instForm, institutionName: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Academic Year" value={instForm.academicYear} onChange={e => setInstForm({ ...instForm, academicYear: e.target.value })} />
            <Select label="Semester Mode" value={instForm.currentSemesterMode} onChange={e => setInstForm({ ...instForm, currentSemesterMode: e.target.value as 'odd' | 'even' })}>
              <option value="odd">Odd</option><option value="even">Even</option>
            </Select>
          </div>
          <Input label="Attendance Threshold %" type="number" min={50} max={95} value={instForm.attendanceThresholdPct} onChange={e => setInstForm({ ...instForm, attendanceThresholdPct: e.target.value })} />
        </div>
      </Modal>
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
