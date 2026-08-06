import { useState, useMemo } from 'react';
import { Users, Search, Filter, Download, Plus, Eye, Edit, Award, Calendar, AlertCircle, Briefcase } from 'lucide-react';
import { db, staticData } from '@/lib/store';
import { Card, Badge, Button, Input, Select, StatCard, SectionHeader, Avatar, DataTable, EmptyState, ProgressBar } from '@/components/ui';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/context/ToastContext';
import { useNavigate } from 'react-router-dom';
import { secureToken } from '@/lib/crypto';
import type { Student } from '@/types';

export function StudentsPage() {
  const { show } = useToast();
  const navigate = useNavigate();
  const [students, setStudents] = useState(db.getStudents());
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [advFilter, setAdvFilter] = useState('');
  const [viewStudent, setViewStudent] = useState<Student | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [newStudent, setNewStudent] = useState({ name: '', dept: 'CSE', section: 'A', cgpa: '8.0', attendance: '85', phone: '', email: '' });

  const filtered = useMemo(() => {
    let r = students;
    if (search) r = r.filter(s => s.name.toLowerCase().includes(search.toLowerCase()) || s.registerNo.toLowerCase().includes(search.toLowerCase()));
    if (deptFilter) r = r.filter(s => s.departmentCode === deptFilter);
    if (advFilter === 'below75') r = r.filter(s => s.attendance < 75);
    if (advFilter === 'cgpa9') r = r.filter(s => s.cgpa >= 9);
    if (advFilter === 'arrears') r = r.filter(s => s.arrearCount > 0);
    if (advFilter === 'noarrears') r = r.filter(s => s.arrearCount === 0);
    if (advFilter === 'placed') r = r.filter(s => s.placementStatus === 'placed');
    if (advFilter === 'notplaced') r = r.filter(s => s.placementStatus === 'not_placed' && s.year >= 3);
    if (advFilter === 'hostel') r = r.filter(s => s.hostelBlock);
    if (advFilter === 'transport') r = r.filter(s => s.busNo);
    if (advFilter === 'feepending') r = r.filter(s => s.attendance < 50);
    if (advFilter === 'eligible') r = r.filter(s => s.cgpa >= 7 && s.arrearCount === 0);
    return r;
  }, [students, search, deptFilter, advFilter]);

  const handleAdd = () => {
    if (!newStudent.name.trim()) { show('error', 'Name is required.'); return; }
    const dept = staticData.DEPARTMENTS.find(d => d.code === newStudent.dept)!;
    const count = students.filter(s => s.departmentCode === newStudent.dept).length + 1;
    const regNo = `TSAMS23${newStudent.dept}${String(count).padStart(3, '0')}`;
    const student: Student = {
      id: `STU${String(students.length + 1).padStart(4, '0')}`,
      registerNo: regNo,
      name: newStudent.name,
      departmentCode: newStudent.dept,
      departmentName: dept.fullName,
      batch: '2023-2027', admissionYear: 2023, year: 4, semester: 7, section: newStudent.section,
      cgpa: parseFloat(newStudent.cgpa), attendance: parseInt(newStudent.attendance), arrearCount: 0,
      status: 'active', email: newStudent.email || `${regNo.toLowerCase()}@smartams.edu.in`, phone: newStudent.phone || '+919800000000',
      bloodGroup: 'O+', gender: 'Male', dob: '2002-01-01', address: 'Salem, Tamil Nadu',
      parentName: 'Parent', parentPhone: '+919800000000', guardianRelation: 'Father',
      photoColor: '#3366ff', placementStatus: 'not_placed', tenthMarks: 80, twelfthMarks: 80,
      skills: [], certifications: [], projects: [], internships: [], achievements: [],
      semesterResults: [], cardToken: secureToken(regNo), cardActive: true,
      readinessScore: { academics: 24, technical: 10, aptitude: 8, communication: 8, projects: 0, internships: 0, training: 2 },
    };
    db.addStudent(student);
    setStudents(db.getStudents());
    setAddOpen(false);
    setNewStudent({ name: '', dept: 'CSE', section: 'A', cgpa: '8.0', attendance: '85', phone: '', email: '' });
    show('success', `Student added: ${regNo}`);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div><h1 className="font-display text-2xl font-bold text-navy-900">Students</h1><p className="text-sm text-gray-500">{students.length} total students</p></div>
        <Button variant="primary" icon={<Plus className="w-4 h-4" />} onClick={() => setAddOpen(true)}>Add Student</Button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={<Users className="w-5 h-5" />} label="Total" value={students.length} color="royal" />
        <StatCard icon={<AlertCircle className="w-5 h-5" />} label="With Arrears" value={students.filter(s => s.arrearCount > 0).length} color="error" />
        <StatCard icon={<Calendar className="w-5 h-5" />} label="Below 75% Att" value={students.filter(s => s.attendance < 75).length} color="warning" />
        <StatCard icon={<Briefcase className="w-5 h-5" />} label="Placed" value={students.filter(s => s.placementStatus === 'placed').length} color="success" />
      </div>

      <Card className="p-4">
        <div className="flex gap-3 flex-wrap mb-4">
          <div className="flex-1 min-w-[200px] relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input placeholder="Search by name or register number..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
          </div>
          <Select value={deptFilter} onChange={e => setDeptFilter(e.target.value)} className="w-40"><option value="">All Departments</option>{staticData.DEPARTMENTS.map(d => <option key={d.code} value={d.code}>{d.code}</option>)}</Select>
          <Select value={advFilter} onChange={e => setAdvFilter(e.target.value)} className="w-48">
            <option value="">Advanced Filters</option>
            <option value="below75">Attendance Below 75%</option>
            <option value="cgpa9">CGPA Above 9</option>
            <option value="arrears">Students with Arrears</option>
            <option value="noarrears">Without Arrears</option>
            <option value="placed">Placed</option>
            <option value="notplaced">Not Placed</option>
            <option value="hostel">Hostel Students</option>
            <option value="transport">Transport Students</option>
            <option value="eligible">Placement Eligible</option>
          </Select>
        </div>

        <DataTable
          columns={[
            { key: 'name', label: 'Student', render: (s: Student) => <div className="flex items-center gap-2"><Avatar name={s.name} color={s.photoColor} size="sm" /><div><p className="font-medium text-navy-900">{s.name}</p><p className="text-xs text-gray-500">{s.registerNo}</p></div></div> },
            { key: 'departmentCode', label: 'Dept' },
            { key: 'year', label: 'Year', render: (s: Student) => `Y${s.year} S${s.semester}` },
            { key: 'cgpa', label: 'CGPA', render: (s: Student) => <span className="font-medium">{s.cgpa}</span> },
            { key: 'attendance', label: 'Att%', render: (s: Student) => <Badge variant={s.attendance >= 75 ? 'success' : 'error'}>{s.attendance}%</Badge> },
            { key: 'arrearCount', label: 'Arrears', render: (s: Student) => <Badge variant={s.arrearCount === 0 ? 'success' : 'error'}>{s.arrearCount}</Badge> },
            { key: 'placementStatus', label: 'Placement', render: (s: Student) => <Badge variant={s.placementStatus === 'placed' ? 'success' : s.placementStatus === 'in_process' ? 'warning' : 'default'}>{s.placementStatus === 'placed' ? 'Placed' : s.placementStatus === 'in_process' ? 'In Process' : 'N/A'}</Badge> },
            { key: 'actions', label: '', render: (s: Student) => <Button size="sm" variant="ghost" icon={<Eye className="w-3.5 h-3.5" />} onClick={(e) => { e.stopPropagation(); navigate(`/dashboard/student-360?reg=${s.registerNo}`); }}>View</Button> },
          ]}
          data={filtered}
          onRowClick={(s) => setViewStudent(s)}
          emptyMessage="No students match your filters"
        />
      </Card>

      {/* Add student modal */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add New Student" size="lg"
        footer={<><Button variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button><Button variant="primary" onClick={handleAdd}>Add Student</Button></>}
      >
        <div className="grid md:grid-cols-2 gap-4">
          <Input label="Full Name" value={newStudent.name} onChange={e => setNewStudent({ ...newStudent, name: e.target.value })} placeholder="Enter student name" />
          <Select label="Department" value={newStudent.dept} onChange={e => setNewStudent({ ...newStudent, dept: e.target.value })}>{staticData.DEPARTMENTS.map(d => <option key={d.code} value={d.code}>{d.fullName}</option>)}</Select>
          <Select label="Section" value={newStudent.section} onChange={e => setNewStudent({ ...newStudent, section: e.target.value })}><option value="A">A</option><option value="B">B</option></Select>
          <Input label="CGPA" type="number" step="0.01" value={newStudent.cgpa} onChange={e => setNewStudent({ ...newStudent, cgpa: e.target.value })} />
          <Input label="Attendance %" type="number" value={newStudent.attendance} onChange={e => setNewStudent({ ...newStudent, attendance: e.target.value })} />
          <Input label="Phone" value={newStudent.phone} onChange={e => setNewStudent({ ...newStudent, phone: e.target.value })} placeholder="+91..." />
          <Input label="Email" value={newStudent.email} onChange={e => setNewStudent({ ...newStudent, email: e.target.value })} placeholder="student@smartams.edu.in" />
        </div>
        <p className="text-xs text-gray-400 mt-4">A unique Register Number and Smart ID card token will be auto-generated.</p>
      </Modal>

      {/* View student modal */}
      <Modal open={!!viewStudent} onClose={() => setViewStudent(null)} title="Student Details" size="lg"
        footer={<Button variant="primary" onClick={() => { if (viewStudent) navigate(`/dashboard/student-360?reg=${viewStudent.registerNo}`); }}>View 360° Profile</Button>}
      >
        {viewStudent && (
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <Avatar name={viewStudent.name} color={viewStudent.photoColor} size="xl" />
              <div><h3 className="font-display text-xl font-bold text-navy-900">{viewStudent.name}</h3><p className="text-sm text-gray-500">{viewStudent.registerNo}</p><div className="flex gap-2 mt-2"><Badge variant="info">{viewStudent.departmentCode}</Badge><Badge variant="navy">Year {viewStudent.year}</Badge></div></div>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[['CGPA', viewStudent.cgpa], ['Attendance', `${viewStudent.attendance}%`], ['Arrears', viewStudent.arrearCount], ['Batch', viewStudent.batch]].map(([l, v]) => (
                <Card key={l} className="p-3 text-center"><p className="text-xs text-gray-500">{l}</p><p className="font-bold text-navy-900">{v}</p></Card>
              ))}
            </div>
            <div className="grid md:grid-cols-2 gap-3 text-sm">
              {[['Email', viewStudent.email], ['Phone', viewStudent.phone], ['Blood Group', viewStudent.bloodGroup], ['Section', viewStudent.section], ['Hostel', viewStudent.hostelBlock || 'N/A'], ['Bus', viewStudent.busNo || 'N/A']].map(([l, v]) => (
                <div key={l} className="flex justify-between py-1 border-b border-gray-50"><span className="text-gray-500">{l}</span><span className="font-medium text-navy-900">{v}</span></div>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
