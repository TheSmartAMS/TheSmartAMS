import { useMemo, useState } from 'react';
import {
  Briefcase, Plus, Users, TrendingUp, Award, Eye, CheckCircle2, XCircle,
  Search,
} from 'lucide-react';
import { db } from '@/lib/store';
import { Card, Badge, Button, Input, Textarea, StatCard, SectionHeader, Avatar, DataTable, EmptyState } from '@/components/ui';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/context/ToastContext';
import { useAuth } from '@/context/AuthContext';
import { useNavigate } from 'react-router-dom';
import type { PlacementDrive } from '@/types';

function parseLpa(text?: string | null): number | null {
  if (!text) return null;
  const match = text.replace(/,/g, '').match(/(\d+(?:\.\d+)?)/);
  if (!match) return null;
  const val = parseFloat(match[1]);
  return Number.isFinite(val) ? val : null;
}

export function PlacementPage() {
  const { show } = useToast();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [drives, setDrives] = useState(db.getDrives());
  const [viewDrive, setViewDrive] = useState<PlacementDrive | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState<'drives' | 'students' | 'companies'>('drives');

  const students = db.getStudents();
  if (user?.role === 'student') {
    const student = students.find(candidate => candidate.registerNo === user.linkedStudentRegNo);
    if (!student) return <Card className="p-10"><EmptyState icon={<Briefcase className="w-6 h-6" />} title="Placement profile unavailable" message="No student profile is linked to this account." /></Card>;
    const eligibleDrives = drives.filter(drive => drive.status === 'published' && drive.eligibleDepts.includes(student.departmentCode) && drive.batch === student.batch);
    return (
      <div className="space-y-6">
        <div><h1 className="font-display text-2xl font-bold text-navy-900">My Placement</h1><p className="text-sm text-gray-500">{student.registerNo}</p></div>
        <div className="grid sm:grid-cols-3 gap-4"><StatCard icon={<Briefcase className="w-5 h-5" />} label="Status" value={student.placementStatus === 'placed' ? 'Placed' : student.placementStatus === 'in_process' ? 'In Process' : 'Not Placed'} color="royal" /><StatCard icon={<CheckCircle2 className="w-5 h-5" />} label="CGPA" value={student.cgpa} color="success" /><StatCard icon={<Users className="w-5 h-5" />} label="Arrears" value={student.arrearCount} color={student.arrearCount ? 'error' : 'success'} /></div>
        <Card className="p-4"><SectionHeader title="Eligible Placement Drives" />{eligibleDrives.length ? <div className="space-y-3">{eligibleDrives.map(drive => <div key={drive.id} className="rounded-xl border border-gray-100 p-4"><div className="flex justify-between gap-3"><div><p className="font-bold text-navy-900">{drive.company}</p><p className="text-sm text-gray-500">{drive.jobRole} · {drive.package}</p><p className="text-xs text-gray-400 mt-1">Drive: {drive.driveDate} · {drive.venue}</p></div><Badge variant="success">Eligible</Badge></div></div>)}</div> : <EmptyState icon={<Briefcase className="w-6 h-6" />} title="No eligible drives" message="There are no published placement drives matching your profile." />}</Card>
        {student.placementStatus === 'placed' && <Card className="p-5 bg-success-50"><p className="text-xs text-gray-500">Offer</p><p className="font-bold text-navy-900">{student.placementCompany}</p><p className="text-sm text-success-700">{student.placementPackage}</p></Card>}
      </div>
    );
  }
  const finalYear = students.filter(s => s.year >= 3);
  const placed = finalYear.filter(s => s.placementStatus === 'placed');

  const [form, setForm] = useState({
    company: '', jobRole: '', description: '', location: 'Bengaluru', package: '₹6 LPA',
    minCgpa: '7.0', maxArrears: '0', minTenth: '60', minTwelfth: '60', eligibleDepts: 'CSE,IT,AIDS,AIML',
    batch: '2023-2027', skills: 'Java,Python,SQL', deadline: '2026-09-01', driveDate: '2026-09-10',
    time: '09:00 AM', venue: 'Placement Hall-1', vacancies: '20', process: 'Aptitude,Technical Interview,HR Interview',
    hrContact: 'Dr. K. Priya', stipend: '', logoColor: '#3366ff',
  });

  const handleCreate = async (status: 'draft' | 'published') => {
    if (!form.company.trim() || !form.jobRole.trim()) { show('error', 'Company and Job Role are required.'); return; }
    setSubmitting(true);
    try {
      const drive = await db.createDrive({
        company: form.company, logoColor: form.logoColor, jobRole: form.jobRole,
        description: form.description, location: form.location, package: form.package, stipend: form.stipend || undefined,
        minCgpa: parseFloat(form.minCgpa), maxArrears: parseInt(form.maxArrears, 10), minTenth: parseInt(form.minTenth, 10), minTwelfth: parseInt(form.minTwelfth, 10),
        eligibleDepts: form.eligibleDepts.split(',').map(d => d.trim()), batch: form.batch,
        skills: form.skills.split(',').map(s => s.trim()), deadline: form.deadline, driveDate: form.driveDate,
        time: form.time, venue: form.venue, vacancies: parseInt(form.vacancies, 10), process: form.process.split(',').map(p => p.trim()),
        hrContact: form.hrContact, status,
      });
      setDrives([...db.getDrives()]);
      setCreateOpen(false);
      show('success', status === 'published' ? `Drive published for ${drive.company}. Eligibility auto-computed.` : `Drive saved as draft for ${drive.company}.`);
    } catch (err: any) {
      show('error', err?.message || 'Failed to save placement drive.');
    } finally {
      setSubmitting(false);
    }
  };

  const pkgValues = useMemo(() => {
    const vals: number[] = [];
    for (const s of placed) {
      const v = parseLpa(s.placementPackage);
      if (v !== null) vals.push(v);
    }
    for (const d of drives) {
      const v = parseLpa(d.package);
      if (v !== null) vals.push(v);
    }
    return vals;
  }, [placed, drives]);

  const highestLpa = pkgValues.length ? `₹${Math.max(...pkgValues)} LPA` : 'N/A';
  const avgLpa = pkgValues.length ? `₹${(pkgValues.reduce((a, b) => a + b, 0) / pkgValues.length).toFixed(2)} LPA` : 'N/A';

  const companyDirectory = useMemo(() => {
    const map = new Map<string, { name: string; roles: Set<string>; packages: string[]; drivesCount: number; placedCount: number; logoColor: string; lastDate?: string }>();
    for (const d of drives) {
      const cur = map.get(d.company) || { name: d.company, roles: new Set(), packages: [], drivesCount: 0, placedCount: 0, logoColor: d.logoColor || '#3366ff', lastDate: d.driveDate };
      cur.roles.add(d.jobRole);
      if (d.package) cur.packages.push(d.package);
      cur.drivesCount += 1;
      cur.lastDate = d.driveDate || cur.lastDate;
      map.set(d.company, cur);
    }
    for (const s of placed) {
      if (!s.placementCompany) continue;
      const cur = map.get(s.placementCompany) || { name: s.placementCompany, roles: new Set(['Placed Hire']), packages: [], drivesCount: 0, placedCount: 0, logoColor: '#1e3152' };
      if (s.placementPackage) cur.packages.push(s.placementPackage);
      cur.placedCount += 1;
      map.set(s.placementCompany, cur);
    }
    return Array.from(map.values());
  }, [drives, placed]);

  const filteredDrives = useMemo(
    () => drives.filter(d => d.company.toLowerCase().includes(search.toLowerCase()) || d.jobRole.toLowerCase().includes(search.toLowerCase())),
    [drives, search],
  );
  const filteredStudents = useMemo(
    () => (search ? finalYear.filter(s => s.name.toLowerCase().includes(search.toLowerCase()) || s.registerNo.toLowerCase().includes(search.toLowerCase())) : finalYear),
    [finalYear, search],
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div><h1 className="font-display text-2xl font-bold text-navy-900 dark:text-white">HR & Placement Management</h1><p className="text-sm text-gray-500 dark:text-navy-300">Manage placement drives, track student placement and generate reports</p></div>
        <Button variant="primary" icon={<Plus className="w-4 h-4" />} onClick={() => setCreateOpen(true)}>Create Drive</Button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <StatCard icon={<Users className="w-5 h-5" />} label="Final Year" value={finalYear.length} color="royal" />
        <StatCard icon={<CheckCircle2 className="w-5 h-5" />} label="Placed" value={placed.length} color="success" />
        <StatCard icon={<XCircle className="w-5 h-5" />} label="Unplaced" value={finalYear.length - placed.length} color="warning" />
        <StatCard icon={<Award className="w-5 h-5" />} label="Highest" value={highestLpa} color="gold" />
        <StatCard icon={<TrendingUp className="w-5 h-5" />} label="Average" value={avgLpa} color="navy" />
        <StatCard icon={<Briefcase className="w-5 h-5" />} label="Recruiters" value={companyDirectory.length} color="royal" />
      </div>

      <div className="flex gap-2 flex-wrap" role="tablist" aria-label="Placement views">
        {(['drives', 'students', 'companies'] as const).map(t => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm font-medium rounded-lg capitalize transition ${
              tab === t
                ? 'bg-royal-600 text-white'
                : 'bg-white dark:bg-navy-900 text-navy-600 dark:text-navy-200 hover:bg-gray-50 dark:hover:bg-navy-800 border border-gray-200 dark:border-navy-700'
            }`}
          >
            {t === 'drives' ? 'Placement Drives' : t === 'students' ? 'Student Performance' : 'Companies'}
          </button>
        ))}
      </div>

      {tab === 'drives' && (
        <Card className="p-4">
          <div className="flex gap-3 mb-4">
            <Input
              className="flex-1"
              leftIcon={<Search className="w-4 h-4" />}
              placeholder="Search drives..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <div className="space-y-3">
            {filteredDrives.map(d => (
              <Card key={d.id} hover className="p-4">
                <div className="flex items-start justify-between flex-wrap gap-3">
                  <div className="flex items-start gap-3 flex-1 min-w-[200px]">
                    <div className="w-12 h-12 rounded-xl flex items-center justify-center text-white font-bold" style={{ backgroundColor: d.logoColor }}>{d.company.slice(0, 2).toUpperCase()}</div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap"><h3 className="font-display font-bold text-navy-900">{d.company}</h3><Badge variant={d.status === 'published' ? 'success' : 'warning'}>{d.status}</Badge></div>
                      <p className="text-sm text-gray-500">{d.jobRole} · {d.package} · {d.location}</p>
                      <div className="flex items-center gap-3 mt-2 text-xs text-gray-400">
                        <span>Drive: {d.driveDate}</span><span>Vacancies: {d.vacancies}</span>
                        <span className="text-success-600 font-medium">Eligible: {d.eligibleStudents.length}</span>
                        <span className="text-error-600 font-medium">Not Eligible: {d.notEligibleStudents.length}</span>
                      </div>
                    </div>
                  </div>
                  <Button size="sm" variant="outline" icon={<Eye className="w-3.5 h-3.5" />} onClick={() => setViewDrive(d)}>View Details</Button>
                </div>
              </Card>
            ))}
          </div>
        </Card>
      )}

      {tab === 'students' && (
        <Card className="p-4">
          <div className="flex gap-3 mb-4">
            <Input
              className="flex-1"
              leftIcon={<Search className="w-4 h-4" />}
              placeholder="Search by name or register number..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <DataTable
            pageSize={15}
            columns={[
              { key: 'name', label: 'Student', render: (s: any) => <div className="flex items-center gap-2"><Avatar name={s.name} color={s.photoColor} size="sm" /><div><p className="font-medium text-navy-900 dark:text-white">{s.name}</p><p className="text-xs text-gray-500 dark:text-navy-300">{s.registerNo}</p></div></div> },
              { key: 'departmentCode', label: 'Dept' },
              { key: 'cgpa', label: 'CGPA' },
              { key: 'arrearCount', label: 'Arrears', hideOnMobile: true, render: (s: any) => <Badge variant={s.arrearCount === 0 ? 'success' : 'error'}>{s.arrearCount}</Badge> },
              { key: 'skills', label: 'Skills', hideOnMobile: true, render: (s: any) => <span className="text-xs text-gray-500 dark:text-navy-300">{s.skills.length} skills</span> },
              { key: 'placementStatus', label: 'Status', render: (s: any) => <Badge variant={s.placementStatus === 'placed' ? 'success' : s.placementStatus === 'in_process' ? 'warning' : 'default'}>{s.placementStatus === 'placed' ? `Placed: ${s.placementCompany}` : s.placementStatus === 'in_process' ? 'In Process' : 'Not Placed'}</Badge> },
              { key: 'readiness', label: 'Readiness', hideOnMobile: true, render: (s: any) => { const r = s.readinessScore; const t = r ? r.academics + r.technical + r.aptitude + r.communication + r.projects + r.internships + r.training : 0; return <Badge variant={t >= 70 ? 'success' : t >= 50 ? 'warning' : 'error'}>{t}/100</Badge>; } },
              { key: 'action', label: '', render: (s: any) => <Button size="sm" variant="ghost" onClick={() => navigate(`/dashboard/student-360?reg=${s.registerNo}`)}>360°</Button> },
            ]}
            data={filteredStudents}
            emptyMessage="No students found"
          />
        </Card>
      )}

      {tab === 'companies' && (
        companyDirectory.length === 0 ? (
          <Card className="p-8">
            <EmptyState icon={<Briefcase className="w-6 h-6" />} title="No Companies Yet" message="Create a placement drive or update student placement offers to populate recruiting partners." />
          </Card>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {companyDirectory.map(c => (
              <Card key={c.name} hover className="p-5">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center text-white font-bold" style={{ backgroundColor: c.logoColor }}>{c.name.slice(0, 2).toUpperCase()}</div>
                  <div className="min-w-0">
                    <h3 className="font-display font-bold text-navy-900 dark:text-white truncate">{c.name}</h3>
                    <p className="text-xs text-gray-500 dark:text-navy-300 truncate">{Array.from(c.roles).join(' · ')}</p>
                  </div>
                </div>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between"><span className="text-gray-500 dark:text-navy-300">Packages</span><span className="font-medium text-navy-900 dark:text-white">{c.packages[0] || 'TBD'}</span></div>
                  <div className="flex justify-between"><span className="text-gray-500 dark:text-navy-300">Drives / Hires</span><span className="font-medium text-navy-900 dark:text-white">{c.drivesCount} drives · {c.placedCount} placed</span></div>
                  {c.lastDate && <div className="flex justify-between"><span className="text-gray-500 dark:text-navy-300">Drive Date</span><span className="font-medium text-navy-900 dark:text-white">{c.lastDate}</span></div>}
                </div>
              </Card>
            ))}
          </div>
        )
      )}

      {/* Create drive modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Placement Drive" size="xl"
        footer={<><Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button><Button variant="ghost" loading={submitting} onClick={() => void handleCreate('draft')}>Save Draft</Button><Button variant="primary" loading={submitting} onClick={() => void handleCreate('published')}>Publish Drive</Button></>}
      >
        <div className="grid md:grid-cols-2 gap-4">
          <Input label="Company Name" value={form.company} onChange={e => setForm({ ...form, company: e.target.value })} placeholder="e.g. InnovateX Technologies" />
          <Input label="Job Role" value={form.jobRole} onChange={e => setForm({ ...form, jobRole: e.target.value })} placeholder="e.g. Software Engineer Trainee" />
          <Input label="Location" value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} />
          <Input label="Package" value={form.package} onChange={e => setForm({ ...form, package: e.target.value })} placeholder="e.g. ₹8.5 LPA" />
          <Input label="Stipend (if internship)" value={form.stipend} onChange={e => setForm({ ...form, stipend: e.target.value })} placeholder="e.g. ₹25,000/month" />
          <Input label="Vacancies" type="number" value={form.vacancies} onChange={e => setForm({ ...form, vacancies: e.target.value })} />
          <div className="md:col-span-2"><Textarea label="Job Description" rows={2} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Describe the role and responsibilities..." /></div>
          <Input label="Min CGPA" type="number" step="0.1" value={form.minCgpa} onChange={e => setForm({ ...form, minCgpa: e.target.value })} />
          <Input label="Max Arrears" type="number" value={form.maxArrears} onChange={e => setForm({ ...form, maxArrears: e.target.value })} />
          <Input label="Min 10th %" type="number" value={form.minTenth} onChange={e => setForm({ ...form, minTenth: e.target.value })} />
          <Input label="Min 12th %" type="number" value={form.minTwelfth} onChange={e => setForm({ ...form, minTwelfth: e.target.value })} />
          <Input label="Eligible Departments (comma-separated)" value={form.eligibleDepts} onChange={e => setForm({ ...form, eligibleDepts: e.target.value })} />
          <Input label="Batch" value={form.batch} onChange={e => setForm({ ...form, batch: e.target.value })} />
          <Input label="Required Skills (comma-separated)" value={form.skills} onChange={e => setForm({ ...form, skills: e.target.value })} />
          <Input label="Application Deadline" type="date" value={form.deadline} onChange={e => setForm({ ...form, deadline: e.target.value })} />
          <Input label="Drive Date" type="date" value={form.driveDate} onChange={e => setForm({ ...form, driveDate: e.target.value })} />
          <Input label="Time" value={form.time} onChange={e => setForm({ ...form, time: e.target.value })} />
          <Input label="Venue" value={form.venue} onChange={e => setForm({ ...form, venue: e.target.value })} />
          <Input label="Selection Process (comma-separated)" value={form.process} onChange={e => setForm({ ...form, process: e.target.value })} />
          <Input label="HR Contact" value={form.hrContact} onChange={e => setForm({ ...form, hrContact: e.target.value })} />
        </div>
        <p className="text-xs text-gray-400 mt-4">When published, the system automatically checks all students against eligibility criteria (CGPA, arrears, marks, departments) and generates eligible/not-eligible lists.</p>
      </Modal>

      {/* View drive modal */}
      <Modal open={!!viewDrive} onClose={() => setViewDrive(null)} title={viewDrive?.company || ''} size="xl"
        footer={<Button variant="primary" onClick={() => setViewDrive(null)}>Close</Button>}
      >
        {viewDrive && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-14 h-14 rounded-xl flex items-center justify-center text-white font-bold text-lg" style={{ backgroundColor: viewDrive.logoColor }}>{viewDrive.company.slice(0, 2).toUpperCase()}</div>
              <div><h3 className="font-display text-xl font-bold text-navy-900">{viewDrive.company}</h3><p className="text-sm text-gray-500">{viewDrive.jobRole} · {viewDrive.package}</p></div>
            </div>
            <p className="text-sm text-gray-600">{viewDrive.description}</p>
            <div className="grid md:grid-cols-3 gap-3">
              {[['Location', viewDrive.location], ['Vacancies', viewDrive.vacancies], ['Drive Date', viewDrive.driveDate], ['Time', viewDrive.time], ['Venue', viewDrive.venue], ['Deadline', viewDrive.deadline], ['Min CGPA', viewDrive.minCgpa], ['Max Arrears', viewDrive.maxArrears], ['Batch', viewDrive.batch]].map(([l, v]) => (
                <Card key={l} className="p-3"><p className="text-xs text-gray-500">{l}</p><p className="font-medium text-navy-900 text-sm">{v}</p></Card>
              ))}
            </div>
            <div>
              <h4 className="font-display font-bold text-navy-900 mb-2">Eligibility Criteria</h4>
              <div className="flex flex-wrap gap-2">{viewDrive.eligibleDepts.map(d => <Badge key={d} variant="navy">{d}</Badge>)}{viewDrive.skills.map(s => <Badge key={s} variant="info">{s}</Badge>)}</div>
            </div>
            <div>
              <h4 className="font-display font-bold text-navy-900 mb-2">Selection Process</h4>
              <div className="flex items-center gap-2 flex-wrap">{viewDrive.process.map((p, i) => <span key={i} className="flex items-center gap-2"><Badge variant="gold">{i + 1}. {p}</Badge>{i < viewDrive.process.length - 1 && <span className="text-gray-300">→</span>}</span>)}</div>
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              <Card className="p-4">
                <h4 className="font-display font-bold text-success-600 mb-2">Eligible Students ({viewDrive.eligibleStudents.length})</h4>
                <div className="max-h-40 overflow-y-auto space-y-1">
                  {viewDrive.eligibleStudents.slice(0, 20).map(r => <p key={r} className="text-xs text-navy-700">{r}</p>)}
                  {viewDrive.eligibleStudents.length > 20 && <p className="text-xs text-gray-400">...and {viewDrive.eligibleStudents.length - 20} more</p>}
                </div>
              </Card>
              <Card className="p-4">
                <h4 className="font-display font-bold text-error-600 mb-2">Not Eligible ({viewDrive.notEligibleStudents.length})</h4>
                <div className="max-h-40 overflow-y-auto space-y-1">
                  {viewDrive.notEligibleStudents.slice(0, 15).map(n => <div key={n.regNo}><p className="text-xs font-medium text-navy-700">{n.regNo} — {n.name}</p><p className="text-[10px] text-gray-400">{n.reason}</p></div>)}
                  {viewDrive.notEligibleStudents.length > 15 && <p className="text-xs text-gray-400">...and {viewDrive.notEligibleStudents.length - 15} more</p>}
                </div>
              </Card>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
