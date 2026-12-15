import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users, GraduationCap, Building2, BookOpen, Award, Calendar, DollarSign,
  BedDouble, Bus, Briefcase, TrendingUp, AlertCircle, CheckCircle2,
  UserSearch, QrCode, FileClock, Activity, ShieldCheck, Search, X, Clock,
} from 'lucide-react';
import { EXEC_ROLES, useAuth } from '@/context/AuthContext';
import { db } from '@/lib/store';
import { Avatar, Card, StatCard, Badge, SectionHeader, Button, Input, Select, ProgressBar, EmptyState, DashboardSkeleton } from '@/components/ui';
import {
  ChartCard, DepartmentStrengthChart, AttendanceTrendChart, FeeCollectionChart,
  HostelOccupancyChart, ResultsChart, DepartmentComparisonChart, CgpaDistributionChart,
} from '@/components/charts';

function formatInrCompact(val: number): string {
  if (val >= 10000000) return `₹${(val / 10000000).toFixed(2)}Cr`;
  if (val >= 100000) return `₹${(val / 100000).toFixed(1)}L`;
  return `₹${val.toLocaleString('en-IN')}`;
}

export function DashboardPage() {
  const { user } = useAuth();
  const [deptFilter, setDeptFilter] = useState('');
  const [reloadTick, setReloadTick] = useState(0);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const isExec = Boolean(user && EXEC_ROLES.includes(user.role));

  useEffect(() => {
    if (!user) return;
    let active = true;
    setLoading(true);
    setError('');
    db.analytics.getDashboard(isExec && deptFilter ? deptFilter : undefined)
      .then(res => { if (active) setData(res); })
      .catch(err => { if (active) setError(err?.message || 'Unable to load live dashboard analytics.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [user, deptFilter, isExec, reloadTick]);

  if (!user) return null;
  if (loading && !data) {
    return <DashboardSkeleton />;
  }
  if (error || !data) {
    return (
      <Card className="p-8">
        <EmptyState
          icon={<AlertCircle className="w-6 h-6" />}
          title="Dashboard Unavailable"
          message={error || 'No dashboard data available.'}
          action={<Button variant="primary" onClick={() => setReloadTick(t => t + 1)}>Retry</Button>}
        />
      </Card>
    );
  }

  if (user.role === 'student') return <StudentHome data={data} />;
  if (user.role === 'parent') return <ParentHome data={data} />;
  if (user.role === 'faculty' || user.role === 'class_advisor') return <FacultyHome data={data} />;
  if (user.role === 'librarian') return <LibrarianHome data={data} />;
  if (user.role === 'hostel_warden') return <WardenHome data={data} />;
  if (user.role === 'transport_manager') return <TransportHome data={data} />;
  if (['hr_placement', 'hr_manager', 'placement_coordinator'].includes(user.role)) return <PlacementHome data={data} />;
  if (user.role === 'accountant') return <AccountantHome data={data} />;
  if (user.role === 'security') return <SecurityHome data={data} />;

  return <ExecutiveAndHodHome data={data} isExec={isExec} deptFilter={deptFilter} setDeptFilter={setDeptFilter} />;
}

function ExecutiveAndHodHome({
  data,
  isExec,
  deptFilter,
  setDeptFilter,
}: {
  data: any;
  isExec: boolean;
  deptFilter: string;
  setDeptFilter: (val: string) => void;
}) {
  const { user } = useAuth();
  const acad = data.academicSummary || {};
  const att = data.attendanceSummary || {};
  const fee = data.feeSummary || {};
  const wl = data.workloadSummary || {};
  const co = data.coSummary || {};

  const deptStrength = (data.byDepartment || []).map((d: any) => ({
    name: d.departmentCode,
    students: d.studentCount,
    faculty: d.facultyCount,
  }));

  const feeChartData = (data.feeByDepartment || []).map((f: any) => ({
    month: f.departmentCode,
    collected: f.collected,
    pending: f.pending,
  }));

  const attSessionTrend = (data.sessionTrend || [])
    .filter((t: any) => t.presentRatePct !== null)
    .map((t: any) => ({ month: t.date, rate: t.presentRatePct }));

  const hostelOccupancyPct = (data.hostelBlocks || []).length
    ? Math.round(
        (data.hostelBlocks.reduce((a: number, b: any) => a + b.occupied, 0) /
          Math.max(1, data.hostelBlocks.reduce((a: number, b: any) => a + b.occupied + b.capacity, 0))) *
          100,
      )
    : 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-navy-900 dark:text-white">Welcome back, {user?.name}</h1>
          <p className="text-sm text-gray-500 dark:text-navy-300">
            Live database analytics · Scope: <span className="font-semibold text-navy-700 dark:text-navy-100">{data.departmentScope}</span> · Threshold: {data.attendanceThresholdPct}%
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {isExec ? (
            <Select value={deptFilter} onChange={e => setDeptFilter(e.target.value)} aria-label="Filter dashboard by department" className="w-48">
              <option value="">All Departments</option>
              {db.getDepartments().map(d => <option key={d.code} value={d.code}>{d.code} — {d.name}</option>)}
            </Select>
          ) : (
            <Badge variant="info">Department Locked: {data.departmentScope}</Badge>
          )}
          <Badge variant="success"><Activity className="w-3 h-3" /> Live Database</Badge>
        </div>
      </div>

      {/* Primary KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <StatCard icon={<Users className="w-5 h-5" />} label="Total Students" value={acad.totalStudents ?? 0} color="royal" />
        <StatCard icon={<GraduationCap className="w-5 h-5" />} label="Faculty" value={data.facultyCount ?? 0} color="navy" />
        <StatCard icon={<Building2 className="w-5 h-5" />} label="Departments" value={data.departmentsCount ?? 0} color="gold" />
        <StatCard icon={<Calendar className="w-5 h-5" />} label="Avg Attendance" value={att.avgAttendancePct !== null && att.avgAttendancePct !== undefined ? `${att.avgAttendancePct}%` : 'N/A'} color="success" />
        <StatCard icon={<Award className="w-5 h-5" />} label="Exam Pass %" value={acad.passPercentage !== null && acad.passPercentage !== undefined ? `${acad.passPercentage}%` : 'N/A'} color="warning" />
        <StatCard icon={<AlertCircle className="w-5 h-5" />} label="Attendance Shortage" value={att.belowThresholdCount ?? 0} color="error" />
      </div>

      {/* Secondary KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={<DollarSign className="w-5 h-5" />} label="Fee Collected" value={formatInrCompact(fee.totalCollected ?? 0)} color="success" />
        <StatCard icon={<AlertCircle className="w-5 h-5" />} label="Fee Pending" value={formatInrCompact(fee.totalPending ?? 0)} color="error" />
        <StatCard icon={<BedDouble className="w-5 h-5" />} label="Hostel Occupancy" value={`${hostelOccupancyPct}%`} color="navy" />
        <StatCard icon={<Award className="w-5 h-5" />} label="Avg CO Attainment" value={co.avgFinalAttainmentPct !== null && co.avgFinalAttainmentPct !== undefined ? `${co.avgFinalAttainmentPct}%` : 'N/A'} color="royal" />
      </div>

      {/* Comparison & Academic Analytics */}
      <div className="grid lg:grid-cols-2 gap-5">
        <ChartCard title="Department Strength" subtitle="Actual student & faculty counts">
          {deptStrength.length ? <DepartmentStrengthChart data={deptStrength} /> : <div className="h-full flex items-center justify-center text-sm text-gray-400">No department data</div>}
        </ChartCard>
        <ChartCard title="Department Attendance & Pass Comparison" subtitle="Computed from student & exam records">
          {(data.byDepartment || []).length ? <DepartmentComparisonChart data={data.byDepartment} /> : <div className="h-full flex items-center justify-center text-sm text-gray-400">No department records</div>}
        </ChartCard>
      </div>

      <div className="grid lg:grid-cols-3 gap-5">
        <ChartCard title="CGPA Distribution" subtitle="Student GPA bands">
          <CgpaDistributionChart data={data.cgpaDistribution || []} />
        </ChartCard>
        <ChartCard title="Fee Collection by Department" subtitle="Collected vs pending (₹)">
          {feeChartData.length ? <FeeCollectionChart data={feeChartData} /> : <div className="h-full flex items-center justify-center text-sm text-gray-400">No fee accounts</div>}
        </ChartCard>
        <ChartCard title="Hostel Occupancy" subtitle="Live block-wise capacity">
          {(data.hostelBlocks || []).length ? <HostelOccupancyChart data={data.hostelBlocks} /> : <div className="h-full flex items-center justify-center text-sm text-gray-400">No hostel blocks</div>}
        </ChartCard>
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        <ChartCard title="Recorded Session Attendance Trend" subtitle={attSessionTrend.length ? 'Live attendance_sessions present rate' : 'No dated sessions logged yet'}>
          {attSessionTrend.length ? (
            <AttendanceTrendChart data={attSessionTrend} />
          ) : (
            <div className="h-full flex items-center justify-center text-sm text-gray-400">Log attendance sessions to populate dated trend chart.</div>
          )}
        </ChartCard>
        <Card className="p-5">
          <SectionHeader
            title={`Attendance Shortage Watchlist (< ${data.attendanceThresholdPct}%)`}
            action={<Link to="/dashboard/reports"><Button size="sm" variant="ghost">Full Reports</Button></Link>}
          />
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {(data.shortageWatchlist || []).length === 0 ? (
              <p className="text-sm text-gray-400 py-6 text-center">No students below {data.attendanceThresholdPct}% threshold.</p>
            ) : data.shortageWatchlist.map((s: any) => (
              <div key={s.registerNo} className="flex items-center justify-between py-2 border-b border-gray-50 dark:border-navy-800 last:border-0">
                <div>
                  <Link to={`/dashboard/student-360?reg=${s.registerNo}`} className="text-sm font-medium text-navy-900 dark:text-white hover:text-royal-600 dark:hover:text-royal-400">{s.name}</Link>
                  <p className="text-xs text-gray-500 dark:text-navy-300">{s.registerNo} · {s.departmentCode} Sem {s.semester}-{s.section}</p>
                </div>
                <Badge variant={s.severity === 'CRITICAL' ? 'error' : 'warning'}>{s.attendancePct}%</Badge>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Recent Scans + Quick Actions + Workload Summary */}
      <div className="grid lg:grid-cols-2 gap-5">
        <Card className="p-5">
          <SectionHeader title="Recent Smart Scans" action={<Link to="/dashboard/scanner"><Button size="sm" variant="ghost">Open Scanner</Button></Link>} />
          <div className="space-y-2">
            {(data.recentScans || []).length === 0 ? (
              <p className="text-sm text-gray-400 py-4 text-center">No scan events recorded.</p>
            ) : data.recentScans.slice(0, 6).map((s: any) => (
              <div key={s.id} className="flex items-center justify-between py-2 border-b border-gray-50 dark:border-navy-800 last:border-0">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-royal-50 dark:bg-royal-950/60 flex items-center justify-center"><QrCode className="w-4 h-4 text-royal-600 dark:text-royal-400" /></div>
                  <div><p className="text-sm font-medium text-navy-900 dark:text-white">{s.studentName}</p><p className="text-xs text-gray-500 dark:text-navy-300">{s.module} · {s.action}</p></div>
                </div>
                <div className="text-right"><Badge variant={s.status === 'success' ? 'success' : 'error'}>{s.status}</Badge><p className="text-xs text-gray-400 dark:text-navy-400 mt-1">{s.timestamp.split('T')[1]?.slice(0, 5)}</p></div>
              </div>
            ))}
          </div>
        </Card>
        <Card className="p-5">
          <SectionHeader title="Quick Actions" subtitle={`Faculty workload overloaded: ${wl.overloadedCount ?? 0}`} />
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'Student 360°', icon: UserSearch, path: '/dashboard/student-360', color: 'bg-royal-50 text-royal-600' },
              { label: 'Smart Scanner', icon: QrCode, path: '/dashboard/scanner', color: 'bg-gold-50 text-gold-600' },
              { label: 'CO Attainment', icon: Award, path: '/dashboard/co-attainment', color: 'bg-navy-100 text-navy-600' },
              { label: 'Reports & Export', icon: TrendingUp, path: '/dashboard/reports', color: 'bg-green-50 text-green-600' },
              { label: 'Predictive ML', icon: Activity, path: '/dashboard/predictions', color: 'bg-amber-50 text-amber-600' },
              { label: 'Audit Logs', icon: FileClock, path: '/dashboard/audit', color: 'bg-red-50 text-red-600' },
            ].map(q => (
              <Link key={q.label} to={q.path}>
                <Card hover className="p-4 flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${q.color}`}><q.icon className="w-5 h-5" /></div>
                  <span className="text-sm font-medium text-navy-900 dark:text-white">{q.label}</span>
                </Card>
              </Link>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

function StudentHome({ data }: { data: any }) {
  const { user } = useAuth();
  const student = db.getStudents().find(s => s.registerNo === user?.linkedStudentRegNo);
  if (!student) return <div className="p-10 text-center text-gray-500">No student profile is linked to this account.</div>;

  const scanEvents = db.getScanEvents().filter(e => e.studentRegNo === student.registerNo);
  const todayStr = new Date().toISOString().slice(0, 10);
  const todayScans = scanEvents.filter(e => e.timestamp.slice(0, 10) === todayStr);
  const notifications = db.getNotifications();
  const gpaData = student.semesterResults.map(r => ({ semester: `Sem ${r.semester}`, gpa: r.gpa }));
  const ts = data.todayStatus || {};
  const attSum = data.attendanceSummary || {};

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-navy-900 dark:text-white">Hello, {student.name}</h1>
          <p className="text-sm text-gray-500 dark:text-navy-300">{student.registerNo} · {student.departmentCode} · Semester {student.semester}</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Link to="/dashboard/student-360"><Button variant="primary" icon={<UserSearch className="w-4 h-4" />}>Student 360°</Button></Link>
          <Link to="/dashboard/student-id"><Button variant="gold" icon={<QrCode className="w-4 h-4" />}>View Smart ID</Button></Link>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={<Award className="w-5 h-5" />} label="CGPA" value={student.cgpa} color="royal" />
        <StatCard icon={<Calendar className="w-5 h-5" />} label="Attendance" value={`${student.attendance}%`} color={student.attendance >= (data.thresholdPct ?? 75) ? 'success' : 'error'} />
        <StatCard icon={<AlertCircle className="w-5 h-5" />} label="Arrears" value={student.arrearCount} color={student.arrearCount === 0 ? 'success' : 'error'} />
        <StatCard icon={<Briefcase className="w-5 h-5" />} label="Placement" value={student.placementStatus === 'placed' ? 'Placed' : student.placementStatus === 'in_process' ? 'In Process' : 'N/A'} color="gold" />
      </div>

      <div className="grid lg:grid-cols-3 gap-5">
        <Card className="p-5">
          <SectionHeader title="Live Account Summary" />
          <div className="space-y-3 text-sm">
            <div className="flex justify-between"><span className="text-gray-500 dark:text-navy-300">Scans Today</span><span className="font-medium text-navy-900 dark:text-white">{ts.scansTodayCount ?? 0}</span></div>
            <div className="flex justify-between"><span className="text-gray-500 dark:text-navy-300">Session Attendance</span><span className="font-medium text-navy-900 dark:text-white">{attSum.sessionsRecorded ? `${attSum.sessionsPresent}/${attSum.sessionsRecorded} present` : 'No sessions logged'}</span></div>
            <div className="flex justify-between"><span className="text-gray-500 dark:text-navy-300">Bus Route</span><Badge variant={ts.busAssigned ? 'info' : 'default'}>{ts.busAssigned || 'Day Scholar / None'}</Badge></div>
            <div className="flex justify-between"><span className="text-gray-500 dark:text-navy-300">Hostel</span><Badge variant={ts.hostelBlock ? 'success' : 'default'}>{ts.hostelBlock || 'Non-Hosteller'}</Badge></div>
            <div className="flex justify-between"><span className="text-gray-500 dark:text-navy-300">Library Visits Today</span><span className="font-medium text-navy-900 dark:text-white">{ts.libraryVisitsToday ?? 0}</span></div>
            <div className="flex justify-between"><span className="text-gray-500 dark:text-navy-300">Books Currently Issued</span><span className="font-medium text-navy-900 dark:text-white">{ts.activeBookIssuesCount ?? 0}</span></div>
            <div className="flex justify-between"><span className="text-gray-500 dark:text-navy-300">Last Smart Scan</span><span className="font-medium text-navy-900 dark:text-white">{ts.latestScan ? `${ts.latestScan.module} (${ts.latestScan.timestamp.slice(11, 16)})` : 'None recorded'}</span></div>
          </div>
        </Card>

        <Card className="p-5 lg:col-span-2">
          <SectionHeader title="Academic Progress" subtitle="GPA across recorded semesters" />
          <div style={{ width: '100%', height: 220 }}>
            {gpaData.length ? <ResultsChart data={gpaData} /> : <div className="h-full flex items-center justify-center text-sm text-gray-400">No semester results recorded.</div>}
          </div>
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        <Card className="p-5">
          <SectionHeader title="Today's Scan History" action={<Link to="/dashboard/scan-history"><Button size="sm" variant="ghost">View All</Button></Link>} />
          <div className="space-y-2">
            {todayScans.length > 0 ? todayScans.map(s => (
              <div key={s.id} className="flex items-center justify-between py-2 border-b border-gray-50 dark:border-navy-800 last:border-0">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-royal-50 dark:bg-royal-950/60 flex items-center justify-center"><QrCode className="w-4 h-4 text-royal-600 dark:text-royal-400" /></div>
                  <div><p className="text-sm font-medium text-navy-900 dark:text-white">{s.module}</p><p className="text-xs text-gray-500 dark:text-navy-300">{s.action}</p></div>
                </div>
                <span className="text-xs text-gray-500 dark:text-navy-300">{s.timestamp.split('T')[1]?.slice(0, 5)}</span>
              </div>
            )) : <p className="text-sm text-gray-400 dark:text-navy-400 py-4 text-center">No scans today.</p>}
          </div>
        </Card>

        <Card className="p-5">
          <SectionHeader title="Notifications" action={<Link to="/dashboard/notifications"><Button size="sm" variant="ghost">View All</Button></Link>} />
          <div className="space-y-2">
            {notifications.length === 0 ? (
              <p className="text-sm text-gray-400 py-4 text-center">No notifications.</p>
            ) : notifications.slice(0, 4).map(n => (
              <div key={n.id} className={`p-3 rounded-xl ${!n.read ? 'bg-royal-50/30 dark:bg-royal-950/30' : ''}`}>
                <p className="text-sm font-medium text-navy-900 dark:text-white">{n.title}</p>
                <p className="text-xs text-gray-500 dark:text-navy-300 mt-0.5">{n.message}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {student.placementStatus === 'placed' && (
        <Card className="p-5 bg-gradient-to-r from-success-500 to-success-600 text-white border-0">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div>
              <p className="text-sm opacity-80">Placement Update</p>
              <p className="font-display text-xl font-bold">Placed at {student.placementCompany}</p>
              <p className="text-sm opacity-80">Package: {student.placementPackage}</p>
            </div>
            <CheckCircle2 className="w-12 h-12 opacity-80" />
          </div>
        </Card>
      )}
    </div>
  );
}

function ParentHome({ data }: { data: any }) {
  const { user } = useAuth();
  const linkedRegNo = user?.linkedStudentRegNo;
  const linkedStudent = db.getStudents().find(s => s.registerNo === linkedRegNo);
  const [registrationNumber, setRegistrationNumber] = useState(linkedRegNo || '');
  const [student, setStudent] = useState(linkedStudent ?? null);
  const [searchError, setSearchError] = useState('');

  const searchStudent = () => {
    const requestedRegNo = registrationNumber.trim().toUpperCase();
    setSearchError('');
    if (!linkedRegNo) {
      setSearchError('No student account is linked to this parent account.');
      setStudent(null);
      return;
    }
    if (!requestedRegNo) {
      setSearchError('Please enter a student registration number.');
      return;
    }
    if (requestedRegNo !== linkedRegNo.toUpperCase()) {
      setSearchError('Access denied. Enter only the registration number linked to your parent account.');
      setStudent(null);
      return;
    }
    setStudent(db.getStudents().find(s => s.registerNo === linkedRegNo) ?? null);
  };

  const latestResult = student?.semesterResults[student.semesterResults.length - 1];
  const feeSummary = data.feeSummary;
  const attSum = data.attendanceSummary || {};
  const leaveRecords = student ? db.getLeaveRequests().filter(record => record.requesterRegNo === student.registerNo) : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-navy-900 dark:text-white">Parent Portal</h1>
        <p className="text-sm text-gray-500 dark:text-navy-300">Live student progress strictly scoped to your linked ward.</p>
      </div>

      <Card className="p-5">
        <SectionHeader title="Ward Lookup" subtitle="Enter the exact registration number linked to this account." />
        <form className="flex flex-col md:flex-row md:items-end gap-3" onSubmit={e => { e.preventDefault(); searchStudent(); }}>
          <Input
            label="Student Registration Number"
            value={registrationNumber}
            onChange={e => setRegistrationNumber(e.target.value)}
            placeholder="e.g. TSAMS23CSE001"
            className="flex-1"
            error={searchError}
          />
          <div className="flex gap-2">
            <Button type="submit" variant="primary" icon={<Search className="w-4 h-4" />}>Search</Button>
            <Button type="button" variant="outline" icon={<X className="w-4 h-4" />} onClick={() => { setRegistrationNumber(''); setStudent(null); setSearchError(''); }}>Clear</Button>
          </div>
        </form>
      </Card>

      {!student ? (
        <Card className="p-8 text-center">
          <UserSearch className="w-10 h-10 mx-auto text-gray-300 dark:text-navy-600 mb-3" />
          <p className="font-medium text-navy-900 dark:text-white">No student selected</p>
          <p className="text-sm text-gray-500 dark:text-navy-300 mt-1">Enter your linked registration number to inspect records.</p>
        </Card>
      ) : (
        <>
          <Card className="p-5">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
              <Avatar name={student.name} color={student.photoColor} size="lg" />
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-3 flex-1 w-full">
                {[
                  ['Student Name', student.name], ['Registration Number', student.registerNo],
                  ['Department', student.departmentName], ['Year', student.year],
                  ['Semester', student.semester], ['Section', student.section],
                  ['Email', student.email], ['Phone', student.phone],
                ].map(([label, value]) => (
                  <div key={label}><p className="text-xs text-gray-400 dark:text-navy-400">{label}</p><p className="text-sm font-medium text-navy-900 dark:text-white break-words">{value}</p></div>
                ))}
              </div>
            </div>
          </Card>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard icon={<Award className="w-5 h-5" />} label="CGPA" value={student.cgpa} color="royal" />
            <StatCard icon={<Calendar className="w-5 h-5" />} label="Attendance" value={`${student.attendance}%`} color={student.attendance >= (data.thresholdPct ?? 75) ? 'success' : 'error'} />
            <StatCard icon={<AlertCircle className="w-5 h-5" />} label="Arrears" value={student.arrearCount} color={student.arrearCount === 0 ? 'success' : 'error'} />
            <StatCard icon={<DollarSign className="w-5 h-5" />} label="Fee Pending" value={feeSummary ? formatInrCompact(feeSummary.pendingAmount) : 'No records'} color={feeSummary?.pendingAmount === 0 ? 'success' : 'warning'} />
          </div>

          <div className="grid lg:grid-cols-2 gap-5">
            <Card className="p-5">
              <SectionHeader title="Academic Details" subtitle="Latest semester examination results" />
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="border-b border-gray-100 dark:border-navy-800 text-left"><th className="py-2">Subject</th><th className="py-2">Internal</th><th className="py-2">External</th><th className="py-2">Total</th><th className="py-2">Grade</th></tr></thead>
                  <tbody>
                    {latestResult?.subjects.map(subject => (
                      <tr key={subject.code} className="border-b border-gray-50 dark:border-navy-800">
                        <td className="py-3 pr-3"><p className="font-medium text-navy-900 dark:text-white">{subject.name}</p><p className="text-xs text-gray-400 dark:text-navy-400">{subject.code}</p></td>
                        <td>{subject.internal}</td><td>{subject.external}</td><td>{subject.total}</td><td><Badge variant={subject.result === 'PASS' ? 'success' : 'error'}>{subject.grade}</Badge></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            <Card className="p-5">
              <SectionHeader title="Recorded Session Attendance" subtitle="Actual AttendanceRecord rows" />
              <div className="grid grid-cols-3 gap-3 mb-4">
                <div className="rounded-xl bg-gray-50 dark:bg-navy-800 p-3"><p className="text-xs text-gray-500 dark:text-navy-300">Sessions</p><p className="font-bold text-navy-900 dark:text-white mt-1">{attSum.sessionsRecorded ?? 0}</p></div>
                <div className="rounded-xl bg-gray-50 dark:bg-navy-800 p-3"><p className="text-xs text-gray-500 dark:text-navy-300">Present</p><p className="font-bold text-navy-900 dark:text-white mt-1">{attSum.sessionsPresent ?? 0}</p></div>
                <div className="rounded-xl bg-gray-50 dark:bg-navy-800 p-3"><p className="text-xs text-gray-500 dark:text-navy-300">Overall %</p><p className="font-bold text-navy-900 dark:text-white mt-1">{student.attendance}%</p></div>
              </div>
              {(attSum.bySubject || []).length === 0 ? (
                <p className="text-sm text-gray-400 dark:text-navy-400 py-4 text-center">No individual attendance sessions recorded yet.</p>
              ) : (
                <div className="space-y-3">
                  {attSum.bySubject.map((item: any) => (
                    <div key={item.subjectCode}>
                      <div className="flex justify-between text-xs mb-1"><span className="text-gray-600 dark:text-navy-300">{item.subjectCode} ({item.present}/{item.total})</span><span className="font-medium text-navy-900 dark:text-white">{item.pct}%</span></div>
                      <ProgressBar value={item.pct} />
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>

          <div className="grid lg:grid-cols-2 gap-5">
            <Card className="p-5">
              <SectionHeader title="Fee Account Summary" />
              {feeSummary ? (
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-xl border border-gray-100 dark:border-navy-800 p-3"><p className="text-xs text-gray-500 dark:text-navy-300">Billed</p><p className="font-bold text-navy-900 dark:text-white mt-1">₹{feeSummary.totalBilled.toLocaleString('en-IN')}</p></div>
                  <div className="rounded-xl border border-gray-100 dark:border-navy-800 p-3"><p className="text-xs text-gray-500 dark:text-navy-300">Paid</p><p className="font-bold text-success-600 dark:text-green-400 mt-1">₹{feeSummary.totalPaid.toLocaleString('en-IN')}</p></div>
                  <div className="rounded-xl border border-gray-100 dark:border-navy-800 p-3"><p className="text-xs text-gray-500 dark:text-navy-300">Pending</p><p className="font-bold text-error-600 dark:text-red-400 mt-1">₹{feeSummary.pendingAmount.toLocaleString('en-IN')}</p></div>
                </div>
              ) : (
                <p className="text-sm text-gray-400 dark:text-navy-400">No fee account records found.</p>
              )}
            </Card>
            <Card className="p-5">
              <SectionHeader title="Leave Records" />
              {leaveRecords.length === 0 ? (
                <p className="text-sm text-gray-500 dark:text-navy-300 py-4">No leave records available.</p>
              ) : leaveRecords.map(record => (
                <div key={record.id} className="flex items-start justify-between gap-3 py-2 border-b border-gray-50 dark:border-navy-800 last:border-0">
                  <div><p className="text-sm font-medium text-navy-900 dark:text-white">{record.reason}</p><p className="text-xs text-gray-500 dark:text-navy-300">{record.from} to {record.to}</p></div>
                  <Badge variant={record.status === 'approved' ? 'success' : record.status === 'rejected' ? 'error' : 'warning'}>{record.status}</Badge>
                </div>
              ))}
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

function FacultyHome({ data }: { data: any }) {
  const { user } = useAuth();
  const sum = data.summary || {};
  const att = data.attendanceSummary || {};
  const acad = data.academicSummary || {};
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-navy-900 dark:text-white">Faculty Dashboard — {user?.name}</h1>
          <p className="text-sm text-gray-500 dark:text-navy-300">Department Scope: {data.departmentScope} · {data.todayWeekday}</p>
        </div>
        <Badge variant="info">Department: {data.departmentScope}</Badge>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={<Users className="w-5 h-5" />} label="Dept Students" value={sum.departmentStudents ?? 0} color="royal" />
        <StatCard icon={<BookOpen className="w-5 h-5" />} label="Dept Subjects" value={sum.departmentSubjects ?? 0} color="navy" />
        <StatCard icon={<Calendar className="w-5 h-5" />} label="Today's Classes" value={sum.todaysClassesCount ?? 0} color="gold" />
        <StatCard icon={<AlertCircle className="w-5 h-5" />} label="Shortage Alerts" value={att.belowThresholdCount ?? 0} color="error" />
      </div>
      <div className="grid lg:grid-cols-2 gap-5">
        <Card className="p-5">
          <SectionHeader title="Scheduled Timetable Slots" subtitle={`Avg Dept CGPA: ${acad.avgCgpa ?? 'N/A'}`} action={<Link to="/dashboard/timetable"><Button size="sm" variant="ghost">Full Timetable</Button></Link>} />
          <div className="space-y-2">
            {(data.todaysTimetable || []).length === 0 ? (
              <p className="text-sm text-gray-400 py-4 text-center">No timetable slots assigned yet.</p>
            ) : data.todaysTimetable.map((t: any, i: number) => (
              <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-gray-50 dark:bg-navy-800">
                <div className="w-10 h-10 rounded-lg bg-royal-100 dark:bg-royal-950/80 text-royal-700 dark:text-royal-300 font-bold flex items-center justify-center">P{t.period}</div>
                <div className="flex-1"><p className="text-sm font-medium text-navy-900 dark:text-white">{t.subjectCode} - {t.subject}</p><p className="text-xs text-gray-500 dark:text-navy-300">{t.day} · {t.section} · Room {t.room}</p></div>
                <span className="text-xs text-gray-500 dark:text-navy-300">{t.time}</span>
              </div>
            ))}
          </div>
        </Card>
        <Card className="p-5">
          <SectionHeader title="Attendance Shortage Students" action={<Link to="/dashboard/attendance"><Button size="sm" variant="primary">Mark Attendance</Button></Link>} />
          <div className="space-y-2">
            {(data.shortageWatchlist || []).length === 0 ? (
              <p className="text-sm text-gray-400 dark:text-navy-400 py-4 text-center">No attendance shortages in {data.departmentScope}.</p>
            ) : data.shortageWatchlist.map((s: any) => (
              <div key={s.registerNo} className="flex items-center justify-between py-2 border-b border-gray-50 dark:border-navy-800 last:border-0">
                <div><p className="text-sm font-medium text-navy-900 dark:text-white">{s.name}</p><p className="text-xs text-gray-500 dark:text-navy-300">{s.registerNo} · Sem {s.semester}-{s.section}</p></div>
                <Badge variant={s.severity === 'CRITICAL' ? 'error' : 'warning'}>{s.attendancePct}%</Badge>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

function LibrarianHome({ data }: { data: any }) {
  const sum = data.summary || {};
  const issues = db.getBookIssues();
  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-navy-900 dark:text-white">Library Dashboard</h1>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={<BookOpen className="w-5 h-5" />} label="Catalog Titles" value={sum.totalBooks ?? 0} color="royal" />
        <StatCard icon={<BookOpen className="w-5 h-5" />} label="Currently Issued" value={sum.activeIssued ?? 0} color="warning" />
        <StatCard icon={<AlertCircle className="w-5 h-5" />} label="Overdue" value={sum.overdueCount ?? 0} color="error" />
        <StatCard icon={<Users className="w-5 h-5" />} label="Visits Today" value={sum.visitsToday ?? 0} color="success" />
      </div>
      <Card className="p-5">
        <SectionHeader title="Recent Issues" action={<Link to="/dashboard/library"><Button size="sm" variant="ghost">Manage Library</Button></Link>} />
        <div className="space-y-2">
          {issues.slice(0, 6).map(i => (
            <div key={i.id} className="flex items-center justify-between py-2 border-b border-gray-50 dark:border-navy-800 last:border-0">
              <div><p className="text-sm font-medium text-navy-900 dark:text-white">{i.bookTitle}</p><p className="text-xs text-gray-500 dark:text-navy-300">{i.studentName} · {i.studentRegNo}</p></div>
              <Badge variant={i.status === 'returned' ? 'success' : i.status === 'overdue' ? 'error' : 'warning'}>{i.status}</Badge>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

function WardenHome({ data }: { data: any }) {
  const sum = data.summary || {};
  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-navy-900 dark:text-white">Hostel Dashboard</h1>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={<BedDouble className="w-5 h-5" />} label="Hostel Residents" value={sum.hostelStudents ?? 0} color="royal" />
        <StatCard icon={<Users className="w-5 h-5" />} label="Blocks Occupied" value={`${sum.totalOccupied ?? 0}/${sum.totalCapacity ?? 0}`} color="navy" />
        <StatCard icon={<CheckCircle2 className="w-5 h-5" />} label="Hostel Scans Today" value={sum.todayCheckins ?? 0} color="success" />
        <StatCard icon={<Calendar className="w-5 h-5" />} label="Approved Leaves" value={sum.approvedStudentLeaves ?? 0} color="warning" />
      </div>
      <Card className="p-5">
        <SectionHeader title="Hostel Blocks" action={<Link to="/dashboard/hostel"><Button size="sm" variant="ghost">Manage Hostel</Button></Link>} />
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {(data.blocks || []).map((h: any) => (
            <Card key={h.block} className="p-4">
              <div className="flex justify-between mb-2"><p className="font-bold text-navy-900 dark:text-white text-sm">{h.block}</p><Badge variant={h.type === 'Boys' ? 'navy' : 'gold'}>{h.type}</Badge></div>
              <ProgressBar value={h.occupied} max={h.capacity} color="royal" label={`${h.occupied}/${h.capacity}`} />
            </Card>
          ))}
        </div>
      </Card>
    </div>
  );
}

function TransportHome({ data }: { data: any }) {
  const sum = data.summary || {};
  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-navy-900 dark:text-white">Transport Dashboard</h1>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={<Bus className="w-5 h-5" />} label="Total Buses" value={sum.totalBuses ?? 0} color="royal" />
        <StatCard icon={<Users className="w-5 h-5" />} label="Students Assigned" value={sum.studentsAssigned ?? 0} color="navy" />
        <StatCard icon={<CheckCircle2 className="w-5 h-5" />} label="Boarded Today" value={sum.boardedToday ?? 0} color="success" />
        <StatCard icon={<Clock className="w-5 h-5" />} label="Fleet Utilization" value={`${sum.totalOccupied ?? 0}/${sum.totalCapacity ?? 0}`} color="gold" />
      </div>
      <Card className="p-5">
        <SectionHeader title="Bus Routes" action={<Link to="/dashboard/transport"><Button size="sm" variant="ghost">Manage Transport</Button></Link>} />
        <div className="space-y-2">
          {(data.routes || []).map((b: any) => (
            <div key={b.busNo} className="flex items-center justify-between p-3 rounded-xl bg-gray-50 dark:bg-navy-800 gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-lg bg-royal-100 dark:bg-royal-950/80 flex items-center justify-center flex-shrink-0"><Bus className="w-5 h-5 text-royal-600 dark:text-royal-400" /></div>
                <div className="min-w-0"><p className="text-sm font-medium text-navy-900 dark:text-white">{b.busNo}</p><p className="text-xs text-gray-500 dark:text-navy-300 truncate">{b.route} · {b.driver}</p></div>
              </div>
              <div className="flex items-center gap-3 flex-shrink-0"><div className="w-24 sm:w-32"><ProgressBar value={b.occupied} max={b.capacity} color="royal" /></div><span className="text-xs text-gray-500 dark:text-navy-300 w-14 text-right">{b.occupied}/{b.capacity}</span></div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

function PlacementHome({ data }: { data: any }) {
  const sum = data.summary || {};
  const drives = db.getDrives();
  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-navy-900 dark:text-white">HR & Placement Dashboard</h1>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={<Users className="w-5 h-5" />} label="Final-Year Students" value={sum.finalYearCount ?? 0} color="royal" />
        <StatCard icon={<CheckCircle2 className="w-5 h-5" />} label="Placed" value={sum.placedCount ?? 0} color="success" />
        <StatCard icon={<Briefcase className="w-5 h-5" />} label="Active Drives" value={sum.activeDrivesCount ?? 0} color="gold" />
        <StatCard icon={<AlertCircle className="w-5 h-5" />} label="With Arrears" value={sum.withArrearsCount ?? 0} color="error" />
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <StatCard icon={<TrendingUp className="w-5 h-5" />} label="Placement %" value={sum.placementRatePct !== null && sum.placementRatePct !== undefined ? `${sum.placementRatePct}%` : 'N/A'} color="success" />
        <StatCard icon={<Award className="w-5 h-5" />} label="Highest Package" value={sum.highestPackageLpa !== null && sum.highestPackageLpa !== undefined ? `₹${sum.highestPackageLpa} LPA` : 'N/A'} color="gold" />
        <StatCard icon={<Award className="w-5 h-5" />} label="Average Package" value={sum.avgPackageLpa !== null && sum.avgPackageLpa !== undefined ? `₹${sum.avgPackageLpa} LPA` : 'N/A'} color="navy" />
      </div>
      <Card className="p-5">
        <SectionHeader title="Active Placement Drives" action={<Link to="/dashboard/placement"><Button size="sm" variant="primary">Manage Drives</Button></Link>} />
        <div className="space-y-3">
          {drives.slice(0, 4).map(d => (
            <div key={d.id} className="flex items-center justify-between p-3 rounded-xl border border-gray-100 dark:border-navy-800 gap-3 flex-wrap">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg flex items-center justify-center text-white font-bold text-sm" style={{ backgroundColor: d.logoColor }}>{d.company.slice(0, 2).toUpperCase()}</div>
                <div><p className="text-sm font-medium text-navy-900 dark:text-white">{d.company}</p><p className="text-xs text-gray-500 dark:text-navy-300">{d.jobRole} · {d.package}</p></div>
              </div>
              <div className="text-right"><p className="text-xs text-gray-500 dark:text-navy-300">Eligible: <span className="font-medium text-success-600 dark:text-green-400">{d.eligibleStudents.length}</span></p><p className="text-xs text-gray-500 dark:text-navy-300">Drive: {d.driveDate}</p></div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

function AccountantHome({ data }: { data: any }) {
  const fees = data.fees || {};
  const sum = fees.summary || {};
  const chartData = (fees.byDepartment || []).map((d: any) => ({
    month: d.departmentCode,
    collected: d.collected,
    pending: d.pending,
  }));
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="font-display text-2xl font-bold text-navy-900 dark:text-white">Finance & Fee Accounts Dashboard</h1>
        <Link to="/dashboard/reports"><Button variant="primary" size="sm">Fee Reconciliation Exports</Button></Link>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={<DollarSign className="w-5 h-5" />} label="Total Billed" value={formatInrCompact(sum.totalBilled ?? 0)} color="navy" />
        <StatCard icon={<CheckCircle2 className="w-5 h-5" />} label="Collected" value={formatInrCompact(sum.totalCollected ?? 0)} color="success" />
        <StatCard icon={<AlertCircle className="w-5 h-5" />} label="Pending Dues" value={formatInrCompact(sum.totalPending ?? 0)} color="error" />
        <StatCard icon={<Users className="w-5 h-5" />} label="Defaulters" value={sum.defaultersCount ?? 0} color="warning" />
      </div>
      <div className="grid lg:grid-cols-2 gap-5">
        <ChartCard title="Fee Collection by Department" subtitle="Collected vs pending (₹)">
          <FeeCollectionChart data={chartData} />
        </ChartCard>
        <Card className="p-5">
          <SectionHeader title="Recent Fee Transactions" action={<Link to="/dashboard/fees"><Button size="sm" variant="ghost">Manage Fees</Button></Link>} />
          <div className="space-y-2">
            {(fees.recentPayments || []).slice(0, 6).map((p: any) => (
              <div key={p.id} className="flex items-center justify-between py-2 border-b border-gray-50 dark:border-navy-800 last:border-0 text-sm">
                <div><p className="font-medium text-navy-900 dark:text-white">{p.studentRegNo}</p><p className="text-xs text-gray-500 dark:text-navy-300">{p.component} · {p.mode}</p></div>
                <div className="text-right"><p className="font-semibold text-success-600 dark:text-green-400">₹{p.amount.toLocaleString('en-IN')}</p><p className="text-xs text-gray-400 dark:text-navy-400">{p.paidAt}</p></div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

function SecurityHome({ data }: { data: any }) {
  const sum = data.summary || {};
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="font-display text-2xl font-bold text-navy-900 dark:text-white">Campus Security & Gate Monitor</h1>
        <Link to="/dashboard/scanner"><Button variant="primary" size="sm" icon={<QrCode className="w-4 h-4" />}>Open Smart Scanner</Button></Link>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={<ShieldCheck className="w-5 h-5" />} label="Scan Devices" value={sum.totalDevices ?? 0} color="navy" />
        <StatCard icon={<CheckCircle2 className="w-5 h-5" />} label="Online Devices" value={sum.onlineDevices ?? 0} color="success" />
        <StatCard icon={<QrCode className="w-5 h-5" />} label="Scans Today" value={sum.todayScansCount ?? 0} color="royal" />
        <StatCard icon={<AlertCircle className="w-5 h-5" />} label="Invalid Alerts" value={sum.invalidScansCount ?? 0} color="error" />
      </div>
      <div className="grid lg:grid-cols-2 gap-5">
        <Card className="p-5">
          <SectionHeader title="Gate & Campus Scanners" />
          <div className="space-y-2">
            {(data.devices || []).map((d: any) => (
              <div key={d.id} className="flex items-center justify-between p-2.5 rounded-lg bg-gray-50 dark:bg-navy-800 text-sm">
                <div><p className="font-medium text-navy-900 dark:text-white">{d.name}</p><p className="text-xs text-gray-500 dark:text-navy-300">{d.location} · {d.operator}</p></div>
                <Badge variant={d.status === 'online' ? 'success' : 'error'}>{d.status}</Badge>
              </div>
            ))}
          </div>
        </Card>
        <Card className="p-5">
          <SectionHeader title="Recent Campus Scans" />
          <div className="space-y-2">
            {(data.recentEvents || []).slice(0, 8).map((e: any) => (
              <div key={e.id} className="flex items-center justify-between py-2 border-b border-gray-50 dark:border-navy-800 last:border-0 text-sm">
                <div><p className="font-medium text-navy-900 dark:text-white">{e.studentName} ({e.studentRegNo})</p><p className="text-xs text-gray-500 dark:text-navy-300">{e.module} · {e.action}</p></div>
                <Badge variant={e.status === 'success' ? 'success' : 'error'}>{e.status}</Badge>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
