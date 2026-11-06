import { useMemo, useState } from 'react';
import { ArrowLeft, Search, UserSearch, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { db } from '@/lib/store';
import { Avatar, Button, Card, EmptyState, Input } from '@/components/ui';
import { Student360Profile } from '@/pages/dashboard/Student360Page';

const PARENTS_TABS = [
  'Overview', 'Personal', 'Academics', 'Attendance', 'Marks', 'Results',
  'Fees', 'Examinations', 'Assignments', 'Achievements',
];

export function ParentsPage() {
  const students = db.getStudents();
  const [searchInput, setSearchInput] = useState('');
  const [selectedReg, setSelectedReg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('Overview');

  const student = useMemo(
    () => students.find(item => item.registerNo === selectedReg) ?? null,
    [students, selectedReg],
  );

  const suggestions = searchInput.trim()
    ? students.filter(item =>
        item.registerNo.toLowerCase().includes(searchInput.trim().toLowerCase()) ||
        item.name.toLowerCase().includes(searchInput.trim().toLowerCase()),
      ).slice(0, 6)
    : [];

  const searchStudent = () => {
    const registrationNumber = searchInput.trim();
    setSelectedReg(null);
    setError('');
    setLoading(true);

    window.setTimeout(() => {
      const matchedStudent = students.find(item => item.registerNo === registrationNumber);
      if (!matchedStudent) {
        setSelectedReg(null);
        setError(registrationNumber ? `No student found with Registration Number: ${registrationNumber}` : 'Please enter a Student Registration Number.');
      } else {
        setSelectedReg(matchedStudent.registerNo);
        setActiveTab('Overview');
      }
      setLoading(false);
    }, 350);
  };

  const clearSearch = () => {
    setSearchInput('');
    setSelectedReg(null);
    setLoading(false);
    setError('');
    setActiveTab('Overview');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-navy-900 flex items-center gap-2">
            <UserSearch className="w-6 h-6 text-royal-600" /> Parents Student 360
          </h1>
          <p className="text-sm text-gray-500 mt-1">Search and view a student's complete academic profile.</p>
        </div>
        <Link to="/dashboard">
          <Button variant="outline" icon={<ArrowLeft className="w-4 h-4" />}>Back to Dashboard</Button>
        </Link>
      </div>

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
              <div className="absolute top-full left-0 right-0 mt-1 bg-white rounded-xl shadow-lg border border-gray-100 z-20 max-h-60 overflow-y-auto">
                {suggestions.map(item => (
                  <button
                    key={item.registerNo}
                    type="button"
                    onClick={() => setSearchInput(item.registerNo)}
                    className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50 border-b border-gray-50 last:border-0 text-left"
                  >
                    <Avatar name={item.name} color={item.photoColor} size="sm" />
                    <div>
                      <p className="text-sm font-medium text-navy-900">{item.name}</p>
                      <p className="text-xs text-gray-500">{item.registerNo} · {item.departmentCode}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="flex gap-2">
            <Button variant="primary" icon={<Search className="w-4 h-4" />} loading={loading} onClick={searchStudent}>Search</Button>
            <Button variant="outline" icon={<X className="w-4 h-4" />} onClick={clearSearch}>Clear</Button>
          </div>
        </div>
      </Card>

      {loading ? (
        <Card className="p-8 text-center">
          <div className="animate-spin w-8 h-8 border-4 border-royal-500 border-t-transparent rounded-full mx-auto" />
          <p className="text-sm text-gray-500 mt-3">Loading student profile...</p>
        </Card>
      ) : student ? (
        <Student360Profile student={student} activeTab={activeTab} setActiveTab={setActiveTab} tabs={PARENTS_TABS} />
      ) : (
        <Card className="p-10">
          <EmptyState icon={<UserSearch className="w-6 h-6" />} title="No Student Selected" message="Enter an existing Student Registration Number to view the complete profile." />
        </Card>
      )}
    </div>
  );
}
