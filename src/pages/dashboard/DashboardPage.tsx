import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Users, GraduationCap, Building2, BookOpen, Award, Calendar, DollarSign,
  BedDouble, Bus, Briefcase, TrendingUp, Target, AlertCircle, CheckCircle2,
  UserSearch, QrCode, FileClock, Package, Wrench, Bell, ArrowRight, Activity,
  ClipboardList,
  Search, X,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { db, staticData } from '@/lib/store';
import { Avatar, Card, StatCard, Badge, SectionHeader, Button, Input, ProgressBar } from '@/components/ui';
import {
  ChartCard, DepartmentStrengthChart, AttendanceTrendChart, GenderPieChart,
  FeeCollectionChart, PlacementChart, HostelOccupancyChart, ResultsChart,
  AdmissionsTrendChart,
} from '@/components/charts';
import { formatDateTime } from '@/lib/crypto';
import { Link } from 'react-router-dom';

export function DashboardPage() {
  const { user } = useAuth();
  const students = db.getStudents();
  const { DEPARTMENTS, FACULTY, HOSTELS, BUSES, EVENTS } = staticData;
  const scanEvents = db.getScanEvents();
  const auditLogs = db.getAuditLogs();

  if (!user) return null;

  // Role-specific dashboards
  if (user.role === 'student') return <StudentHome />;
  if (user.role === 'parent') return <ParentHome />;
  if (user.role === 'faculty') return <FacultyHome />;
  if (user.role === 'librarian') return <LibrarianHome />;
  if (user.role === 'hostel_warden') return <WardenHome />;
  if (user.role === 'transport_manager') return <TransportHome />;
  if (user.role === 'hr_placement') return <PlacementHome />;

  // Admin / Principal / Chairman / HOD shared analytics dashboard
  const totalStudents = students.length;
  const totalFaculty = FACULTY.length;
  const avgAttendance = Math.round(students.reduce((a, s) => a + s.attendance, 0) / students.length);
  const placedStudents = students.filter(s => s.placementStatus === 'placed').length;
  const placementPct = Math.round((placedStudents / students.filter(s => s.year >= 3).length) * 100);
  const arrearsStudents = students.filter(s => s.arrearCount > 0).length;
  const passPct = Math.round(((students.length - arrearsStudents) / students.length) * 100);

  const deptData = DEPARTMENTS.map(d => ({
    name: d.code,
    students: students.filter(s => s.departmentCode === d.code).length,
    faculty: FACULTY.filter(f => f.departmentCode === d.code).length,
  }));

  const attendanceData = [
    { month: 'Jan', rate: 85 }, { month: 'Feb', rate: 87 }, { month: 'Mar', rate: 83 },
    { month: 'Apr', rate: 88 }, { month: 'May', rate: 86 }, { month: 'Jun', rate: 84 },
    { month: 'Jul', rate: 89 }, { month: 'Aug', rate: 87 },
  ];

  const genderData = [
    { name: 'Male', value: students.filter(s => s.gender === 'Male').length },
    { name: 'Female', value: students.filter(s => s.gender === 'Female').length },
  ];

  const feeData = [
    { month: 'Jan', collected: 4200000, pending: 800000 },
    { month: 'Feb', collected: 3800000, pending: 1200000 },
    { month: 'Mar', collected: 5100000, pending: 600000 },
    { month: 'Apr', collected: 4500000, pending: 900000 },
    { month: 'May', collected: 5200000, pending: 500000 },
    { month: 'Jun', collected: 4800000, pending: 700000 },
    { month: 'Jul', collected: 5500000, pending: 400000 },
    { month: 'Aug', collected: 5800000, pending: 300000 },
  ];

  const placementData = [
    { name: 'Placed', value: placedStudents },
    { name: 'In Process', value: students.filter(s => s.placementStatus === 'in_process').length },
    { name: 'Not Placed', value: students.filter(s => s.placementStatus === 'not_placed' && s.year >= 3).length },
  ];

  const hostelData = HOSTELS.map(h => ({ name: h.block, occupied: h.occupied, capacity: h.capacity - h.occupied }));

  const admissionsData = [
    { year: '2021', admissions: 1180 }, { year: '2022', admissions: 1250 },
    { year: '2023', admissions: 1320 }, { year: '2024', admissions: 1400 },
    { year: '2025', admissions: 1480 }, { year: '2026', admissions: 1520 },
  ];

  const totalFeeCollected = feeData.reduce((a, b) => a + b.collected, 0);
  const totalFeePending = feeData.reduce((a, b) => a + b.pending, 0);
  const hostelOccupancy = Math.round((HOSTELS.reduce((a, h) => a + h.occupied, 0) / HOSTELS.reduce((a, h) => a + h.capacity, 0)) * 100);

  const recentScans = scanEvents.slice(0, 8);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-navy-900">Welcome back, {user.name}</h1>
          <p className="text-sm text-gray-500">Institution overview and analytics — {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })}</p>
        </div>
        <Badge variant="success"><Activity className="w-3 h-3" /> Live Demo Mode</Badge>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <StatCard icon={<Users className="w-5 h-5" />} label="Total Students" value={totalStudents} color="royal" />
        <StatCard icon={<GraduationCap className="w-5 h-5" />} label="Faculty" value={totalFaculty} color="navy" />
        <StatCard icon={<Building2 className="w-5 h-5" />} label="Departments" value={DEPARTMENTS.length} color="gold" />
        <StatCard icon={<Calendar className="w-5 h-5" />} label="Avg Attendance" value={`${avgAttendance}%`} color="success" />
        <StatCard icon={<Award className="w-5 h-5" />} label="Pass Percentage" value={`${passPct}%`} color="warning" />
        <StatCard icon={<Briefcase className="w-5 h-5" />} label="Placement Rate" value={`${placementPct}%`} color="error" />
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={<DollarSign className="w-5 h-5" />} label="Fee Collected" value={`₹${(totalFeeCollected / 10000000).toFixed(1)}Cr`} color="success" />
        <StatCard icon={<AlertCircle className="w-5 h-5" />} label="Fee Pending" value={`₹${(totalFeePending / 100000).toFixed(0)}L`} color="error" />
        <StatCard icon={<BedDouble className="w-5 h-5" />} label="Hostel Occupancy" value={`${hostelOccupancy}%`} color="navy" />
        <StatCard icon={<AlertCircle className="w-5 h-5" />} label="Students w/ Arrears" value={arrearsStudents} color="warning" />
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-5">
        <ChartCard title="Department Strength" subtitle="Students and faculty per department">
          <DepartmentStrengthChart data={deptData} />
        </ChartCard>
        <ChartCard title="Attendance Trend" subtitle="Monthly average attendance %">
          <AttendanceTrendChart data={attendanceData} />
        </ChartCard>
      </div>

      <div className="grid lg:grid-cols-3 gap-5">
        <ChartCard title="Gender Distribution" subtitle="Student demographics">
          <GenderPieChart data={genderData} />
        </ChartCard>
        <ChartCard title="Placement Status" subtitle="Final year placement overview">
          <PlacementChart data={placementData} />
        </ChartCard>
        <ChartCard title="Hostel Occupancy" subtitle="Block-wise occupancy">
          <HostelOccupancyChart data={hostelData} />
        </ChartCard>
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        <ChartCard title="Fee Collection" subtitle="Monthly collected vs pending (₹)">
          <FeeCollectionChart data={feeData} />
        </ChartCard>
        <ChartCard title="Admissions Trend" subtitle="Annual admissions over 6 years">
          <AdmissionsTrendChart data={admissionsData} />
        </ChartCard>
      </div>

      {/* Recent scans + Quick links */}
      <div className="grid lg:grid-cols-2 gap-5">
        <Card className="p-5">
          <SectionHeader title="Recent Smart Scans" action={<Link to="/dashboard/scanner"><Button size="sm" variant="ghost">Open Scanner</Button></Link>} />
          <div className="space-y-2">
            {recentScans.map(s => (
              <div key={s.id} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-royal-50 flex items-center justify-center"><QrCode className="w-4 h-4 text-royal-600" /></div>
                  <div><p className="text-sm font-medium text-navy-900">{s.studentName}</p><p className="text-xs text-gray-500">{s.module} · {s.action}</p></div>
                </div>
                <div className="text-right"><Badge variant={s.status === 'success' ? 'success' : 'error'}>{s.status}</Badge><p className="text-xs text-gray-400 mt-1">{s.timestamp.split('T')[1]?.slice(0, 5)}</p></div>
              </div>
            ))}
          </div>
        </Card>
        <Card className="p-5">
          <SectionHeader title="Quick Actions" />
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'Student 360°', icon: UserSearch, path: '/dashboard/student-360', color: 'bg-royal-50 text-royal-600' },
              { label: 'Smart Scanner', icon: QrCode, path: '/dashboard/scanner', color: 'bg-gold-50 text-gold-600' },
              { label: 'Students', icon: Users, path: '/dashboard/students', color: 'bg-navy-100 text-navy-600' },
              { label: 'Reports', icon: TrendingUp, path: '/dashboard/reports', color: 'bg-green-50 text-green-600' },
              { label: 'Placement', icon: Briefcase, path: '/dashboard/placement', color: 'bg-amber-50 text-amber-600' },
              { label: 'Audit Logs', icon: FileClock, path: '/dashboard/audit', color: 'bg-red-50 text-red-600' },
            ].map(q => (
              <Link key={q.label} to={q.path}>
                <Card hover className="p-4 flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${q.color}`}><q.icon className="w-5 h-5" /></div>
                  <span className="text-sm font-medium text-navy-900">{q.label}</span>
                </Card>
              </Link>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

// Student home dashboard
function StudentHome() {
  const { user } = useAuth();
  const students = db.getStudents();
  const student = students.find(s => s.registerNo === user?.linkedStudentRegNo);
  if (!student) return <div className="p-10 text-center text-gray-500">No student profile is linked to this account.</div>;
  const scanEvents = db.getScanEvents().filter(e => e.studentRegNo === student.registerNo);
  const notifications = db.getNotifications().filter(n =>
    ['attendance', 'exam', 'fee', 'assignment'].includes(n.type) ||
    n.message.toLowerCase().includes(student.registerNo.toLowerCase())
  );
  const todayScans = scanEvents.filter(e => e.timestamp.slice(0, 10) === new Date().toISOString().slice(0, 10));

  const gpaData = student.semesterResults.map(r => ({ semester: `Sem ${r.semester}`, gpa: r.gpa }));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-navy-900">Hello, {student.name}</h1>
          <p className="text-sm text-gray-500">{student.registerNo} · {student.departmentCode} · {student.semester === 1 ? 'I' : student.semester === 2 ? 'II' : student.semester === 3 ? 'III' : student.semester === 4 ? 'IV' : student.semester === 5 ? 'V' : student.semester === 6 ? 'VI' : student.semester === 7 ? 'VII' : 'VIII'} Semester</p>
        </div>
        <Link to="/dashboard/student-id"><Button variant="gold" icon={<QrCode className="w-4 h-4" />}>View Smart ID</Button></Link>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={<Award className="w-5 h-5" />} label="CGPA" value={student.cgpa} color="royal" />
        <StatCard icon={<Calendar className="w-5 h-5" />} label="Attendance" value={`${student.attendance}%`} color={student.attendance >= 75 ? 'success' : 'error'} />
        <StatCard icon={<AlertCircle className="w-5 h-5" />} label="Arrears" value={student.arrearCount} color={student.arrearCount === 0 ? 'success' : 'error'} />
        <StatCard icon={<Briefcase className="w-5 h-5" />} label="Placement" value={student.placementStatus === 'placed' ? 'Placed' : student.placementStatus === 'in_process' ? 'In Process' : 'N/A'} color="gold" />
      </div>

      <div className="grid lg:grid-cols-3 gap-5">
        <Card className="p-5">
          <SectionHeader title="Today's Status" />
          <div className="space-y-3 text-sm">
            <div className="flex justify-between"><span className="text-gray-500">Campus</span><Badge variant="success">Inside</Badge></div>
            <div className="flex justify-between"><span className="text-gray-500">Classes Attended</span><span className="font-medium text-navy-900">5/6</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Bus</span><Badge variant="success">Completed</Badge></div>
            <div className="flex justify-between"><span className="text-gray-500">Library</span><Badge variant="info">Visited</Badge></div>
            <div className="flex justify-between"><span className="text-gray-500">Hostel</span><Badge variant="success">Checked In</Badge></div>
            <div className="flex justify-between"><span className="text-gray-500">Mess</span><Badge variant="success">Dinner Done</Badge></div>
            <div className="flex justify-between"><span className="text-gray-500">Last Scan</span><span className="font-medium text-navy-900">08:03 PM</span></div>
          </div>
        </Card>

        <Card className="p-5 lg:col-span-2">
          <SectionHeader title="Academic Progress" subtitle="GPA across semesters" />
          <div style={{ width: '100%', height: 220 }}>
            <ResultsChart data={gpaData} />
          </div>
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        <Card className="p-5">
          <SectionHeader title="Today's Scan History" action={<Link to="/dashboard/scan-history"><Button size="sm" variant="ghost">View All</Button></Link>} />
          <div className="space-y-2">
            {todayScans.length > 0 ? todayScans.map(s => (
              <div key={s.id} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-royal-50 flex items-center justify-center"><QrCode className="w-4 h-4 text-royal-600" /></div>
                  <div><p className="text-sm font-medium text-navy-900">{s.module}</p><p className="text-xs text-gray-500">{s.action}</p></div>
                </div>
                <span className="text-xs text-gray-500">{s.timestamp.split('T')[1]?.slice(0, 5)}</span>
              </div>
            )) : <p className="text-sm text-gray-400 py-4 text-center">No scans today.</p>}
          </div>
        </Card>

        <Card className="p-5">
          <SectionHeader title="Notifications" />
          <div className="space-y-2">
            {notifications.slice(0, 4).map(n => (
              <div key={n.id} className={`p-3 rounded-xl ${!n.read ? 'bg-royal-50/30' : ''}`}>
                <p className="text-sm font-medium text-navy-900">{n.title}</p>
                <p className="text-xs text-gray-500 mt-0.5">{n.message}</p>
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

// Parent home
function ParentHome() {
  const { user } = useAuth();
  const linkedRegNo = user?.linkedStudentRegNo;
  const linkedStudent = db.getStudents().find(s => s.registerNo === linkedRegNo);
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [student, setStudent] = useState(linkedStudent ?? null);
  const [searchError, setSearchError] = useState('');
  const [searching, setSearching] = useState(false);

  const searchStudent = () => {
    const requestedRegNo = registrationNumber.trim();
    setStudent(null);
    setSearchError('');

    if (!linkedRegNo) {
      setSearchError('No student account is linked to this parent account.');
      return;
    }
    if (!requestedRegNo) {
      setSearchError('Please enter a student registration number.');
      return;
    }

    setSearching(true);
    window.setTimeout(() => {
      if (requestedRegNo !== linkedRegNo) {
        setSearchError('Access denied. Enter only the registration number linked to your parent account.');
      } else {
        const matchedStudent = db.getStudents().find(s => s.registerNo === requestedRegNo);
        if (!matchedStudent) {
          setSearchError('Student record not found for this registration number.');
        } else {
          setStudent(matchedStudent);
        }
      }
      setSearching(false);
    }, 350);
  };

  const clearSearch = () => {
    setRegistrationNumber('');
    setStudent(null);
    setSearchError('');
  };

  const latestResult = student?.semesterResults[student.semesterResults.length - 1];
  const workingDays = 120;
  const daysPresent = student ? Math.round(workingDays * student.attendance / 100) : 0;
  const daysAbsent = Math.max(workingDays - daysPresent, 0);
  const totalFees = 110000;
  const paidFees = Math.round(totalFees * 0.85);
  const pendingFees = totalFees - paidFees;
  const leaveRecords = student ? db.getLeaveRequests().filter(record => record.requesterRegNo === student.registerNo) : [];
  const subjectAttendance = latestResult?.subjects.map((subject, index) => ({
    subject: subject.name,
    percentage: Math.max(0, Math.min(100, (student?.attendance ?? 0) + ((index % 3) - 1) * 3)),
  })) ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-navy-900">Parent Portal</h1>
        <p className="text-sm text-gray-500">Search the student account linked to your authenticated parent profile.</p>
      </div>

      <Card className="p-5">
        <SectionHeader title="Student Details Search" subtitle="Enter the exact registration number linked to this account." />
        <form
          className="flex flex-col md:flex-row md:items-end gap-3"
          onSubmit={event => {
            event.preventDefault();
            searchStudent();
          }}
        >
          <Input
            label="Student Registration Number"
            value={registrationNumber}
            onChange={event => setRegistrationNumber(event.target.value)}
            placeholder="e.g. TSAMS23CSE001"
            className="flex-1"
            error={searchError}
          />
          <div className="flex gap-2">
            <Button type="submit" variant="primary" icon={<Search className="w-4 h-4" />} loading={searching}>Search</Button>
            <Button type="button" variant="outline" icon={<X className="w-4 h-4" />} onClick={clearSearch}>Clear</Button>
          </div>
        </form>
      </Card>

      {searching && <div className="flex items-center justify-center gap-2 rounded-xl bg-white border border-gray-100 p-4 text-sm text-gray-500"><Activity className="w-4 h-4 animate-pulse" /> Searching student records...</div>}

      {!student && !searching && !searchError && (
        <Card className="p-8 text-center">
          <UserSearch className="w-10 h-10 mx-auto text-gray-300 mb-3" />
          <p className="font-medium text-navy-900">No student selected</p>
          <p className="text-sm text-gray-500 mt-1">Enter the linked registration number to view student details.</p>
        </Card>
      )}

      {!student || searching ? null : (
        <>
          <Card className="p-5">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
              <Avatar name={student.name} color={student.photoColor} size="lg" />
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-3 flex-1 w-full">
                {[
                  ['Student Name', student.name], ['Registration Number', student.registerNo],
                  ['Department', student.departmentName], ['Year', student.year],
                  ['Semester', student.semester], ['Section', student.section],
                  ['Date of Birth', student.dob], ['Email', student.email],
                  ['Phone Number', student.phone],
                ].map(([label, value]) => (
                  <div key={label}><p className="text-xs text-gray-400">{label}</p><p className="text-sm font-medium text-navy-900 break-words">{value}</p></div>
                ))}
              </div>
            </div>
          </Card>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={<Award className="w-5 h-5" />} label="CGPA" value={student.cgpa} color="royal" />
        <StatCard icon={<Calendar className="w-5 h-5" />} label="Attendance" value={`${student.attendance}%`} color={student.attendance >= 75 ? 'success' : 'error'} />
        <StatCard icon={<AlertCircle className="w-5 h-5" />} label="Arrears" value={student.arrearCount} color={student.arrearCount === 0 ? 'success' : 'error'} />
        <StatCard icon={<DollarSign className="w-5 h-5" />} label="Fee Pending" value={`₹${pendingFees.toLocaleString('en-IN')}`} color={pendingFees === 0 ? 'success' : 'warning'} />
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        <Card className="p-5">
          <SectionHeader title="Academic Details" subtitle="Latest semester subject results" />
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="border-b border-gray-100 text-left"><th className="py-2">Subject</th><th className="py-2">Internal</th><th className="py-2">External</th><th className="py-2">Total</th><th className="py-2">Grade</th></tr></thead>
              <tbody>
                {latestResult?.subjects.map(subject => (
                  <tr key={subject.code} className="border-b border-gray-50">
                    <td className="py-3 pr-3"><p className="font-medium text-navy-900">{subject.name}</p><p className="text-xs text-gray-400">{subject.code}</p></td>
                    <td>{subject.internal}</td><td>{subject.external}</td><td>{subject.total}</td><td><Badge variant={subject.result === 'PASS' ? 'success' : 'error'}>{subject.grade}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4 flex items-center justify-between"><span className="text-sm text-gray-500">Academic Performance</span><Badge variant={latestResult?.result === 'PASS' ? 'success' : 'error'}>{latestResult?.result ?? 'Unavailable'}</Badge></div>
        </Card>

        <Card className="p-5">
          <SectionHeader title="Attendance Details" />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              ['Working Days', workingDays], ['Present', daysPresent], ['Absent', daysAbsent], ['Percentage', `${student.attendance}%`],
            ].map(([label, value]) => (
              <div key={String(label)} className="rounded-xl bg-gray-50 p-3"><p className="text-xs text-gray-500">{label}</p><p className="font-bold text-navy-900 mt-1">{value}</p></div>
            ))}
      </div>
          <div className="mt-4 space-y-3">
            {subjectAttendance.map(item => (
              <div key={item.subject}><div className="flex justify-between text-xs mb-1"><span className="text-gray-600">{item.subject}</span><span className="font-medium text-navy-900">{item.percentage}%</span></div><ProgressBar value={item.percentage} /></div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="p-5">
        <SectionHeader title="Fees & Semester Progress" />
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {[
            ['Total Fees', `₹${totalFees.toLocaleString('en-IN')}`], ['Paid Amount', `₹${paidFees.toLocaleString('en-IN')}`],
            ['Pending Amount', `₹${pendingFees.toLocaleString('en-IN')}`], ['Payment Status', pendingFees === 0 ? 'Paid' : 'Partially Paid'], ['CGPA', student.cgpa],
          ].map(([label, value]) => (
            <div key={String(label)} className="rounded-xl border border-gray-100 p-3"><p className="text-xs text-gray-500">{label}</p><p className="font-bold text-navy-900 mt-1">{value}</p></div>
          ))}
        </div>
      </Card>

      <div className="grid lg:grid-cols-2 gap-5">
        <Card className="p-5">
          <SectionHeader title="Examinations & Assignments" />
          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between"><span className="text-gray-500">Assignment Status</span><Badge variant={student.arrearCount === 0 ? 'success' : 'warning'}>{student.arrearCount === 0 ? 'On Track' : 'Review Required'}</Badge></div>
            <div className="flex items-center justify-between"><span className="text-gray-500">Semester</span><span className="font-medium text-navy-900">{student.semester}</span></div>
            <div className="flex items-center justify-between"><span className="text-gray-500">Semester Result</span><Badge variant={latestResult?.result === 'PASS' ? 'success' : 'error'}>{latestResult?.result ?? 'Unavailable'}</Badge></div>
            {latestResult?.subjects.map(subject => <div key={subject.code} className="flex justify-between border-t border-gray-50 pt-2"><span>{subject.code} - {subject.name}</span><span className="text-gray-500">{subject.total}/100</span></div>)}
          </div>
        </Card>
        <Card className="p-5">
          <SectionHeader title="Leave Records" />
          {leaveRecords.length === 0 ? (
            <p className="text-sm text-gray-500 py-4">No leave records available.</p>
          ) : leaveRecords.map(record => (
            <div key={record.id} className="flex items-start justify-between gap-3 py-3 border-b border-gray-50 last:border-0">
              <div><p className="text-sm font-medium text-navy-900">{record.reason}</p><p className="text-xs text-gray-500">{record.from} to {record.to}</p></div>
              <Badge variant={record.status === 'approved' ? 'success' : record.status === 'rejected' ? 'error' : 'warning'}>{record.status}</Badge>
            </div>
          ))}
        </Card>
      </div>

      <Card className="p-5">
        <SectionHeader title="Achievements & Faculty Remarks" />
        <div className="grid md:grid-cols-2 gap-5">
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase mb-2">Achievements</p>
            {student.achievements.length === 0 ? <p className="text-sm text-gray-500">No achievements recorded.</p> : student.achievements.map(item => (
              <div key={`${item.title}-${item.date}`} className="rounded-xl bg-gray-50 p-3 mb-2"><p className="text-sm font-medium text-navy-900">{item.title}</p><p className="text-xs text-gray-500">{item.date} · {item.description}</p></div>
            ))}
          </div>
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase mb-2">Faculty Remarks</p>
            <p className="text-sm text-gray-500">No faculty remarks are available in the existing student record.</p>
          </div>
        </div>
      </Card>
        </>
      )}
    </div>
  );
}

// Faculty home
function FacultyHome() {
  const { user } = useAuth();
  const students = db.getStudents().filter(s => s.departmentCode === user?.departmentCode || true).slice(0, 5);
  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-navy-900">Faculty Dashboard — {user?.name}</h1>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={<Users className="w-5 h-5" />} label="My Students" value={db.getStudents().filter(s => s.departmentCode === user?.departmentCode).length} color="royal" />
        <StatCard icon={<BookOpen className="w-5 h-5" />} label="My Subjects" value={staticData.SUBJECTS.filter(s => s.departmentCode === user?.departmentCode).length} color="navy" />
        <StatCard icon={<Calendar className="w-5 h-5" />} label="Classes Today" value={4} color="gold" />
        <StatCard icon={<ClipboardList className="w-5 h-5" />} label="Pending Assignments" value={3} color="warning" />
      </div>
      <div className="grid lg:grid-cols-2 gap-5">
        <Card className="p-5">
          <SectionHeader title="Today's Timetable" />
          <div className="space-y-2">
            {[
              { period: '1', time: '09:00-09:50', subject: 'CS703 - AI', room: '301', section: 'CSE-A' },
              { period: '2', time: '09:50-10:40', subject: 'CS703 - AI', room: '301', section: 'CSE-A' },
              { period: '4', time: '11:30-12:20', subject: 'CS803 - ML', room: 'Lab-1', section: 'CSE-A' },
              { period: '6', time: '02:00-02:50', subject: 'CS801 - Cloud', room: '205', section: 'CSE-B' },
            ].map(t => (
              <div key={t.period} className="flex items-center gap-3 p-3 rounded-xl bg-gray-50">
                <div className="w-10 h-10 rounded-lg bg-royal-100 text-royal-700 font-bold flex items-center justify-center">P{t.period}</div>
                <div className="flex-1"><p className="text-sm font-medium text-navy-900">{t.subject}</p><p className="text-xs text-gray-500">{t.section} · Room {t.room}</p></div>
                <span className="text-xs text-gray-500">{t.time}</span>
              </div>
            ))}
          </div>
        </Card>
        <Card className="p-5">
          <SectionHeader title="My Students" action={<Link to="/dashboard/attendance"><Button size="sm" variant="primary">Start Attendance</Button></Link>} />
          <div className="space-y-2">
            {students.map(s => (
              <div key={s.registerNo} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                <div><p className="text-sm font-medium text-navy-900">{s.name}</p><p className="text-xs text-gray-500">{s.registerNo}</p></div>
                <Badge variant={s.attendance >= 75 ? 'success' : 'error'}>{s.attendance}%</Badge>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

// Librarian home
function LibrarianHome() {
  const issues = db.getBookIssues();
  const activeIssues = issues.filter(i => i.status === 'issued');
  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-navy-900">Library Dashboard</h1>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={<BookOpen className="w-5 h-5" />} label="Total Books" value={staticData.BOOKS.length} color="royal" />
        <StatCard icon={<BookOpen className="w-5 h-5" />} label="Books Issued" value={activeIssues.length} color="warning" />
        <StatCard icon={<AlertCircle className="w-5 h-5" />} label="Overdue" value={issues.filter(i => i.status === 'overdue').length} color="error" />
        <StatCard icon={<Users className="w-5 h-5" />} label="Today's Visits" value={db.getLibraryVisits().length} color="success" />
      </div>
      <Card className="p-5">
        <SectionHeader title="Recent Issues" action={<Link to="/dashboard/library"><Button size="sm" variant="ghost">Manage Library</Button></Link>} />
        <div className="space-y-2">
          {issues.slice(0, 5).map(i => (
            <div key={i.id} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
              <div><p className="text-sm font-medium text-navy-900">{i.bookTitle}</p><p className="text-xs text-gray-500">{i.studentName} · {i.studentRegNo}</p></div>
              <div className="flex items-center gap-2"><Badge variant={i.status === 'returned' ? 'success' : i.status === 'overdue' ? 'error' : 'warning'}>{i.status}</Badge></div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

// Warden home
function WardenHome() {
  const students = db.getStudents().filter(s => s.hostelBlock);
  const inside = students.length;
  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-navy-900">Hostel Dashboard</h1>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={<BedDouble className="w-5 h-5" />} label="Hostel Students" value={inside} color="royal" />
        <StatCard icon={<CheckCircle2 className="w-5 h-5" />} label="Inside" value={Math.round(inside * 0.85)} color="success" />
        <StatCard icon={<AlertCircle className="w-5 h-5" />} label="Outside" value={Math.round(inside * 0.15)} color="warning" />
        <StatCard icon={<Calendar className="w-5 h-5" />} label="On Leave" value={3} color="navy" />
      </div>
      <Card className="p-5">
        <SectionHeader title="Hostel Blocks" action={<Link to="/dashboard/hostel"><Button size="sm" variant="ghost">Manage Hostel</Button></Link>} />
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {staticData.HOSTELS.map(h => (
            <Card key={h.block} className="p-4">
              <div className="flex justify-between mb-2"><p className="font-bold text-navy-900 text-sm">{h.block}</p><Badge variant={h.type === 'Boys' ? 'navy' : 'error'}>{h.type}</Badge></div>
              <ProgressBar value={h.occupied} max={h.capacity} color="royal" label={`${h.occupied}/${h.capacity}`} />
            </Card>
          ))}
        </div>
      </Card>
    </div>
  );
}

// Transport home
function TransportHome() {
  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-navy-900">Transport Dashboard</h1>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={<Bus className="w-5 h-5" />} label="Total Buses" value={staticData.BUSES.length} color="royal" />
        <StatCard icon={<Users className="w-5 h-5" />} label="Students Assigned" value={db.getStudents().filter(s => s.busNo).length} color="navy" />
        <StatCard icon={<CheckCircle2 className="w-5 h-5" />} label="Boarded Today" value={Math.round(db.getStudents().filter(s => s.busNo).length * 0.9)} color="success" />
        <StatCard icon={<AlertCircle className="w-5 h-5" />} label="Not Boarded" value={Math.round(db.getStudents().filter(s => s.busNo).length * 0.1)} color="warning" />
      </div>
      <Card className="p-5">
        <SectionHeader title="Bus Status" action={<Link to="/dashboard/transport"><Button size="sm" variant="ghost">Manage Transport</Button></Link>} />
        <div className="space-y-2">
          {staticData.BUSES.map(b => (
            <div key={b.busNo} className="flex items-center justify-between p-3 rounded-xl bg-gray-50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-royal-100 flex items-center justify-center"><Bus className="w-5 h-5 text-royal-600" /></div>
                <div><p className="text-sm font-medium text-navy-900">{b.busNo}</p><p className="text-xs text-gray-500">{b.route}</p></div>
              </div>
              <div className="flex items-center gap-3"><ProgressBar value={b.occupied} max={b.capacity} color="royal" /><span className="text-xs text-gray-500 w-16 text-right">{b.occupied}/{b.capacity}</span></div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

// Placement home
function PlacementHome() {
  const students = db.getStudents();
  const finalYear = students.filter(s => s.year >= 3);
  const placed = finalYear.filter(s => s.placementStatus === 'placed');
  const drives = db.getDrives();
  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-navy-900">HR & Placement Dashboard</h1>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={<Users className="w-5 h-5" />} label="Final-Year Students" value={finalYear.length} color="royal" />
        <StatCard icon={<CheckCircle2 className="w-5 h-5" />} label="Placed" value={placed.length} color="success" />
        <StatCard icon={<Briefcase className="w-5 h-5" />} label="Active Drives" value={drives.filter(d => d.status === 'published').length} color="gold" />
        <StatCard icon={<AlertCircle className="w-5 h-5" />} label="With Arrears" value={finalYear.filter(s => s.arrearCount > 0).length} color="error" />
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <StatCard icon={<TrendingUp className="w-5 h-5" />} label="Placement %" value={`${Math.round((placed.length / finalYear.length) * 100)}%`} color="success" />
        <StatCard icon={<Award className="w-5 h-5" />} label="Highest Package" value="₹15 LPA" color="gold" />
        <StatCard icon={<Award className="w-5 h-5" />} label="Average Package" value="₹7.2 LPA" color="navy" />
      </div>
      <Card className="p-5">
        <SectionHeader title="Active Placement Drives" action={<Link to="/dashboard/placement"><Button size="sm" variant="primary">Manage Drives</Button></Link>} />
        <div className="space-y-3">
          {drives.slice(0, 3).map(d => (
            <div key={d.id} className="flex items-center justify-between p-3 rounded-xl border border-gray-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg flex items-center justify-center text-white font-bold text-sm" style={{ backgroundColor: d.logoColor }}>{d.company.slice(0, 2).toUpperCase()}</div>
                <div><p className="text-sm font-medium text-navy-900">{d.company}</p><p className="text-xs text-gray-500">{d.jobRole} · {d.package}</p></div>
              </div>
              <div className="text-right"><p className="text-xs text-gray-500">Eligible: <span className="font-medium text-success-600">{d.eligibleStudents.length}</span></p><p className="text-xs text-gray-500">Drive: {d.driveDate}</p></div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
