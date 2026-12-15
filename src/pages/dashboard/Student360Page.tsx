import { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  UserSearch, Search, GraduationCap, Award, Calendar, AlertCircle,
  DollarSign, BookOpen, BedDouble, Bus, Briefcase, Trophy, Users2,
  FileClock, QrCode, TrendingUp, MapPin, Activity, FlaskConical,
  CheckCircle2,
} from 'lucide-react';
import { db, staticData } from '@/lib/store';
import { Card, Badge, Button, Input, Select, StatCard, SectionHeader, Avatar, ProgressBar, EmptyState, DataTable } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { ResultsChart } from '@/components/charts';
import { StudentPredictionPanel } from '@/pages/dashboard/IntelligencePages';
import { formatDate, formatDateTime, formatTime } from '@/lib/crypto';
import type { Student } from '@/types';

const TABS = [
  'Overview', 'AI Predictions', 'Personal', 'Academics', 'Attendance', 'Marks', 'Results', 'Arrears',
  'Fees', 'Library', 'Hostel', 'Transport', 'Placement', 'Internships', 'Projects',
  'Certifications', 'Achievements', 'Sports', 'Clubs', 'Events', 'Leave',
  'Mentoring', 'Documents', 'Smart Scan History', 'Timeline',
];

const STUDENT_TABS = [
  'Overview', 'AI Predictions', 'Personal', 'Academics', 'Attendance', 'Marks', 'Results',
  'Timetable', 'Assignments', 'Examinations', 'Fees', 'Leave', 'Notifications', 'Achievements',
];

export function Student360Page() {
  const [params, setParams] = useSearchParams();
  const { user } = useAuth();
  const { show } = useToast();
  const studentRegNo = user?.role === 'student' ? user.linkedStudentRegNo || null : null;
  const regParam = !studentRegNo ? params.get('reg') : null;
  const [searchInput, setSearchInput] = useState(regParam || '');
  const [selectedReg, setSelectedReg] = useState<string | null>(studentRegNo || regParam);
  const [activeTab, setActiveTab] = useState('Overview');

  useEffect(() => {
    if (!studentRegNo && regParam && regParam !== selectedReg) {
      setSelectedReg(regParam);
      setSearchInput(regParam);
    }
  }, [regParam, studentRegNo, selectedReg]);

  const students = db.getStudents();
  const student = useMemo(() => students.find(s => s.registerNo === selectedReg), [students, selectedReg]);

  const handleSearch = () => {
    if (studentRegNo) return;
    if (!searchInput.trim()) return;
    const found = students.find(s => s.registerNo.toLowerCase() === searchInput.trim().toLowerCase());
    if (found) {
      setSelectedReg(found.registerNo);
      setParams({ reg: found.registerNo });
      db.addAuditLog({ user: user?.username || '', role: user?.role || 'admin', action: 'Student 360 Viewed', module: 'Student 360', target: found.registerNo });
      show('success', `Loaded 360° profile for ${found.name}`);
    } else {
      show('error', `No student found with Register Number: ${searchInput}`);
    }
  };

  const suggestions = searchInput.trim().length > 0
    ? students.filter(s => s.registerNo.toLowerCase().includes(searchInput.toLowerCase()) || s.name.toLowerCase().includes(searchInput.toLowerCase())).slice(0, 6)
    : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-navy-900 flex items-center gap-2"><UserSearch className="w-6 h-6 text-royal-600" /> Student 360° Search</h1>
        <p className="text-sm text-gray-500 mt-1">Enter a student's Register Number to view their complete authorized college history.</p>
      </div>

      {!studentRegNo && <Card className="p-6">
        <div className="flex gap-3 flex-wrap">
          <div className="flex-1 min-w-[250px] relative">
            <Input
              placeholder="Enter Register Number (e.g. TSAMS23CSE001)"
              value={searchInput}
              onChange={e => setSearchInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSearch()}
            />
            {suggestions.length > 0 && (
              <div className="absolute top-full mt-1 left-0 right-0 bg-white rounded-xl shadow-lg border border-gray-100 z-20 max-h-60 overflow-y-auto">
                {suggestions.map(s => (
                  <button key={s.registerNo} onClick={() => { setSearchInput(s.registerNo); setSelectedReg(s.registerNo); setParams({ reg: s.registerNo }); }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50 border-b border-gray-50 last:border-0 text-left">
                    <Avatar name={s.name} color={s.photoColor} size="sm" />
                    <div><p className="text-sm font-medium text-navy-900">{s.name}</p><p className="text-xs text-gray-500">{s.registerNo} · {s.departmentCode}</p></div>
                  </button>
                ))}
              </div>
            )}
          </div>
          <Button variant="primary" icon={<Search className="w-4 h-4" />} onClick={handleSearch}>View Complete Student History</Button>
        </div>
        {!studentRegNo && <p className="text-xs text-gray-400 mt-3">Try: <button onClick={() => { setSearchInput('TSAMS23CSE001'); setSelectedReg('TSAMS23CSE001'); setParams({ reg: 'TSAMS23CSE001' }); }} className="text-royal-600 hover:underline font-medium">TSAMS23CSE001</button> (Arjun Kumar — demo student)</p>}
      </Card>}

      {student ? (
        <Student360Profile student={student} activeTab={activeTab} setActiveTab={setActiveTab} tabs={studentRegNo ? STUDENT_TABS : undefined} />
      ) : (
        <Card className="p-12">
          <EmptyState icon={<UserSearch className="w-6 h-6" />} title="No Student Selected" message="Search for a student by Register Number to view their complete 360° profile." />
        </Card>
      )}
    </div>
  );
}

