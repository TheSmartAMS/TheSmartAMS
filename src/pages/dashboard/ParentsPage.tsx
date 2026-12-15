import { useMemo, useState } from 'react';
import { ArrowLeft, Search, UserSearch, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { db } from '@/lib/store';
import { useAuth } from '@/context/AuthContext';
import { Avatar, Button, Card, EmptyState, Input, PageHeader } from '@/components/ui';
import { Student360Profile } from '@/pages/dashboard/Student360Page';

const PARENTS_TABS = [
  'Overview', 'Personal', 'Academics', 'Attendance', 'Marks', 'Results',
  'Fees', 'Examinations', 'Assignments', 'Achievements',
];

export function ParentsPage() {
  const { user } = useAuth();
  const students = db.getStudents();
  const isParent = user?.role === 'parent';
  const linkedRegNo = isParent ? user?.linkedStudentRegNo || null : null;
  const [searchInput, setSearchInput] = useState(linkedRegNo || '');
  const [selectedReg, setSelectedReg] = useState<string | null>(linkedRegNo);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('Overview');

  const student = useMemo(
    () => students.find(item => item.registerNo === selectedReg) ?? null,
    [students, selectedReg],
  );

  const suggestions = useMemo(() => {
    if (isParent || !searchInput.trim()) return [];
    const q = searchInput.trim().toLowerCase();
    return students.filter(item =>
      item.registerNo.toLowerCase().includes(q) || item.name.toLowerCase().includes(q),
    ).slice(0, 6);
  }, [isParent, searchInput, students]);

  const searchStudent = () => {
    const registrationNumber = searchInput.trim().toUpperCase();
    setError('');
    if (isParent && (!linkedRegNo || registrationNumber !== linkedRegNo.toUpperCase())) {
      setSelectedReg(null);
      setError('Access denied. Enter only the registration number linked to your parent account.');
      return;
    }
    const matchedStudent = students.find(item => item.registerNo.toUpperCase() === registrationNumber);
    if (!matchedStudent) {
      setSelectedReg(null);
      setError(registrationNumber ? `No student found with Registration Number: ${registrationNumber}` : 'Please enter a Student Registration Number.');
    } else {
      setSelectedReg(matchedStudent.registerNo);
      setActiveTab('Overview');
    }
  };

  const clearSearch = () => {
    setSearchInput('');
    setSelectedReg(null);
    setError('');
    setActiveTab('Overview');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Parents Student 360"
        subtitle="Search and view a student's complete academic profile."
        icon={<UserSearch className="w-6 h-6 text-royal-600" />}
        actions={
          <Link to="/dashboard">
            <Button variant="outline" icon={<ArrowLeft className="w-4 h-4" />}>Back to Dashboard</Button>
          </Link>
        }
      />

      <Card className="p-5">
        <div className="flex flex-col sm:flex-row gap-3 sm:items-end">
          <div className="flex-1 relative">
            <Input
              label="Student Registration Number"
              placeholder="Enter Registration Number (e.g. TSAMS23CSE001)"
              value={searchInput}
              error={error}
              onChange={event => setSearchInput(event.target.value)}
              onKeyDown={event => {
                if (event.key === 'Enter') searchStudent();
              }}
            />
            {suggestions.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-navy-900 rounded-xl shadow-lg border border-gray-100 dark:border-navy-800 z-20 max-h-60 overflow-y-auto">
                {suggestions.map(item => (
                  <button
                    key={item.registerNo}
                    type="button"
                    onClick={() => setSearchInput(item.registerNo)}
                    className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50 dark:hover:bg-navy-800 border-b border-gray-50 dark:border-navy-800 last:border-0 text-left"
                  >
                    <Avatar name={item.name} color={item.photoColor} size="sm" />
                    <div>
                      <p className="text-sm font-medium text-navy-900 dark:text-white">{item.name}</p>
                      <p className="text-xs text-gray-500 dark:text-navy-300">{item.registerNo} · {item.departmentCode}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="flex gap-2">
            <Button variant="primary" icon={<Search className="w-4 h-4" />} onClick={searchStudent}>Search</Button>
            <Button variant="outline" icon={<X className="w-4 h-4" />} onClick={clearSearch}>Clear</Button>
          </div>
        </div>
      </Card>

      {student ? (
        <Student360Profile student={student} activeTab={activeTab} setActiveTab={setActiveTab} tabs={PARENTS_TABS} />
      ) : (
        <Card className="p-10">
          <EmptyState icon={<UserSearch className="w-6 h-6" />} title="No Student Selected" message="Enter an existing Student Registration Number to view the complete profile." />
        </Card>
      )}
    </div>
  );
}
