import { useEffect, useState } from 'react';
import {
  BookOpen, Search, Library, Users, Plus, ArrowRightLeft, DollarSign,
  BedDouble, Bus, BarChart3, CheckCircle2, XCircle, Download, FileText, Printer,
} from 'lucide-react';
import { db } from '@/lib/store';
import {
  Card, Badge, Button, Input, Select, StatCard, SectionHeader,
  DataTable, EmptyState, Avatar, ProgressBar, Textarea, LoadingState,
} from '@/components/ui';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/context/ToastContext';
import { EXEC_ROLES, useAuth } from '@/context/AuthContext';
import { formatDate } from '@/lib/crypto';
import {
  ChartCard, DepartmentStrengthChart, FeeCollectionChart,
  DepartmentComparisonChart, CgpaDistributionChart,
} from '@/components/charts';
import { BookRecommendationsPanel } from '@/pages/dashboard/IntelligencePages';
import type { FeeAccount } from '@/types';

export function AdmissionsPage() {
  const { show } = useToast();
  const [apps, setApps] = useState(db.getAdmissions());
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ applicantName: '', email: '', phone: '+919800000000', departmentCode: 'CSE', program: 'B.E. CSE', tenthMarks: '88', twelfthMarks: '86' });

  const handleCreate = async () => {
    if (!form.applicantName.trim() || !form.email.trim()) { show('error', 'Applicant name and email are required.'); return; }
    setSubmitting(true);
    try {
      await db.createAdmission({
        applicantName: form.applicantName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        departmentCode: form.departmentCode,
        program: form.program,
        tenthMarks: parseFloat(form.tenthMarks),
        twelfthMarks: parseFloat(form.twelfthMarks),
      });
      setApps([...db.getAdmissions()]);
      setOpen(false);
      setForm({ applicantName: '', email: '', phone: '+919800000000', departmentCode: 'CSE', program: 'B.E. CSE', tenthMarks: '88', twelfthMarks: '86' });
      show('success', 'Admission application recorded.');
    } catch (err: any) {
      show('error', err?.message || 'Failed to add application.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatus = async (id: string, status: 'verified' | 'admitted' | 'rejected') => {
    try {
      await db.updateAdmissionStatus(id, status);
      setApps([...db.getAdmissions()]);
      show('success', `Application updated to ${status}.`);
    } catch (err: any) {
      show('error', err?.message || 'Failed to update status.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="font-display text-2xl font-bold text-navy-900">Admissions</h1>
        <Button variant="primary" icon={<Plus className="w-4 h-4" />} onClick={() => setOpen(true)}>New Application</Button>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={<Users className="w-5 h-5" />} label="Applications" value={apps.length} color="royal" />
        <StatCard icon={<CheckCircle2 className="w-5 h-5" />} label="Verified" value={apps.filter(a => a.status === 'verified').length} color="success" />
        <StatCard icon={<Users className="w-5 h-5" />} label="Pending" value={apps.filter(a => a.status === 'pending').length} color="warning" />
        <StatCard icon={<CheckCircle2 className="w-5 h-5" />} label="Admitted" value={apps.filter(a => a.status === 'admitted').length} color="gold" />
      </div>
      <Card className="p-5">
        <SectionHeader title="Applications" />
        <DataTable
          columns={[
            { key: 'applicantName', label: 'Applicant' },
            { key: 'program', label: 'Program' },
            { key: 'twelfthMarks', label: '12th %', render: (r: any) => `${r.twelfthMarks}%` },
            { key: 'appliedDate', label: 'Applied' },
            { key: 'status', label: 'Status', render: (r: any) => <Badge variant={r.status === 'admitted' || r.status === 'verified' ? 'success' : r.status === 'rejected' ? 'error' : 'warning'}>{r.status}</Badge> },
            { key: 'actions', label: 'Review', render: (r: any) => (
              <div className="flex gap-1">
                {r.status === 'pending' && <Button size="sm" variant="outline" onClick={() => void handleStatus(r.id, 'verified')}>Verify</Button>}
                {r.status === 'verified' && <Button size="sm" variant="primary" onClick={() => void handleStatus(r.id, 'admitted')}>Admit</Button>}
              </div>
            ) },
          ]}
          data={apps}
        />
      </Card>
      <Modal open={open} onClose={() => setOpen(false)} title="New Admission Application"
        footer={<><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button variant="primary" loading={submitting} onClick={() => void handleCreate()}>Submit</Button></>}
      >
        <div className="grid md:grid-cols-2 gap-4">
          <Input label="Applicant Name" value={form.applicantName} onChange={e => setForm({ ...form, applicantName: e.target.value })} />
          <Input label="Email" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
          <Input label="Phone" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
          <Select label="Department" value={form.departmentCode} onChange={e => setForm({ ...form, departmentCode: e.target.value, program: `B.E. ${e.target.value}` })}>{db.getDepartments().map(d => <option key={d.code} value={d.code}>{d.code}</option>)}</Select>
          <Input label="10th %" type="number" value={form.tenthMarks} onChange={e => setForm({ ...form, tenthMarks: e.target.value })} />
          <Input label="12th %" type="number" value={form.twelfthMarks} onChange={e => setForm({ ...form, twelfthMarks: e.target.value })} />
        </div>
      </Modal>
    </div>
  );
}

export function FeesPage() {
  const { user } = useAuth();
  const { show } = useToast();
  const [accounts, setAccounts] = useState(db.getFeeAccounts());
  const [payments, setPayments] = useState(db.getFeePayments());
  const [payModal, setPayModal] = useState<FeeAccount | null>(null);
  const [payForm, setPayForm] = useState({ component: 'lab' as 'tuition' | 'exam' | 'library' | 'lab' | 'hostel' | 'transport', amount: '3000', mode: 'UPI' });
  const money = (amount: number) => `₹${amount.toLocaleString('en-IN')}`;

  const handlePay = async () => {
    if (!payModal) return;
    try {
      await db.payFee(payModal.studentRegNo, {
        component: payForm.component,
        amount: parseInt(payForm.amount, 10),
        mode: payForm.mode,
      });
      setAccounts([...db.getFeeAccounts()]);
      setPayments([...db.getFeePayments()]);
      setPayModal(null);
      show('success', `Recorded payment of ${money(parseInt(payForm.amount, 10))} for ${payModal.studentRegNo}`);
    } catch (err: any) {
      show('error', err?.message || 'Payment failed.');
    }
  };

  if (user?.role === 'student') {
    const student = db.getStudent(user.linkedStudentRegNo || '');
    const acct = accounts.find(a => a.studentRegNo === user.linkedStudentRegNo);
    if (!student || !acct) {
      return <Card className="p-10"><EmptyState icon={<DollarSign className="w-6 h-6" />} title="Fee Account Not Found" message="No fee account is linked to your registration number." /></Card>;
    }

    const breakdown = [
      { key: 'tuition', name: 'Tuition Fees', total: acct.tuitionTotal, paid: acct.tuitionPaid },
      { key: 'hostel', name: 'Hostel Fees', total: acct.hostelTotal, paid: acct.hostelPaid },
      { key: 'transport', name: 'Transport Fees', total: acct.transportTotal, paid: acct.transportPaid },
      { key: 'exam', name: 'Examination Fees', total: acct.examTotal, paid: acct.examPaid },
      { key: 'library', name: 'Library Fees', total: acct.libraryTotal, paid: acct.libraryPaid },
      { key: 'lab', name: 'Lab Fees', total: acct.labTotal, paid: acct.labPaid },
    ];
    const total = breakdown.reduce((a, b) => a + b.total, 0);
    const paid = breakdown.reduce((a, b) => a + b.paid, 0);
    const pending = Math.max(0, total - paid);
    const progress = total > 0 ? Math.round((paid / total) * 100) : 0;

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div><h1 className="font-display text-2xl font-bold text-navy-900">My Fees</h1><p className="text-sm text-gray-500 mt-1">Database-backed student fee account</p></div>
          <div className="flex gap-2">
            {pending > 0 && <Button variant="primary" onClick={() => setPayModal(acct)}>Pay Pending Fee</Button>}
            <Button variant="outline" icon={<Download className="w-4 h-4" />} onClick={() => window.print()}>Download Receipt</Button>
          </div>
        </div>
        <Card className="p-5">
          <div className="flex items-center gap-4">
            <Avatar name={student.name} color={student.photoColor} size="lg" />
            <div><h2 className="font-display text-lg font-bold text-navy-900">{student.name}</h2><p className="text-sm text-royal-600 font-medium">{student.registerNo} · {student.departmentName}</p></div>
          </div>
        </Card>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard icon={<DollarSign className="w-5 h-5" />} label="Total Fees" value={money(total)} color="royal" />
          <StatCard icon={<CheckCircle2 className="w-5 h-5" />} label="Paid Amount" value={money(paid)} color="success" />
          <StatCard icon={<XCircle className="w-5 h-5" />} label="Pending Amount" value={money(pending)} color={pending > 0 ? 'error' : 'success'} />
          <StatCard icon={<BarChart3 className="w-5 h-5" />} label="Status" value={pending > 0 ? 'Partially Paid' : 'Fully Paid'} color={pending > 0 ? 'warning' : 'success'} />
        </div>
        <Card className="p-5"><ProgressBar value={progress} label={`Payment Progress (${progress}%)`} /></Card>
        <Card className="p-5">
          <SectionHeader title="Fee Breakdown" />
          <DataTable
            columns={[
              { key: 'name', label: 'Component' },
              { key: 'total', label: 'Total', render: r => money(r.total) },
              { key: 'paid', label: 'Paid', render: r => <span className="text-success-600">{money(r.paid)}</span> },
              { key: 'pending', label: 'Pending', render: r => <span className="text-error-600">{money(Math.max(0, r.total - r.paid))}</span> },
            ]}
            data={breakdown}
          />
        </Card>
        <Card className="p-4">
          <SectionHeader title="Payment History" />
          <DataTable
            columns={[
              { key: 'paidAt', label: 'Date', render: row => formatDate(row.paidAt) },
              { key: 'transactionId', label: 'Transaction ID' },
              { key: 'component', label: 'Component' },
              { key: 'mode', label: 'Mode' },
              { key: 'amount', label: 'Amount', render: row => money(row.amount) },
            ]}
            data={payments}
            emptyMessage="No payment history found"
          />
        </Card>
        <Modal open={!!payModal} onClose={() => setPayModal(null)} title="Record Fee Payment"
          footer={<><Button variant="outline" onClick={() => setPayModal(null)}>Cancel</Button><Button variant="primary" onClick={() => void handlePay()}>Confirm Payment</Button></>}
        >
          <div className="space-y-4">
            <Select label="Component" value={payForm.component} onChange={e => setPayForm({ ...payForm, component: e.target.value as any })}>
              <option value="tuition">Tuition</option><option value="hostel">Hostel</option><option value="transport">Transport</option><option value="exam">Exam</option><option value="library">Library</option><option value="lab">Lab</option>
            </Select>
            <Input label="Amount (₹)" type="number" value={payForm.amount} onChange={e => setPayForm({ ...payForm, amount: e.target.value })} />
            <Select label="Mode" value={payForm.mode} onChange={e => setPayForm({ ...payForm, mode: e.target.value })}><option value="UPI">UPI</option><option value="Net Banking">Net Banking</option><option value="Bank Transfer">Bank Transfer</option></Select>
          </div>
        </Modal>
      </div>
    );
  }

  const totalFees = accounts.reduce((s, a) => s + a.tuitionTotal + a.examTotal + a.libraryTotal + a.labTotal + a.hostelTotal + a.transportTotal, 0);
  const collectedFees = accounts.reduce((s, a) => s + a.tuitionPaid + a.examPaid + a.libraryPaid + a.labPaid + a.hostelPaid + a.transportPaid, 0);
  const pct = totalFees ? Math.round((collectedFees / totalFees) * 100) : 0;

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-navy-900">Fee Management</h1>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={<DollarSign className="w-5 h-5" />} label="Total Fees" value={`₹${(totalFees / 10000000).toFixed(2)}Cr`} color="royal" />
        <StatCard icon={<CheckCircle2 className="w-5 h-5" />} label="Collected" value={`₹${(collectedFees / 10000000).toFixed(2)}Cr`} color="success" />
        <StatCard icon={<XCircle className="w-5 h-5" />} label="Pending" value={`₹${((totalFees - collectedFees) / 100000).toFixed(1)}L`} color="error" />
        <StatCard icon={<BarChart3 className="w-5 h-5" />} label="Collection %" value={`${pct}%`} color="gold" />
      </div>
      <Card className="p-4">
        <SectionHeader title="Student Fee Accounts" />
        <DataTable
          columns={[
            { key: 'studentName', label: 'Student', render: (a: FeeAccount) => <div><p className="font-medium">{a.studentName}</p><p className="text-xs text-gray-500">{a.studentRegNo}</p></div> },
            { key: 'departmentCode', label: 'Dept' },
            { key: 'total', label: 'Total', render: (a: FeeAccount) => money(a.tuitionTotal + a.examTotal + a.libraryTotal + a.labTotal + a.hostelTotal + a.transportTotal) },
            { key: 'paid', label: 'Paid', render: (a: FeeAccount) => money(a.tuitionPaid + a.examPaid + a.libraryPaid + a.labPaid + a.hostelPaid + a.transportPaid) },
            { key: 'pending', label: 'Pending', render: (a: FeeAccount) => {
              const p = (a.tuitionTotal + a.examTotal + a.libraryTotal + a.labTotal + a.hostelTotal + a.transportTotal) - (a.tuitionPaid + a.examPaid + a.libraryPaid + a.labPaid + a.hostelPaid + a.transportPaid);
              return <Badge variant={p === 0 ? 'success' : 'warning'}>{p === 0 ? 'Clear' : money(p)}</Badge>;
            } },
            { key: 'action', label: '', render: (a: FeeAccount) => <Button size="sm" variant="outline" onClick={() => setPayModal(a)}>Collect</Button> },
          ]}
          data={accounts.slice(0, 30)}
        />
      </Card>
      <Modal open={!!payModal} onClose={() => setPayModal(null)} title={`Collect Fee — ${payModal?.studentRegNo || ''}`}
        footer={<><Button variant="outline" onClick={() => setPayModal(null)}>Cancel</Button><Button variant="primary" onClick={() => void handlePay()}>Record Payment</Button></>}
      >
        <div className="space-y-4">
          <Select label="Component" value={payForm.component} onChange={e => setPayForm({ ...payForm, component: e.target.value as any })}>
            <option value="tuition">Tuition</option><option value="hostel">Hostel</option><option value="transport">Transport</option><option value="exam">Exam</option><option value="library">Library</option><option value="lab">Lab</option>
          </Select>
          <Input label="Amount (₹)" type="number" value={payForm.amount} onChange={e => setPayForm({ ...payForm, amount: e.target.value })} />
          <Select label="Mode" value={payForm.mode} onChange={e => setPayForm({ ...payForm, mode: e.target.value })}><option value="UPI">UPI</option><option value="Net Banking">Net Banking</option><option value="Bank Transfer">Bank Transfer</option></Select>
        </div>
      </Modal>
    </div>
  );
}

export function LibraryPage() {
  const { show } = useToast();
  const { user } = useAuth();
  const [search, setSearch] = useState('');
  const [issueOpen, setIssueOpen] = useState(false);
  const [bookOpen, setBookOpen] = useState(false);
  const [issueBook, setIssueBook] = useState('');
  const [issueStudent, setIssueStudent] = useState('');
  const [bookForm, setBookForm] = useState({ title: '', author: '', isbn: '', category: 'Computer Science', copies: '5', shelf: 'A-12' });
  const [issues, setIssues] = useState(db.getBookIssues());
  const [books, setBooks] = useState(db.getBooks());
  const [recStudentReg, setRecStudentReg] = useState(db.getStudents()[0]?.registerNo || '');

  if (user?.role === 'student') {
    const student = db.getStudent(user.linkedStudentRegNo || '');
    const studentIssues = student ? issues.filter(issue => issue.studentRegNo === student.registerNo) : [];
    return (
      <div className="space-y-6">
        <div><h1 className="font-display text-2xl font-bold text-navy-900">My Library</h1><p className="text-sm text-gray-500">Books borrowed by {student?.registerNo || 'your account'}</p></div>
        {student && <BookRecommendationsPanel registerNo={student.registerNo} />}
        {!student ? <Card className="p-10"><EmptyState icon={<Library className="w-6 h-6" />} title="Student record not found" message="No student profile is linked to this account." /></Card> : (
          <Card className="p-4"><SectionHeader title="Borrowed Books" />
            <div className="space-y-3">{studentIssues.length ? studentIssues.map(issue => <div key={issue.id} className="rounded-xl border border-gray-100 p-4 flex justify-between gap-3"><div><p className="font-medium text-navy-900">{issue.bookTitle}</p><p className="text-xs text-gray-500 mt-1">Issued: {issue.issueDate} · Due: {issue.dueDate}</p><p className="text-xs text-gray-400 mt-1">Fine: ₹{issue.fine}</p></div><Badge variant={issue.status === 'returned' ? 'success' : issue.status === 'overdue' ? 'error' : 'warning'}>{issue.status}</Badge></div>) : <EmptyState icon={<BookOpen className="w-6 h-6" />} title="No borrowed books" message="There are no library records for this student." />}</div>
          </Card>
        )}
      </div>
    );
  }

  const filteredBooks = books.filter(b => b.title.toLowerCase().includes(search.toLowerCase()) || b.author.toLowerCase().includes(search.toLowerCase()));

  const handleIssue = async () => {
    if (!issueBook || !issueStudent) { show('error', 'Select both book and student.'); return; }
    try {
      const issued = await db.issueBook(issueBook, issueStudent);
      setIssues([...db.getBookIssues()]);
      setBooks([...db.getBooks()]);
      show('success', `Book issued: ${issued.bookTitle} to ${issued.studentName}`);
      setIssueOpen(false); setIssueBook(''); setIssueStudent('');
    } catch (err: any) {
      show('error', err?.message || 'Failed to issue book.');
    }
  };

  const handleReturn = async (issueId: string) => {
    try {
      await db.returnBook(issueId);
      setIssues([...db.getBookIssues()]);
      setBooks([...db.getBooks()]);
      show('success', 'Book returned.');
    } catch (err: any) {
      show('error', err?.message || 'Failed to return book.');
    }
  };

  const handleAddBook = async () => {
    if (!bookForm.title.trim() || !bookForm.author.trim()) { show('error', 'Title and author are required.'); return; }
    try {
      await db.addBook({
        title: bookForm.title.trim(),
        author: bookForm.author.trim(),
        isbn: bookForm.isbn.trim() || '978-0000000000',
        category: bookForm.category,
        copies: parseInt(bookForm.copies, 10) || 1,
        shelf: bookForm.shelf,
      });
      setBooks([...db.getBooks()]);
      setBookOpen(false);
      setBookForm({ title: '', author: '', isbn: '', category: 'Computer Science', copies: '5', shelf: 'A-12' });
      show('success', 'Book added to catalog.');
    } catch (err: any) {
      show('error', err?.message || 'Failed to add book.');
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-navy-900">Library Management</h1>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={<BookOpen className="w-5 h-5" />} label="Total Books" value={books.length} color="royal" />
        <StatCard icon={<ArrowRightLeft className="w-5 h-5" />} label="Issued" value={issues.filter(i => i.status === 'issued').length} color="warning" />
        <StatCard icon={<CheckCircle2 className="w-5 h-5" />} label="Returned" value={issues.filter(i => i.status === 'returned').length} color="success" />
        <StatCard icon={<Users className="w-5 h-5" />} label="Visits Today" value={db.getLibraryVisits().length} color="navy" />
      </div>
      {recStudentReg && (
        <div className="space-y-3">
          <div className="flex items-center justify-end">
            <Select value={recStudentReg} onChange={e => setRecStudentReg(e.target.value)} className="w-72">
              {db.getStudents().map(s => <option key={s.registerNo} value={s.registerNo}>Recommend for: {s.registerNo} · {s.name}</option>)}
            </Select>
          </div>
          <BookRecommendationsPanel registerNo={recStudentReg} />
        </div>
      )}
      <div className="grid lg:grid-cols-2 gap-5">
        <Card className="p-4">
          <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
            <SectionHeader title="Book Catalog" />
            <div className="flex gap-2">
              <Button size="sm" variant="outline" icon={<Plus className="w-3.5 h-3.5" />} onClick={() => setBookOpen(true)}>Add Book</Button>
              <Button size="sm" variant="primary" icon={<Plus className="w-3.5 h-3.5" />} onClick={() => setIssueOpen(true)}>Issue Book</Button>
            </div>
          </div>
          <Input className="mb-3" leftIcon={<Search className="w-4 h-4" />} placeholder="Search books..." value={search} onChange={e => setSearch(e.target.value)} />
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
                <div className="flex items-start justify-between"><div><p className="text-sm font-medium text-navy-900">{i.bookTitle}</p><p className="text-xs text-gray-500">{i.studentName} · {i.studentRegNo}</p><p className="text-xs text-gray-400">Due: {i.dueDate}{i.fine > 0 ? ` · Fine: ₹${i.fine}` : ''}</p></div>
                <div><Badge variant={i.status === 'returned' ? 'success' : i.status === 'overdue' ? 'error' : 'warning'}>{i.status}</Badge>{i.status === 'issued' && <Button size="sm" variant="ghost" className="mt-1" onClick={() => void handleReturn(i.id)}>Return</Button>}</div></div>
              </div>
            ))}
          </div>
        </Card>
      </div>
      <Modal open={issueOpen} onClose={() => setIssueOpen(false)} title="Issue Book" footer={<><Button variant="outline" onClick={() => setIssueOpen(false)}>Cancel</Button><Button variant="primary" onClick={() => void handleIssue()}>Issue Book</Button></>}>
        <div className="space-y-4">
          <Select label="Book" value={issueBook} onChange={e => setIssueBook(e.target.value)}><option value="">Select book...</option>{books.filter(b => b.available > 0).map(b => <option key={b.id} value={b.id}>{b.title} ({b.available} avail)</option>)}</Select>
          <Select label="Student" value={issueStudent} onChange={e => setIssueStudent(e.target.value)}><option value="">Select student...</option>{db.getStudents().map(s => <option key={s.registerNo} value={s.registerNo}>{s.name} ({s.registerNo})</option>)}</Select>
        </div>
      </Modal>
      <Modal open={bookOpen} onClose={() => setBookOpen(false)} title="Add Book to Catalog" footer={<><Button variant="outline" onClick={() => setBookOpen(false)}>Cancel</Button><Button variant="primary" onClick={() => void handleAddBook()}>Save Book</Button></>}>
        <div className="space-y-4">
          <Input label="Title" value={bookForm.title} onChange={e => setBookForm({ ...bookForm, title: e.target.value })} />
          <Input label="Author" value={bookForm.author} onChange={e => setBookForm({ ...bookForm, author: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="ISBN" value={bookForm.isbn} onChange={e => setBookForm({ ...bookForm, isbn: e.target.value })} />
            <Input label="Category" value={bookForm.category} onChange={e => setBookForm({ ...bookForm, category: e.target.value })} />
            <Input label="Copies" type="number" value={bookForm.copies} onChange={e => setBookForm({ ...bookForm, copies: e.target.value })} />
            <Input label="Shelf" value={bookForm.shelf} onChange={e => setBookForm({ ...bookForm, shelf: e.target.value })} />
          </div>
        </div>
      </Modal>
    </div>
  );
}

export function HostelPage() {
  const { show } = useToast();
  const { user } = useAuth();
  const [hostels, setHostels] = useState(db.getHostels());
  const [students, setStudents] = useState(db.getStudents());
  const [allocOpen, setAllocOpen] = useState(false);
  const [allocForm, setAllocForm] = useState({ studentRegNo: students[0]?.registerNo || '', block: 'Block-A', room: '105' });

  if (user?.role === 'student') {
    const student = db.getStudent(user.linkedStudentRegNo || '');
    if (!student || !student.hostelBlock || !student.hostelRoom) return <Card className="p-10"><EmptyState icon={<BedDouble className="w-6 h-6" />} title="No hostel allocation" message="No hostel room is assigned to your account." /></Card>;
    return (
      <div className="space-y-6"><h1 className="font-display text-2xl font-bold text-navy-900">My Hostel</h1><Card className="p-5"><div className="grid sm:grid-cols-3 gap-4"><div><p className="text-xs text-gray-400">Block</p><p className="font-bold text-navy-900">{student.hostelBlock}</p></div><div><p className="text-xs text-gray-400">Room</p><p className="font-bold text-navy-900">{student.hostelRoom}</p></div><div><p className="text-xs text-gray-400">Hostel Fee</p><p className="font-bold text-navy-900">₹45,000</p></div></div></Card></div>
    );
  }

  const residents = students.filter(s => s.hostelBlock);
  const handleAllocate = async () => {
    try {
      await db.allocateHostel(allocForm.studentRegNo, allocForm.block, allocForm.room);
      setHostels([...db.getHostels()]);
      setStudents([...db.getStudents()]);
      setAllocOpen(false);
      show('success', `Allocated ${allocForm.block} Room ${allocForm.room} to ${allocForm.studentRegNo}`);
    } catch (err: any) {
      show('error', err?.message || 'Failed to allocate hostel.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="font-display text-2xl font-bold text-navy-900">Hostel Management</h1>
        <Button variant="primary" icon={<Plus className="w-4 h-4" />} onClick={() => setAllocOpen(true)}>Allocate Room</Button>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={<BedDouble className="w-5 h-5" />} label="Residents" value={residents.length} color="royal" />
        <StatCard icon={<CheckCircle2 className="w-5 h-5" />} label="Total Capacity" value={hostels.reduce((a, h) => a + h.capacity, 0)} color="success" />
        <StatCard icon={<Users className="w-5 h-5" />} label="Occupied Beds" value={hostels.reduce((a, h) => a + h.occupied, 0)} color="warning" />
        <StatCard icon={<BedDouble className="w-5 h-5" />} label="Blocks" value={hostels.length} color="navy" />
      </div>
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {hostels.map(h => (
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
            { key: 'status', label: 'Status', render: () => <Badge variant="success">Allocated</Badge> },
          ]}
          data={residents.slice(0, 30)}
        />
      </Card>
      <Modal open={allocOpen} onClose={() => setAllocOpen(false)} title="Allocate Hostel Room"
        footer={<><Button variant="outline" onClick={() => setAllocOpen(false)}>Cancel</Button><Button variant="primary" onClick={() => void handleAllocate()}>Allocate</Button></>}
      >
        <div className="space-y-4">
          <Select label="Student" value={allocForm.studentRegNo} onChange={e => setAllocForm({ ...allocForm, studentRegNo: e.target.value })}>{students.map(s => <option key={s.registerNo} value={s.registerNo}>{s.registerNo} · {s.name}</option>)}</Select>
          <Select label="Hostel Block" value={allocForm.block} onChange={e => setAllocForm({ ...allocForm, block: e.target.value })}>{hostels.map(h => <option key={h.block} value={h.block}>{h.block} ({h.type} — {h.occupied}/{h.capacity})</option>)}</Select>
          <Input label="Room Number" value={allocForm.room} onChange={e => setAllocForm({ ...allocForm, room: e.target.value })} />
        </div>
      </Modal>
    </div>
  );
}

export function TransportPage() {
  const { show } = useToast();
  const { user } = useAuth();
  const [buses, setBuses] = useState(db.getBuses());
  const [students, setStudents] = useState(db.getStudents());
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ studentRegNo: students[0]?.registerNo || '', busNo: 'BUS-01', stop: 'Main Bus Stand' });

  if (user?.role === 'student') {
    const student = db.getStudent(user.linkedStudentRegNo || '');
    if (!student || !student.busNo) return <Card className="p-10"><EmptyState icon={<Bus className="w-6 h-6" />} title="No transport allocation" message="No bus route is assigned to your account." /></Card>;
    const bus = buses.find(item => item.busNo === student.busNo);
    return (
      <div className="space-y-6"><h1 className="font-display text-2xl font-bold text-navy-900">My Transport</h1><Card className="p-5"><div className="grid sm:grid-cols-2 gap-5"><div><p className="text-xs text-gray-400">Bus</p><p className="font-bold text-navy-900">{student.busNo}</p></div><div><p className="text-xs text-gray-400">Route</p><p className="font-medium">{student.busRoute || bus?.route || '-'}</p></div><div><p className="text-xs text-gray-400">Assigned Stop</p><p className="font-medium">{student.busStop || '-'}</p></div><div><p className="text-xs text-gray-400">Driver</p><p className="font-medium">{bus?.driver || '-'}</p></div></div></Card></div>
    );
  }

  const handleAssign = async () => {
    try {
      await db.assignBus(form.studentRegNo, form.busNo, form.stop);
      setBuses([...db.getBuses()]);
      setStudents([...db.getStudents()]);
      setOpen(false);
      show('success', `Assigned ${form.studentRegNo} to ${form.busNo}`);
    } catch (err: any) {
      show('error', err?.message || 'Failed to assign transport.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="font-display text-2xl font-bold text-navy-900">Transport Management</h1>
        <Button variant="primary" icon={<Plus className="w-4 h-4" />} onClick={() => setOpen(true)}>Assign Bus</Button>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={<Bus className="w-5 h-5" />} label="Total Buses" value={buses.length} color="royal" />
        <StatCard icon={<Users className="w-5 h-5" />} label="Assigned Students" value={students.filter(s => s.busNo).length} color="navy" />
        <StatCard icon={<CheckCircle2 className="w-5 h-5" />} label="Occupied Seats" value={buses.reduce((a, b) => a + b.occupied, 0)} color="success" />
        <StatCard icon={<Bus className="w-5 h-5" />} label="Total Capacity" value={buses.reduce((a, b) => a + b.capacity, 0)} color="gold" />
      </div>
      <div className="space-y-3">
        {buses.map(b => (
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
      <Modal open={open} onClose={() => setOpen(false)} title="Assign Bus Route"
        footer={<><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button variant="primary" onClick={() => void handleAssign()}>Assign</Button></>}
      >
        <div className="space-y-4">
          <Select label="Student" value={form.studentRegNo} onChange={e => setForm({ ...form, studentRegNo: e.target.value })}>{students.map(s => <option key={s.registerNo} value={s.registerNo}>{s.registerNo} · {s.name}</option>)}</Select>
          <Select label="Bus" value={form.busNo} onChange={e => {
            const bus = buses.find(b => b.busNo === e.target.value);
            setForm({ ...form, busNo: e.target.value, stop: bus?.stops[0] || form.stop });
          }}>{buses.map(b => <option key={b.busNo} value={b.busNo}>{b.busNo} — {b.route}</option>)}</Select>
          <Input label="Stop" value={form.stop} onChange={e => setForm({ ...form, stop: e.target.value })} />
        </div>
      </Modal>
    </div>
  );
}

export function InventoryPage() {
  const { show } = useToast();
  const [items, setItems] = useState(db.getInventory());
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', category: 'Computers', assetId: '', location: 'Computer Lab-1', condition: 'good' as 'good' | 'fair' | 'damaged', quantity: '1' });

  const handleAdd = async () => {
    if (!form.name.trim() || !form.assetId.trim()) { show('error', 'Item name and Asset ID are required.'); return; }
    try {
      await db.addInventory({
        name: form.name.trim(),
        category: form.category,
        assetId: form.assetId.trim().toUpperCase(),
        location: form.location,
        condition: form.condition,
        quantity: parseInt(form.quantity, 10) || 1,
      });
      setItems([...db.getInventory()]);
      setOpen(false);
      setForm({ name: '', category: 'Computers', assetId: '', location: 'Computer Lab-1', condition: 'good', quantity: '1' });
      show('success', 'Asset added to inventory.');
    } catch (err: any) {
      show('error', err?.message || 'Failed to add asset.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="font-display text-2xl font-bold text-navy-900">Inventory Management</h1>
        <Button variant="primary" icon={<Plus className="w-4 h-4" />} onClick={() => setOpen(true)}>Add Asset</Button>
      </div>
      <Card className="p-4">
        <DataTable
          columns={[
            { key: 'assetId', label: 'Asset ID' }, { key: 'name', label: 'Item' }, { key: 'category', label: 'Category' },
            { key: 'location', label: 'Location' }, { key: 'quantity', label: 'Qty' },
            { key: 'condition', label: 'Condition', render: (r: any) => <Badge variant={r.condition === 'good' ? 'success' : r.condition === 'fair' ? 'warning' : 'error'}>{r.condition}</Badge> },
          ]}
          data={items}
        />
      </Card>
      <Modal open={open} onClose={() => setOpen(false)} title="Add Inventory Asset"
        footer={<><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button variant="primary" onClick={() => void handleAdd()}>Save</Button></>}
      >
        <div className="grid md:grid-cols-2 gap-4">
          <Input label="Asset ID" value={form.assetId} onChange={e => setForm({ ...form, assetId: e.target.value })} placeholder="AST-PC-009" />
          <Input label="Item Name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Workstation" />
          <Input label="Category" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} />
          <Input label="Location" value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} />
          <Input label="Quantity" type="number" min={1} value={form.quantity} onChange={e => setForm({ ...form, quantity: e.target.value })} />
          <Select label="Condition" value={form.condition} onChange={e => setForm({ ...form, condition: e.target.value as any })}><option value="good">Good</option><option value="fair">Fair</option><option value="damaged">Damaged</option></Select>
        </div>
      </Modal>
    </div>
  );
}

export function MaintenancePage() {
  const { show } = useToast();
  const [requests, setRequests] = useState(db.getMaintenance());
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ category: 'Electrical', description: '', location: '' });

  const handleCreate = async () => {
    if (!form.description.trim() || !form.location.trim()) { show('error', 'Description and location are required.'); return; }
    try {
      await db.createMaintenance(form);
      setRequests([...db.getMaintenance()]);
      setOpen(false);
      setForm({ category: 'Electrical', description: '', location: '' });
      show('success', 'Maintenance request logged.');
    } catch (err: any) {
      show('error', err?.message || 'Failed to log maintenance.');
    }
  };

  const handleAdvance = async (id: string, status: 'assigned' | 'in_progress' | 'completed') => {
    try {
      await db.updateMaintenanceStatus(id, status);
      setRequests([...db.getMaintenance()]);
      show('success', `Ticket updated to ${status}`);
    } catch (err: any) {
      show('error', err?.message || 'Failed to update status.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="font-display text-2xl font-bold text-navy-900">Maintenance</h1>
        <Button variant="primary" icon={<Plus className="w-4 h-4" />} onClick={() => setOpen(true)}>Report Issue</Button>
      </div>
      <Card className="p-4">
        <DataTable
          columns={[
            { key: 'id', label: 'ID' }, { key: 'category', label: 'Category' }, { key: 'description', label: 'Description' },
            { key: 'location', label: 'Location' }, { key: 'reportedDate', label: 'Reported' },
            { key: 'status', label: 'Status', render: (r: any) => <Badge variant={r.status === 'completed' ? 'success' : r.status === 'in_progress' ? 'info' : r.status === 'assigned' ? 'warning' : 'error'}>{r.status}</Badge> },
            { key: 'actions', label: 'Action', render: (r: any) => (
              <div className="flex gap-1">
                {r.status === 'open' && <Button size="sm" variant="outline" onClick={() => void handleAdvance(r.id, 'assigned')}>Assign</Button>}
                {r.status === 'assigned' && <Button size="sm" variant="primary" onClick={() => void handleAdvance(r.id, 'in_progress')}>Start</Button>}
                {r.status === 'in_progress' && <Button size="sm" variant="gold" onClick={() => void handleAdvance(r.id, 'completed')}>Complete</Button>}
              </div>
            ) },
          ]}
          data={requests}
        />
      </Card>
      <Modal open={open} onClose={() => setOpen(false)} title="Report Maintenance Issue"
        footer={<><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button variant="primary" onClick={() => void handleCreate()}>Submit</Button></>}
      >
        <div className="space-y-4">
          <Select label="Category" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}><option value="Electrical">Electrical</option><option value="Computer">Computer</option><option value="Plumbing">Plumbing</option><option value="Furniture">Furniture</option><option value="Network">Network</option></Select>
          <Input label="Location" value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} placeholder="CSE Block, Room 302" />
          <Textarea label="Description" rows={3} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Describe the issue..." />
        </div>
      </Modal>
    </div>
  );
}

export function ReportsPage() {
  const { user } = useAuth();
  const { show } = useToast();
  const isAccountant = user?.role === 'accountant';
  const isHod = user?.role === 'hod';
  const isExec = Boolean(user && EXEC_ROLES.includes(user.role));

  const [tab, setTab] = useState<string>(isAccountant ? 'fee_reconciliation' : 'institutional_summary');
  const [dept, setDept] = useState<string>(isHod && user?.departmentCode ? user.departmentCode : '');
  const [semester, setSemester] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [catalog, setCatalog] = useState<Array<{ id: string; title: string; description: string }>>([]);
  const [reportData, setReportData] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [downloading, setDownloading] = useState<string>('');

  const semNum = semester ? parseInt(semester, 10) : undefined;
  const deptParam = isHod ? (user?.departmentCode || undefined) : (dept || undefined);

  useEffect(() => {
    db.reports.getCatalog().then(setCatalog).catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const load = async () => {
      if (tab === 'attendance_shortage') return db.analytics.getAttendance({ departmentCode: deptParam, semester: semNum, page, pageSize: 25 });
      if (tab === 'academic_performance' || tab === 'institutional_summary') return db.analytics.getAcademics({ departmentCode: deptParam, semester: semNum, page, pageSize: 25 });
      if (tab === 'faculty_workload') return db.analytics.getWorkload({ departmentCode: deptParam, page, pageSize: 25 });
      if (tab === 'co_attainment') return db.analytics.getCoAttainment({ departmentCode: deptParam, page, pageSize: 25 });
      return db.analytics.getFees({ departmentCode: deptParam, page, pageSize: 25 });
    };
    load()
      .then(res => { if (active) setReportData(res); })
      .catch(err => { if (active) show('error', err?.message || 'Failed to load analytics.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [tab, deptParam, semNum, page]);

  const handleExport = async (reportType: string, fmt: 'xlsx' | 'pdf' | 'csv') => {
    setDownloading(`${reportType}-${fmt}`);
    try {
      await db.reports.downloadReport(reportType, fmt, deptParam, semNum);
      show('success', `Downloaded ${reportType}.${fmt}`);
    } catch (err: any) {
      show('error', err?.message || `Failed to export ${fmt.toUpperCase()}.`);
    } finally {
      setDownloading('');
    }
  };

  const activePaginated =
    tab === 'attendance_shortage' ? reportData?.shortageList :
    tab === 'academic_performance' ? reportData?.studentPerformance :
    tab === 'faculty_workload' ? reportData?.facultyWorkload :
    tab === 'co_attainment' ? reportData?.coSnapshots :
    tab === 'fee_reconciliation' ? reportData?.accounts : null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-navy-900 dark:text-white">Centralized Analytics & Reports</h1>
          <p className="text-sm text-gray-500 dark:text-navy-300">Database-backed institutional reports with Excel (.xlsx), PDF, and CSV exports.</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap print:hidden">
          {isExec && (
            <Select value={dept} onChange={e => { setDept(e.target.value); setPage(1); }} aria-label="Filter reports by department" className="w-40">
              <option value="">All Departments</option>
              {db.getDepartments().map(d => <option key={d.code} value={d.code}>{d.code}</option>)}
            </Select>
          )}
          {isHod && <Badge variant="info">Dept: {user?.departmentCode}</Badge>}
          {!isAccountant && (
            <Select value={semester} onChange={e => { setSemester(e.target.value); setPage(1); }} aria-label="Filter reports by semester" className="w-36">
              <option value="">All Semesters</option>
              {[1, 2, 3, 4, 5, 6, 7, 8].map(s => <option key={s} value={s}>Sem {s}</option>)}
            </Select>
          )}
          <Button variant="outline" size="sm" icon={<Printer className="w-4 h-4" />} onClick={() => window.print()}>Print</Button>
        </div>
      </div>

      {/* Downloadable Report Cards */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 print:hidden">
        {catalog.map(r => (
          <Card key={r.id} hover className={`p-4 flex flex-col justify-between ${tab === r.id ? 'ring-2 ring-royal-500' : ''}`}>
            <button type="button" className="text-left w-full" onClick={() => { setTab(r.id); setPage(1); }}>
              <div className="flex items-center justify-between gap-2 mb-1">
                <p className="font-semibold text-navy-900 dark:text-white text-sm">{r.title}</p>
                <BarChart3 className="w-4 h-4 text-royal-600 dark:text-royal-400 flex-shrink-0" />
              </div>
              <p className="text-xs text-gray-500 dark:text-navy-300">{r.description}</p>
            </button>
            <div className="mt-3 pt-3 border-t border-gray-100 dark:border-navy-800 flex gap-2 flex-wrap">
              <Button size="sm" variant="primary" loading={downloading === `${r.id}-xlsx`} icon={<Download className="w-3 h-3" />} onClick={() => void handleExport(r.id, 'xlsx')}>Excel</Button>
              <Button size="sm" variant="gold" loading={downloading === `${r.id}-pdf`} icon={<FileText className="w-3 h-3" />} onClick={() => void handleExport(r.id, 'pdf')}>PDF</Button>
              <Button size="sm" variant="outline" loading={downloading === `${r.id}-csv`} onClick={() => void handleExport(r.id, 'csv')}>CSV</Button>
            </div>
          </Card>
        ))}
      </div>

      {loading && !reportData ? (
        <LoadingState message="Computing live database report..." />
      ) : reportData && (
        <div className="space-y-5">
          {tab === 'institutional_summary' && (
            <>
              <div className="grid lg:grid-cols-2 gap-5">
                <ChartCard title="Department Comparison" subtitle="Avg Attendance % vs Pass %">
                  <DepartmentComparisonChart data={reportData.byDepartment || []} />
                </ChartCard>
                <ChartCard title="CGPA Distribution" subtitle="Student GPA bands across scope">
                  <CgpaDistributionChart data={reportData.cgpaDistribution || []} />
                </ChartCard>
              </div>
              <Card className="p-4">
                <SectionHeader title="Department-Wise Comparison Table" />
                <DataTable
                  columns={[
                    { key: 'departmentCode', label: 'Dept' },
                    { key: 'studentCount', label: 'Students' },
                    { key: 'facultyCount', label: 'Faculty' },
                    { key: 'avgCgpa', label: 'Avg CGPA' },
                    { key: 'avgAttendancePct', label: 'Avg Att%', render: (r: any) => `${r.avgAttendancePct}%` },
                    { key: 'passPct', label: 'Pass %', render: (r: any) => `${r.passPct}%` },
                    { key: 'arrearsCount', label: 'With Arrears' },
                    { key: 'placedCount', label: 'Placed' },
                  ]}
                  data={reportData.byDepartment || []}
                />
              </Card>
              <Card className="p-4">
                <SectionHeader title="Semester-Wise Comparison" />
                <DataTable
                  columns={[
                    { key: 'semester', label: 'Semester', render: (r: any) => `Sem ${r.semester}` },
                    { key: 'studentCount', label: 'Students' },
                    { key: 'avgCgpa', label: 'Avg CGPA' },
                    { key: 'avgAttendancePct', label: 'Avg Att%', render: (r: any) => `${r.avgAttendancePct}%` },
                    { key: 'passPct', label: 'Pass %', render: (r: any) => `${r.passPct}%` },
                    { key: 'arrearsCount', label: 'Arrears' },
                  ]}
                  data={reportData.bySemester || []}
                />
              </Card>
            </>
          )}

          {tab === 'attendance_shortage' && reportData.shortageList && (
            <Card className="p-4">
              <SectionHeader title={`Attendance Shortage List (< ${reportData.thresholdPct}%)`} subtitle={`Authoritative source: ${reportData.authoritativeSource}`} />
              <DataTable
                columns={[
                  { key: 'registerNo', label: 'Register No' },
                  { key: 'name', label: 'Student' },
                  { key: 'departmentCode', label: 'Dept' },
                  { key: 'semester', label: 'Sem' },
                  { key: 'attendancePct', label: 'Attendance %', render: (r: any) => `${r.attendancePct}%` },
                  { key: 'deficitPct', label: 'Deficit', render: (r: any) => `-${r.deficitPct}%` },
                  { key: 'severity', label: 'Status', render: (r: any) => <Badge variant={r.severity === 'CRITICAL' ? 'error' : 'warning'}>{r.severity}</Badge> },
                ]}
                data={reportData.shortageList.items || []}
              />
            </Card>
          )}

          {tab === 'academic_performance' && reportData.studentPerformance && (
            <Card className="p-4">
              <SectionHeader title="Student Academic Performance" subtitle={`Pass Rate: ${reportData.summary?.passPercentage ?? 'N/A'}% · Avg CGPA: ${reportData.summary?.avgCgpa ?? 'N/A'}`} />
              <DataTable
                columns={[
                  { key: 'registerNo', label: 'Register No' },
                  { key: 'name', label: 'Name' },
                  { key: 'departmentCode', label: 'Dept' },
                  { key: 'semester', label: 'Sem' },
                  { key: 'cgpa', label: 'CGPA' },
                  { key: 'arrearCount', label: 'Arrears' },
                  { key: 'latestResult', label: 'Exam Result', render: (r: any) => <Badge variant={r.latestResult === 'PASS' ? 'success' : 'error'}>{r.latestResult}</Badge> },
                ]}
                data={reportData.studentPerformance.items || []}
              />
            </Card>
          )}

          {tab === 'faculty_workload' && reportData.facultyWorkload && (
            <Card className="p-4">
              <SectionHeader title="Faculty Workload Analytics" subtitle={`Overloaded faculty: ${reportData.summary?.overloadedCount ?? 0}`} />
              <DataTable
                columns={[
                  { key: 'facultyName', label: 'Faculty' },
                  { key: 'departmentCode', label: 'Dept' },
                  { key: 'designation', label: 'Designation' },
                  { key: 'maxWeeklyHours', label: 'Max Hrs' },
                  { key: 'scheduledPeriods', label: 'Timetable Slots' },
                  { key: 'latestOptimizedHours', label: 'Optimized Hrs', render: (r: any) => r.latestOptimizedHours ?? '—' },
                  { key: 'utilizationPct', label: 'Utilization', render: (r: any) => `${r.utilizationPct}%` },
                ]}
                data={reportData.facultyWorkload.items || []}
              />
            </Card>
          )}

          {tab === 'co_attainment' && reportData.coSnapshots && (
            <Card className="p-4">
              <SectionHeader title="CO Attainment & Examination Summary" subtitle={`Scheduled Exams: ${reportData.examSummary?.total ?? 0} · Avg CO Attainment: ${reportData.coSummary?.avgFinalAttainmentPct ?? 'N/A'}%`} />
              <DataTable
                columns={[
                  { key: 'subjectCode', label: 'Subject' },
                  { key: 'coCode', label: 'CO' },
                  { key: 'directAttainmentPct', label: 'Direct %', render: (r: any) => `${r.directAttainmentPct}%` },
                  { key: 'indirectAttainmentPct', label: 'Indirect %', render: (r: any) => `${r.indirectAttainmentPct}%` },
                  { key: 'finalAttainmentPct', label: 'Final %', render: (r: any) => `${r.finalAttainmentPct}%` },
                  { key: 'attainmentLevel', label: 'Level', render: (r: any) => <Badge variant={r.attainmentLevel >= 2 ? 'success' : 'warning'}>Level {r.attainmentLevel}</Badge> },
                ]}
                data={reportData.coSnapshots.items || []}
              />
            </Card>
          )}

          {tab === 'fee_reconciliation' && reportData.accounts && (
            <>
              <div className="grid lg:grid-cols-2 gap-5">
                <ChartCard title="Department Fee Collection" subtitle="Actual FeeAccount totals">
                  <FeeCollectionChart data={(reportData.byDepartment || []).map((d: any) => ({ month: d.departmentCode, collected: d.collected, pending: d.pending }))} />
                </ChartCard>
                <ChartCard title="Student Strength" subtitle="Accounts by department">
                  <DepartmentStrengthChart data={(reportData.byDepartment || []).map((d: any) => ({ name: d.departmentCode, students: d.accounts, faculty: 0 }))} />
                </ChartCard>
              </div>
              <Card className="p-4">
                <SectionHeader title="Fee Account Ledger" subtitle={`Total Collected: ₹${(reportData.summary?.totalCollected ?? 0).toLocaleString('en-IN')} · Pending: ₹${(reportData.summary?.totalPending ?? 0).toLocaleString('en-IN')}`} />
                <DataTable
                  columns={[
                    { key: 'studentRegNo', label: 'Register No' },
                    { key: 'studentName', label: 'Student' },
                    { key: 'departmentCode', label: 'Dept' },
                    { key: 'totalBilled', label: 'Billed', render: (r: any) => `₹${r.totalBilled.toLocaleString('en-IN')}` },
                    { key: 'totalPaid', label: 'Paid', render: (r: any) => `₹${r.totalPaid.toLocaleString('en-IN')}` },
                    { key: 'pendingAmount', label: 'Pending', render: (r: any) => `₹${r.pendingAmount.toLocaleString('en-IN')}` },
                    { key: 'status', label: 'Status', render: (r: any) => <Badge variant={r.status === 'Paid' ? 'success' : 'warning'}>{r.status}</Badge> },
                  ]}
                  data={reportData.accounts.items || []}
                />
              </Card>
            </>
          )}

          {activePaginated && activePaginated.totalPages > 1 && (
            <div className="flex items-center justify-between text-xs text-gray-500 pt-2">
              <span>Showing page {activePaginated.page} of {activePaginated.totalPages} ({activePaginated.total} total records)</span>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" disabled={activePaginated.page <= 1} onClick={() => setPage(p => Math.max(1, p - 1))}>Previous</Button>
                <Button size="sm" variant="outline" disabled={activePaginated.page >= activePaginated.totalPages} onClick={() => setPage(p => p + 1)}>Next</Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