export function Student360Profile({ student, activeTab, setActiveTab, tabs = TABS }: { student: Student; activeTab: string; setActiveTab: (t: string) => void; tabs?: string[] }) {
  const scanEvents = db.getScanEvents().filter(e => e.studentRegNo === student.registerNo);
  const bookIssues = db.getBookIssues().filter(i => i.studentRegNo === student.registerNo);
  const leaveRequests = db.getLeaveRequests().filter(l => l.requesterRegNo === student.registerNo);
  const certificates = db.getCertificates().filter(c => c.studentRegNo === student.registerNo);

  const gpaData = student.semesterResults.map(r => ({ semester: `S${r.semester}`, gpa: r.gpa }));
  const readiness = student.readinessScore;
  const totalReadiness = readiness ? readiness.academics + readiness.technical + readiness.aptitude + readiness.communication + readiness.projects + readiness.internships + readiness.training : 0;

  const timeline = [
    { year: '2023', event: 'Admission', icon: GraduationCap, desc: `Joined ${student.departmentName}` },
    { year: '2023', event: 'Joined Coding Club', icon: Users2, desc: 'Became active member' },
    { year: '2024', event: 'First Internship', icon: Briefcase, desc: student.internships[0]?.company || 'Internship completed' },
    { year: '2024', event: 'Symposium Winner', icon: Trophy, desc: 'Best Paper Presentation' },
    { year: '2025', event: 'Certification Completed', icon: Award, desc: student.certifications[0]?.name || 'Professional certification' },
    { year: '2025', event: 'National Hackathon', icon: Trophy, desc: '1st prize at Smart India Hackathon' },
    { year: '2026', event: 'Placement Drive', icon: Briefcase, desc: student.placementCompany || 'Placement process' },
    { year: student.placementStatus === 'placed' ? '2026' : '2027', event: student.placementStatus === 'placed' ? 'Offer Received' : 'Graduation', icon: Award, desc: student.placementCompany ? `${student.placementPackage} at ${student.placementCompany}` : 'Expected graduation' },
    { year: '2027', event: 'Graduation', icon: GraduationCap, desc: 'Expected graduation' },
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <Card className="p-6 bg-navy-900 border-navy-800 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-navy-900 via-navy-800 to-royal-900/30" />
        <div className="relative flex items-start gap-5 flex-wrap">
          <Avatar name={student.name} color={student.photoColor} size="xl" />
          <div className="flex-1 min-w-[200px]">
            <h2 className="font-display text-2xl font-bold text-white">{student.name}</h2>
            <p className="text-navy-300 text-sm mt-1">{student.registerNo}</p>
            <div className="flex flex-wrap gap-2 mt-3">
              <Badge variant="info">{student.departmentCode}</Badge>
              <Badge variant="navy" className="bg-navy-700 text-white">Batch {student.batch}</Badge>
              <Badge variant="gold">Year {student.year}</Badge>
              <Badge variant="navy" className="bg-navy-700 text-white">Sem {student.semester}</Badge>
              <Badge variant="navy" className="bg-navy-700 text-white">Sec {student.section}</Badge>
              <Badge variant={student.status === 'active' ? 'success' : 'error'}>{student.status}</Badge>
            </div>
          </div>
        </div>
      </Card>

      {/* Status cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
        <StatCard icon={<Award className="w-5 h-5" />} label="CGPA" value={student.cgpa} color="royal" />
        <StatCard icon={<Calendar className="w-5 h-5" />} label="Attendance" value={`${student.attendance}%`} color={student.attendance >= 75 ? 'success' : 'error'} />
        <StatCard icon={<AlertCircle className="w-5 h-5" />} label="Arrears" value={student.arrearCount} color={student.arrearCount === 0 ? 'success' : 'error'} />
        <StatCard icon={<DollarSign className="w-5 h-5" />} label="Fee Status" value="Paid" color="success" />
        <StatCard icon={<Briefcase className="w-5 h-5" />} label="Placement" value={student.placementStatus === 'placed' ? 'Placed' : 'N/A'} color="gold" />
        <StatCard icon={<BookOpen className="w-5 h-5" />} label="Library" value="Active" color="navy" />
        <StatCard icon={<BedDouble className="w-5 h-5" />} label="Hostel" value={student.hostelBlock || 'N/A'} color="royal" />
      </div>

      {/* Tabs */}
      <Card className="p-1 overflow-x-auto">
        <div className="flex gap-1 min-w-max">
          {tabs.map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-3 py-2 text-xs font-medium rounded-lg whitespace-nowrap transition ${activeTab === tab ? 'bg-royal-600 text-white' : 'text-navy-600 hover:bg-gray-100'}`}
            >
              {tab}
            </button>
          ))}
        </div>
      </Card>

      {/* Tab content */}
      <Card className="p-6">
        {activeTab === 'Overview' && (
          <div className="space-y-6">
            <div className="grid lg:grid-cols-2 gap-5">
              <div>
                <h3 className="font-display font-bold text-navy-900 mb-3">Academic Progress</h3>
                <div style={{ height: 220 }}><ResultsChart data={gpaData} /></div>
              </div>
              <div>
                <h3 className="font-display font-bold text-navy-900 mb-3">Placement Readiness Score</h3>
                {readiness && (
                  <div className="space-y-3">
                    <div className="text-center p-4 bg-royal-50 rounded-xl">
                      <p className="text-3xl font-bold text-royal-600 font-display">{totalReadiness}<span className="text-lg text-gray-400">/100</span></p>
                      <Badge variant={totalReadiness >= 70 ? 'success' : totalReadiness >= 50 ? 'warning' : 'error'} className="mt-2">{totalReadiness >= 70 ? 'PLACEMENT READY' : totalReadiness >= 50 ? 'NEEDS IMPROVEMENT' : 'NOT READY'}</Badge>
                    </div>
                    <ProgressBar value={readiness.academics} max={30} color="royal" label="Academics" />
                    <ProgressBar value={readiness.technical} max={20} color="navy" label="Technical Skills" />
                    <ProgressBar value={readiness.aptitude} max={15} color="gold" label="Aptitude" />
                    <ProgressBar value={readiness.communication} max={15} color="success" label="Communication" />
                    <ProgressBar value={readiness.projects} max={10} color="warning" label="Projects" />
                    <ProgressBar value={readiness.internships} max={5} color="royal" label="Internships" />
                    <ProgressBar value={readiness.training} max={5} color="navy" label="Training" />
                  </div>
                )}
              </div>
            </div>
            <div>
              <h3 className="font-display font-bold text-navy-900 mb-3">Today's Status</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                {[{ l: 'Campus', v: 'INSIDE', b: 'success' }, { l: 'Classes', v: '5/6', b: 'info' }, { l: 'Bus', v: 'Completed', b: 'success' }, { l: 'Library', v: 'Visited', b: 'info' }, { l: 'Hostel', v: 'Checked In', b: 'success' }, { l: 'Mess', v: 'Dinner Done', b: 'success' }, { l: 'Placement', v: student.placementStatus === 'placed' ? 'Placed' : 'N/A', b: 'gold' }, { l: 'Last Scan', v: '08:03 PM', b: 'navy' }].map(s => (
                  <div key={s.l} className="p-3 rounded-xl bg-gray-50"><p className="text-xs text-gray-500">{s.l}</p><Badge variant={s.b as any} className="mt-1">{s.v}</Badge></div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'Personal' && (
          <div className="grid md:grid-cols-2 gap-4 text-sm">
            {[
              ['Full Name', student.name], ['Register Number', student.registerNo], ['Department', student.departmentName],
              ['Batch', student.batch], ['Date of Birth', formatDate(student.dob)], ['Gender', student.gender],
              ['Blood Group', student.bloodGroup], ['Email', student.email], ['Phone', student.phone],
              ['Address', student.address], ['Parent/Guardian', student.parentName], ['Parent Phone', student.parentPhone],
              ['Guardian Relation', student.guardianRelation], ['10th Marks', `${student.tenthMarks}%`], ['12th Marks', `${student.twelfthMarks}%`],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between py-2 border-b border-gray-50"><span className="text-gray-500">{label}</span><span className="font-medium text-navy-900 text-right">{value}</span></div>
            ))}
          </div>
        )}

        {activeTab === 'Academics' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <StatCard icon={<Award className="w-5 h-5" />} label="CGPA" value={student.cgpa} color="royal" />
              <StatCard icon={<TrendingUp className="w-5 h-5" />} label="Current Semester" value={student.semester} color="navy" />
              <StatCard icon={<BookOpen className="w-5 h-5" />} label="Completed Credits" value={student.semesterResults.reduce((a, r) => a + r.credits, 0)} color="gold" />
              <StatCard icon={<AlertCircle className="w-5 h-5" />} label="Active Arrears" value={student.arrearCount} color="error" />
            </div>
            <div style={{ height: 250 }}><ResultsChart data={gpaData} /></div>
          </div>
        )}

        {activeTab === 'Attendance' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <StatCard icon={<Calendar className="w-5 h-5" />} label="Overall" value={`${student.attendance}%`} color={student.attendance >= 75 ? 'success' : 'error'} />
              <StatCard icon={<Calendar className="w-5 h-5" />} label="This Month" value="89%" color="royal" />
              <StatCard icon={<Calendar className="w-5 h-5" />} label="This Week" value="92%" color="navy" />
              <StatCard icon={<Calendar className="w-5 h-5" />} label="Today" value="5/6" color="gold" />
            </div>
            <SectionHeader title="Subject-wise Attendance" />
            <div className="space-y-2">
              {staticData.SUBJECTS.filter(s => s.departmentCode === student.departmentCode).slice(0, 6).map((subj, i) => (
                <div key={subj.code} className="flex items-center justify-between py-2">
                  <span className="text-sm text-navy-900">{subj.name}</span>
                  <div className="flex items-center gap-3 w-40"><ProgressBar value={75 + ((i * 7) % 20)} color={75 + ((i * 7) % 20) >= 75 ? 'success' : 'warning'} /></div>
                  <span className="text-sm font-medium text-navy-900 w-12 text-right">{75 + ((i * 7) % 20)}%</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'Marks' && (
          <div className="space-y-4">
            {student.semesterResults.map(sem => (
              <div key={sem.semester}>
                <h3 className="font-display font-bold text-navy-900 mb-2">Semester {sem.semester}</h3>
                <DataTable
                  columns={[
                    { key: 'name', label: 'Subject' },
                    { key: 'internal', label: 'Internal' },
                    { key: 'external', label: 'External' },
                    { key: 'total', label: 'Total' },
                    { key: 'grade', label: 'Grade' },
                    { key: 'result', label: 'Result', render: (r: any) => <Badge variant={r.result === 'PASS' ? 'success' : 'error'}>{r.result}</Badge> },
                  ]}
                  data={sem.subjects}
                />
              </div>
            ))}
          </div>
        )}

        {activeTab === 'Results' && (
          <div className="space-y-4">
            <div style={{ height: 250 }}><ResultsChart data={gpaData} /></div>
            <DataTable
              columns={[
                { key: 'semester', label: 'Semester', render: (r: any) => `Semester ${r.semester}` },
                { key: 'gpa', label: 'GPA' },
                { key: 'credits', label: 'Credits' },
                { key: 'result', label: 'Result', render: (r: any) => <Badge variant={r.result === 'PASS' ? 'success' : 'error'}>{r.result}</Badge> },
              ]}
              data={student.semesterResults}
            />
          </div>
        )}

        {activeTab === 'Arrears' && (
          <div>
            {student.arrearCount === 0 ? (
              <EmptyState icon={<CheckCircle2 className="w-6 h-6" />} title="No Arrears" message="This student has no active arrears. All subjects cleared." />
            ) : (
              <div className="space-y-2">
                {student.semesterResults.flatMap(r => r.subjects.filter(s => s.result === 'FAIL').map(s => ({ ...s, sem: r.semester }))).map((a, i) => (
                  <div key={i} className="flex items-center justify-between p-3 rounded-xl bg-red-50">
                    <div><p className="text-sm font-medium text-navy-900">{a.name}</p><p className="text-xs text-gray-500">Semester {a.sem}</p></div>
                    <Badge variant="error">Arrear</Badge>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'Fees' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {[{ l: 'Tuition', t: 45000, p: 45000 }, { l: 'Exam', t: 5000, p: 5000 }, { l: 'Library', t: 2000, p: 2000 }, { l: 'Lab', t: 8000, p: 8000 }, { l: 'Hostel', t: 35000, p: 35000 }, { l: 'Transport', t: 15000, p: 15000 }].map(f => (
                <Card key={f.l} className="p-4">
                  <p className="text-sm text-gray-500">{f.l} Fee</p>
                  <p className="font-bold text-navy-900">₹{f.t.toLocaleString()}</p>
                  <Badge variant={f.p >= f.t ? 'success' : 'error'} className="mt-2">{f.p >= f.t ? 'Paid' : 'Pending'}</Badge>
                </Card>
              ))}
            </div>
            <Card className="p-4 bg-navy-50">
              <div className="flex justify-between items-center"><span className="font-bold text-navy-900">Total Fees</span><span className="font-bold text-navy-900">₹1,10,000</span></div>
              <div className="flex justify-between items-center mt-1"><span className="text-sm text-gray-500">Total Paid</span><span className="text-sm text-success-600 font-medium">₹1,10,000</span></div>
              <div className="flex justify-between items-center mt-1"><span className="text-sm text-gray-500">Pending</span><span className="text-sm text-error-600 font-medium">₹0</span></div>
            </Card>
          </div>
        )}

        {activeTab === 'Library' && (
          <div className="space-y-4">
            <DataTable
              columns={[
                { key: 'bookTitle', label: 'Book' },
                { key: 'issueDate', label: 'Issue Date' },
                { key: 'dueDate', label: 'Due Date' },
                { key: 'returnDate', label: 'Return Date', render: (r: any) => r.returnDate || <Badge variant="warning">Pending</Badge> },
                { key: 'fine', label: 'Fine', render: (r: any) => `₹${r.fine}` },
                { key: 'status', label: 'Status', render: (r: any) => <Badge variant={r.status === 'returned' ? 'success' : r.status === 'overdue' ? 'error' : 'warning'}>{r.status}</Badge> },
              ]}
              data={bookIssues}
              emptyMessage="No library issues"
            />
          </div>
        )}

        {activeTab === 'Hostel' && (
          <div className="grid md:grid-cols-2 gap-4">
            <Card className="p-4"><p className="text-sm text-gray-500">Hostel Block</p><p className="font-bold text-navy-900">{student.hostelBlock || 'N/A'}</p></Card>
            <Card className="p-4"><p className="text-sm text-gray-500">Room Number</p><p className="font-bold text-navy-900">{student.hostelRoom || 'N/A'}</p></Card>
            <Card className="p-4"><p className="text-sm text-gray-500">Status</p><Badge variant="success">Checked In</Badge></Card>
            <Card className="p-4"><p className="text-sm text-gray-500">Mess Status</p><Badge variant="success">Eligible</Badge></Card>
          </div>
        )}

        {activeTab === 'Transport' && (
          <div className="grid md:grid-cols-3 gap-4">
            <Card className="p-4"><p className="text-sm text-gray-500">Bus Number</p><p className="font-bold text-navy-900">{student.busNo || 'N/A'}</p></Card>
            <Card className="p-4"><p className="text-sm text-gray-500">Route</p><p className="font-bold text-navy-900">{student.busRoute || 'N/A'}</p></Card>
            <Card className="p-4"><p className="text-sm text-gray-500">Pickup Stop</p><p className="font-bold text-navy-900">{student.busStop || 'N/A'}</p></Card>
          </div>
        )}

        {activeTab === 'Placement' && (
          <div className="space-y-4">
            <div className="grid md:grid-cols-3 gap-4">
              <StatCard icon={<Briefcase className="w-5 h-5" />} label="Status" value={student.placementStatus === 'placed' ? 'Placed' : 'In Process'} color="gold" />
              <StatCard icon={<Award className="w-5 h-5" />} label="Company" value={student.placementCompany || 'N/A'} color="royal" />
              <StatCard icon={<TrendingUp className="w-5 h-5" />} label="Package" value={student.placementPackage || 'N/A'} color="success" />
            </div>
            <Card className="p-4">
              <h3 className="font-display font-bold text-navy-900 mb-3">Placement Readiness Score</h3>
              {readiness && (
                <div className="space-y-2">
                  <div className="flex justify-between items-center p-3 bg-royal-50 rounded-xl">
                    <span className="font-bold text-royal-700">Total Score</span>
                    <span className="font-bold text-royal-700 text-xl">{totalReadiness}/100</span>
                  </div>
                  <ProgressBar value={readiness.academics} max={30} color="royal" label={`Academics: ${readiness.academics}/30`} />
                  <ProgressBar value={readiness.technical} max={20} color="navy" label={`Technical Skills: ${readiness.technical}/20`} />
                  <ProgressBar value={readiness.aptitude} max={15} color="gold" label={`Aptitude: ${readiness.aptitude}/15`} />
                  <ProgressBar value={readiness.communication} max={15} color="success" label={`Communication: ${readiness.communication}/15`} />
                  <ProgressBar value={readiness.projects} max={10} color="warning" label={`Projects: ${readiness.projects}/10`} />
                  <ProgressBar value={readiness.internships} max={5} color="royal" label={`Internships: ${readiness.internships}/5`} />
                  <ProgressBar value={readiness.training} max={5} color="navy" label={`Training: ${readiness.training}/5`} />
                </div>
              )}
            </Card>
          </div>
        )}

        {activeTab === 'Internships' && (
          <div className="space-y-3">
            {student.internships.map((i, idx) => (
              <Card key={idx} className="p-4"><div className="flex items-start justify-between"><div><p className="font-bold text-navy-900">{i.company}</p><p className="text-sm text-gray-500">{i.role}</p><p className="text-xs text-gray-400 mt-1">Duration: {i.duration} · Stipend: {i.stipend}</p></div><Badge variant="success">Completed</Badge></div></Card>
            ))}
          </div>
        )}

        {activeTab === 'Projects' && (
          <div className="space-y-3">
            {student.projects.map((p, idx) => (
              <Card key={idx} className="p-4"><p className="font-bold text-navy-900">{p.title}</p><p className="text-sm text-gray-600 mt-1">{p.description}</p><p className="text-xs text-gray-400 mt-2">Duration: {p.duration}</p></Card>
            ))}
          </div>
        )}

        {activeTab === 'Certifications' && (
          <div className="space-y-3">
            {student.certifications.map((c, idx) => (
              <Card key={idx} className="p-4 flex items-start justify-between">
                <div><p className="font-bold text-navy-900">{c.name}</p><p className="text-sm text-gray-500">{c.issuer}</p><p className="text-xs text-gray-400 mt-1">Issued: {formatDate(c.date)}</p></div>
                <Badge variant="success">Completed</Badge>
              </Card>
            ))}
          </div>
        )}

        {activeTab === 'Achievements' && (
          <div className="space-y-3">
            {student.achievements.map((a, idx) => (
              <Card key={idx} className="p-4 flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-gold-50 flex items-center justify-center"><Trophy className="w-5 h-5 text-gold-600" /></div>
                <div><p className="font-bold text-navy-900">{a.title}</p><p className="text-sm text-gray-600">{a.description}</p><p className="text-xs text-gray-400 mt-1">{formatDate(a.date)}</p></div>
              </Card>
            ))}
          </div>
        )}

        {activeTab === 'Examinations' && (
          <div className="space-y-3">
            {student.semesterResults.map(semester => (
              <div key={semester.semester} className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-gray-50">
                <div><p className="font-medium text-navy-900">Semester {semester.semester} Examination</p><p className="text-xs text-gray-500">GPA {semester.gpa} · {semester.credits} credits</p></div>
                <Badge variant={semester.result === 'PASS' ? 'success' : 'error'}>{semester.result}</Badge>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'Assignments' && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              <StatCard icon={<CheckCircle2 className="w-5 h-5" />} label="Assignment Status" value={student.arrearCount === 0 ? 'On Track' : 'Review Required'} color={student.arrearCount === 0 ? 'success' : 'warning'} />
              <StatCard icon={<BookOpen className="w-5 h-5" />} label="Current Semester" value={student.semester} color="royal" />
              <StatCard icon={<AlertCircle className="w-5 h-5" />} label="Active Arrears" value={student.arrearCount} color={student.arrearCount === 0 ? 'success' : 'error'} />
            </div>
          </div>
        )}

        {activeTab === 'Sports' && <EmptyState icon={<Trophy className="w-6 h-6" />} title="Sports Participation" message="Gold medal in inter-college cricket tournament 2025." />}

        {activeTab === 'Clubs' && (
          <div className="space-y-2">
            {staticData.CLUBS.slice(0, 3).map(c => (
              <Card key={c.id} className="p-3 flex items-center justify-between"><div><p className="font-medium text-navy-900 text-sm">{c.name}</p><p className="text-xs text-gray-500">{c.category}</p></div><Badge variant="success">Member</Badge></Card>
            ))}
          </div>
        )}

        {activeTab === 'Events' && (
          <div className="space-y-2">
            {staticData.EVENTS.slice(0, 4).map(e => (
              <Card key={e.id} className="p-3 flex items-center justify-between"><div><p className="font-medium text-navy-900 text-sm">{e.title}</p><p className="text-xs text-gray-500">{e.date}</p></div><Badge variant="info">Registered</Badge></Card>
            ))}
          </div>
        )}

        {activeTab === 'Leave' && (
          <DataTable
            columns={[
              { key: 'from', label: 'From' }, { key: 'to', label: 'To' }, { key: 'reason', label: 'Reason' },
              { key: 'status', label: 'Status', render: (r: any) => <Badge variant={r.status === 'approved' ? 'success' : r.status === 'rejected' ? 'error' : 'warning'}>{r.status}</Badge> },
            ]}
            data={leaveRequests}
            emptyMessage="No leave requests"
          />
        )}
        {activeTab === 'Timetable' && (
          <Card className="p-6">
            <SectionHeader title="Weekly Timetable" subtitle={`${student.departmentCode} - Semester ${student.semester}`} />
            <EmptyState icon={<Calendar className="w-6 h-6" />} title="Current Timetable" message="Your department timetable is available from the academic office." />
          </Card>
        )}
        {activeTab === 'Notifications' && (
          <Card className="p-6">
            <SectionHeader title="Notifications" subtitle="Recent academic and campus updates" />
            <div className="space-y-3">
              {db.getNotifications().map(notification => (
                <div key={notification.id} className="rounded-xl border border-gray-100 px-4 py-3">
                  <p className="font-semibold text-navy-900">{notification.title}</p>
                  <p className="text-sm text-gray-500 mt-1">{notification.message}</p>
                </div>
              ))}
            </div>
          </Card>
        )}

        {activeTab === 'Mentoring' && (
          <div className="grid md:grid-cols-2 gap-4">
            <Card className="p-4"><p className="text-sm text-gray-500">Mentor</p><p className="font-bold text-navy-900">Dr. R. Senthil Kumar</p></Card>
            <Card className="p-4"><p className="text-sm text-gray-500">Last Meeting</p><p className="font-bold text-navy-900">Aug 02, 2026</p></Card>
          </div>
        )}

        {activeTab === 'Documents' && (
          <div className="space-y-2">
            {['10th Marksheet', '12th Marksheet', 'Transfer Certificate', 'Aadhaar Card', 'Passport Photo', 'Community Certificate'].map(d => (
              <Card key={d} className="p-3 flex items-center justify-between"><span className="text-sm font-medium text-navy-900">{d}</span><Badge variant="success">Verified</Badge></Card>
            ))}
          </div>
        )}

        {activeTab === 'Smart Scan History' && (
          <div className="space-y-3">
            <div className="flex gap-2 flex-wrap mb-3">
              {['Today', 'Week', 'Month', 'All'].map(f => <Badge key={f} variant="info">{f}</Badge>)}
            </div>
            <div className="relative pl-6 border-l-2 border-gray-100 space-y-3">
              {scanEvents.map(s => (
                <div key={s.id} className="relative">
                  <div className="absolute -left-[31px] w-3 h-3 rounded-full bg-royal-500 border-2 border-white" />
                  <div className="flex items-center justify-between p-3 rounded-xl bg-gray-50">
                    <div><p className="text-sm font-medium text-navy-900">{s.module} — {s.action}</p><p className="text-xs text-gray-500">{s.location}{s.details ? ` · ${s.details}` : ''}</p></div>
                    <div className="text-right"><p className="text-xs text-gray-500">{formatTime(s.timestamp)}</p><Badge variant={s.status === 'success' ? 'success' : 'error'} className="mt-1">{s.status}</Badge></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'AI Predictions' && (
          <StudentPredictionPanel registerNo={student.registerNo} />
        )}

        {activeTab === 'Timeline' && (
          <div className="relative pl-8 border-l-2 border-royal-100 space-y-6">
            {timeline.map((t, i) => (
              <div key={i} className="relative animate-fade-up">
                <div className="absolute -left-[37px] w-5 h-5 rounded-full bg-royal-500 border-4 border-white flex items-center justify-center">
                  <t.icon className="w-2.5 h-2.5 text-white" />
                </div>
                <Card className="p-4">
                  <div className="flex items-center justify-between">
                    <p className="font-bold text-navy-900">{t.event}</p>
                    <Badge variant="navy">{t.year}</Badge>
                  </div>
                  <p className="text-sm text-gray-500 mt-1">{t.desc}</p>
                </Card>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
