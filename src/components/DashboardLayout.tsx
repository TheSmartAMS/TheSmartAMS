import { type ReactNode, useState } from 'react';
import { Link, useLocation, useNavigate, Navigate, Outlet } from 'react-router-dom';
import {
  LayoutDashboard, Users, GraduationCap, Building2, BookOpen, Calendar,
  ClipboardList, FileText, Award, DollarSign, Library, BedDouble, Bus,
  Briefcase, FlaskConical, Trophy, Users2, ScrollText, Wrench, Package,
  BarChart3, ShieldCheck, QrCode, UserSearch, Bell, FileClock, Settings,
  LogOut, Menu, X, Search, ChevronDown, Monitor, Coffee,
} from 'lucide-react';
import { ADMINISTRATION_ROLES, useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { db, staticData } from '@/lib/store';
import { Avatar, Badge } from '@/components/ui';
import type { Role } from '@/types';

interface NavItem {
  label: string;
  icon: any;
  path: string;
  roles?: Role[];
}

interface NavSection {
  title?: string;
  roles?: Role[];
  items: NavItem[];
}

const ALL_NAV: NavSection[] = [
  {
    items: [
      { label: 'Dashboard', icon: LayoutDashboard, path: '/dashboard' },
      { label: 'Student 360°', icon: UserSearch, path: '/dashboard/student-360', roles: ['admin', 'principal', 'chairman', 'hod'] },
      { label: 'Parents', icon: Users2, path: '/dashboard/parents', roles: ['admin'] },
      { label: 'Smart Scanner', icon: QrCode, path: '/dashboard/scanner', roles: ['admin', 'security', 'faculty', 'librarian', 'hostel_warden', 'transport_manager', 'hr_placement'] },
    ],
  },
  {
    title: 'Academics',
    items: [
      { label: 'Students', icon: Users, path: '/dashboard/students', roles: ['admin', 'principal', 'chairman', 'hod', 'faculty'] },
      { label: 'Faculty', icon: GraduationCap, path: '/dashboard/faculty', roles: ['admin', 'principal', 'chairman', 'hod'] },
      { label: 'Departments', icon: Building2, path: '/dashboard/departments', roles: ['admin', 'principal', 'chairman'] },
      { label: 'Subjects', icon: BookOpen, path: '/dashboard/subjects', roles: ['admin', 'hod', 'faculty'] },
      { label: 'Attendance', icon: Calendar, path: '/dashboard/attendance', roles: ['admin', 'hod', 'faculty', 'class_advisor'] },
      { label: 'Timetable', icon: Calendar, path: '/dashboard/timetable' },
      { label: 'Assignments', icon: ClipboardList, path: '/dashboard/assignments' },
      { label: 'Examinations', icon: FileText, path: '/dashboard/exams' },
      { label: 'Results', icon: Award, path: '/dashboard/results', roles: ['admin', 'principal', 'chairman', 'hod', 'faculty', 'student', 'parent'] },
    ],
  },
  {
    title: 'Administration',
    roles: ADMINISTRATION_ROLES,
    items: [
      { label: 'Admissions', icon: UserSearch, path: '/dashboard/admissions', roles: ['admin'] },
      { label: 'Fees', icon: DollarSign, path: '/dashboard/fees', roles: ['admin', 'accountant', 'student', 'parent'] },
      { label: 'Library', icon: Library, path: '/dashboard/library', roles: ['admin', 'librarian', 'student'] },
      { label: 'Hostel', icon: BedDouble, path: '/dashboard/hostel', roles: ['admin', 'hostel_warden', 'student'] },
      { label: 'Transport', icon: Bus, path: '/dashboard/transport', roles: ['admin', 'transport_manager', 'student'] },
      { label: 'HR & Placement', icon: Briefcase, path: '/dashboard/placement', roles: ['admin', 'hr_placement', 'principal', 'chairman', 'student'] },
      { label: 'Research', icon: FlaskConical, path: '/dashboard/research', roles: ['admin', 'principal', 'chairman'] },
      { label: 'Events', icon: Calendar, path: '/dashboard/events' },
      { label: 'Clubs', icon: Users2, path: '/dashboard/clubs' },
      { label: 'Certificates', icon: ScrollText, path: '/dashboard/certificates', roles: ['admin', 'student'] },
      { label: 'Inventory', icon: Package, path: '/dashboard/inventory', roles: ['admin'] },
      { label: 'Maintenance', icon: Wrench, path: '/dashboard/maintenance', roles: ['admin'] },
    ],
  },
  {
    title: 'System',
    items: [
      { label: 'Reports', icon: BarChart3, path: '/dashboard/reports', roles: ['admin', 'principal', 'chairman', 'hod'] },
      { label: 'Notifications', icon: Bell, path: '/dashboard/notifications' },
      { label: 'Audit Logs', icon: FileClock, path: '/dashboard/audit', roles: ['admin', 'principal', 'chairman'] },
      { label: 'Settings', icon: Settings, path: '/dashboard/settings', roles: ADMINISTRATION_ROLES },
    ],
  },
];

const ROLE_LABELS: Record<Role, string> = {
  super_admin: 'Super Admin', admin: 'Administrator', chairman: 'Chairman', principal: 'Principal',
  vice_principal: 'Vice Principal', dean: 'Dean', hod: 'HOD', hr_placement: 'HR / Placement',
  placement_coordinator: 'Placement Coordinator', faculty: 'Faculty', class_advisor: 'Class Advisor',
  student: 'Student', parent: 'Parent', librarian: 'Librarian', hostel_warden: 'Hostel Warden',
  transport_manager: 'Transport Manager', accountant: 'Accountant', hr_manager: 'HR Manager', security: 'Security',
};

export function DashboardLayout() {
  const { user, logout } = useAuth();
  const { show } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showNotifs, setShowNotifs] = useState(false);
  const [showProfile, setShowProfile] = useState(false);

  if (!user) {
    navigate('/login');
    return null;
  }

  if (user.role === 'parent' && location.pathname !== '/dashboard/parents') {
    return <Navigate to="/dashboard/parents" replace />;
  }
  if (user.role === 'student' && !['/dashboard/student-360', '/dashboard/student-timetable', '/dashboard/assignments', '/dashboard/exams', '/dashboard/results', '/dashboard/fees', '/dashboard/library', '/dashboard/hostel', '/dashboard/transport', '/dashboard/placement', '/dashboard/events', '/dashboard/clubs', '/dashboard/certificates', '/dashboard/notifications', '/dashboard/settings', '/dashboard/student-id', '/dashboard/scan-history'].includes(location.pathname)) {
    return <Navigate to="/dashboard/student-360" replace />;
  }

  const notifications = db.getNotifications();
  const unread = notifications.filter(n => !n.read).length;

  const handleLogout = () => {
    logout();
    show('info', 'You have been logged out.');
    navigate('/');
  };

  const markAllRead = () => {
    db.markAllRead();
    show('success', 'All notifications marked as read.');
  };

  // Filter nav by role
  const visibleNav = (user.role === 'parent'
    ? [{ title: 'Parent Portal', items: [{ label: 'Parents Student 360', icon: Users2, path: '/dashboard/parents' }] }]
    : user.role === 'student'
    ? [{ title: 'Student Portal', items: [
      { label: 'Student 360°', icon: UserSearch, path: '/dashboard/student-360' },
      { label: 'Timetable', icon: Calendar, path: '/dashboard/student-timetable' },
      { label: 'Assignments', icon: ClipboardList, path: '/dashboard/assignments' },
      { label: 'Examinations', icon: FileText, path: '/dashboard/exams' },
      { label: 'Results', icon: Award, path: '/dashboard/results' },
      { label: 'Fees', icon: DollarSign, path: '/dashboard/fees' },
      { label: 'Library', icon: Library, path: '/dashboard/library' },
      { label: 'Hostel', icon: BedDouble, path: '/dashboard/hostel' },
      { label: 'Transport', icon: Bus, path: '/dashboard/transport' },
      { label: 'HR & Placement', icon: Briefcase, path: '/dashboard/placement' },
      { label: 'Events', icon: Calendar, path: '/dashboard/events' },
      { label: 'Clubs', icon: Users2, path: '/dashboard/clubs' },
      { label: 'Certificates', icon: ScrollText, path: '/dashboard/certificates' },
      { label: 'Notifications', icon: Bell, path: '/dashboard/notifications' },
      { label: 'Settings', icon: Settings, path: '/dashboard/settings' },
    ] }]
    : user.role === 'chairman'
    ? [
        { items: [{ label: 'Dashboard', icon: LayoutDashboard, path: '/dashboard' }, { label: 'Student 360°', icon: UserSearch, path: '/dashboard/student-360' }] },
        {
          title: 'Administration',
          items: ALL_NAV.find(section => section.title === 'Administration')?.items.filter(item =>
            !item.roles || item.roles.includes('chairman')
          ) ?? [],
        },
        {
          title: 'System',
          items: ALL_NAV.find(section => section.title === 'System')?.items.filter(item =>
            !item.roles || item.roles.includes('chairman')
          ) ?? [],
        },
      ].filter(section => section.items.length > 0)
    : ALL_NAV.map(section => ({
    ...section,
    items: section.items.filter(item => !item.roles || item.roles.includes(user.role)),
  })).filter(section => section.items.length > 0 && (!section.roles || section.roles.includes(user.role))));

  const isActive = (path: string) => location.pathname === path;

  // Global search
  const searchResults = (() => {
    if (!searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase();
    const results: { type: string; label: string; sub: string; path: string }[] = [];
    staticData.DEPARTMENTS.filter(d => d.fullName.toLowerCase().includes(q) || d.code.toLowerCase().includes(q)).forEach(d => results.push({ type: 'Department', label: d.fullName, sub: d.code, path: `/dashboard/departments` }));
    db.getStudents().filter(s => s.name.toLowerCase().includes(q) || s.registerNo.toLowerCase().includes(q)).slice(0, 5).forEach(s => results.push({ type: 'Student', label: s.name, sub: s.registerNo, path: `/dashboard/student-360?reg=${s.registerNo}` }));
    staticData.FACULTY.filter(f => f.name.toLowerCase().includes(q)).slice(0, 3).forEach(f => results.push({ type: 'Faculty', label: f.name, sub: f.departmentCode, path: `/dashboard/faculty` }));
    staticData.BOOKS.filter(b => b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q)).slice(0, 3).forEach(b => results.push({ type: 'Book', label: b.title, sub: b.author, path: `/dashboard/library` }));
    staticData.COMPANIES.filter(c => c.name.toLowerCase().includes(q)).slice(0, 3).forEach(c => results.push({ type: 'Company', label: c.name, sub: c.industry, path: `/dashboard/placement` }));
    return results;
  })();

  return (
    <div className="min-h-screen bg-canvas flex">
      {/* Sidebar */}
      {sidebarOpen && <div className="fixed inset-0 bg-navy-950/50 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />}
      <aside className={`fixed lg:sticky top-0 left-0 h-screen w-64 bg-navy-950 text-navy-200 z-50 lg:z-30 transition-transform overflow-y-auto ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        <div className="p-4 flex items-center gap-2.5 border-b border-navy-800 sticky top-0 bg-navy-950 z-10">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-navy-800 flex items-center justify-center">
              <GraduationCap className="w-5 h-5 text-gold-400" />
            </div>
            <div><p className="font-display font-extrabold text-white text-sm leading-none">THE SMART AMS</p><p className="text-[9px] text-navy-400">Smart Academic Mgmt System</p></div>
          </Link>
        </div>
        <nav className="p-3 space-y-4">
          {visibleNav.map((section, si) => (
            <div key={si}>
              {section.title && <p className="text-[10px] font-bold text-navy-500 uppercase tracking-wider px-3 mb-1.5">{section.title}</p>}
              <div className="space-y-0.5">
                {section.items.map(item => (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => setSidebarOpen(false)}
                    className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition ${isActive(item.path) ? 'bg-royal-600 text-white font-medium' : 'text-navy-300 hover:bg-navy-800 hover:text-white'}`}
                  >
                    <item.icon className="w-4 h-4 flex-shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </nav>
      </aside>

      {/* Main content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Topbar */}
        <header className="bg-white border-b border-gray-100 sticky top-0 z-30">
          <div className="flex items-center justify-between px-4 h-16 gap-4">
            <div className="flex items-center gap-3 flex-1">
              <button onClick={() => setSidebarOpen(true)} className="lg:hidden p-2 rounded-lg hover:bg-gray-100">
                <Menu className="w-5 h-5 text-navy-700" />
              </button>
              {/* Search */}
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  placeholder="Search students, faculty, books, companies..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-gray-200 bg-gray-50 focus:outline-none focus:ring-2 focus:ring-royal-500/20 focus:border-royal-400 focus:bg-white"
                />
                {searchResults.length > 0 && (
                  <div className="absolute top-full mt-1 left-0 right-0 bg-white rounded-xl shadow-lg border border-gray-100 max-h-80 overflow-y-auto z-50">
                    {searchResults.map((r, i) => (
                      <Link key={i} to={r.path} onClick={() => setSearchQuery('')} className="flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50 border-b border-gray-50 last:border-0">
                        <Badge variant="info">{r.type}</Badge>
                        <div className="flex-1 min-w-0"><p className="text-sm font-medium text-navy-900 truncate">{r.label}</p><p className="text-xs text-gray-500 truncate">{r.sub}</p></div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              {/* Notifications */}
              <div className="relative">
                <button onClick={() => { setShowNotifs(!showNotifs); setShowProfile(false); }} className="relative p-2 rounded-lg hover:bg-gray-100">
                  <Bell className="w-5 h-5 text-navy-700" />
                  {unread > 0 && <span className="absolute top-1 right-1 w-4 h-4 bg-error-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">{unread}</span>}
                </button>
                {showNotifs && (
                  <div className="absolute top-full right-0 mt-1 w-80 bg-white rounded-xl shadow-lg border border-gray-100 z-50 max-h-96 overflow-y-auto animate-scale-in">
                    <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
                      <p className="font-semibold text-navy-900 text-sm">Notifications</p>
                      <button onClick={markAllRead} className="text-xs text-royal-600 hover:text-royal-700">Mark all read</button>
                    </div>
                    {notifications.map(n => (
                      <div key={n.id} className={`px-4 py-3 border-b border-gray-50 ${!n.read ? 'bg-royal-50/30' : ''}`}>
                        <div className="flex items-start gap-2">
                          {!n.read && <span className="w-2 h-2 bg-royal-500 rounded-full mt-1.5 flex-shrink-0" />}
                          <div className={n.read ? 'ml-4' : ''}>
                            <p className="text-sm font-medium text-navy-900">{n.title}</p>
                            <p className="text-xs text-gray-500 mt-0.5">{n.message}</p>
                            <p className="text-[10px] text-gray-400 mt-1">{n.date}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Profile */}
              <div className="relative">
                <button onClick={() => { setShowProfile(!showProfile); setShowNotifs(false); }} className="flex items-center gap-2 p-1 pr-2 rounded-lg hover:bg-gray-100">
                  <Avatar name={user.name} color={user.avatarColor || '#3366ff'} size="sm" />
                  <div className="hidden md:block text-left">
                    <p className="text-sm font-semibold text-navy-900 leading-none">{user.name}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{ROLE_LABELS[user.role]}</p>
                  </div>
                  <ChevronDown className="w-4 h-4 text-gray-400 hidden md:block" />
                </button>
                {showProfile && (
                  <div className="absolute top-full right-0 mt-1 w-56 bg-white rounded-xl shadow-lg border border-gray-100 z-50 animate-scale-in overflow-hidden">
                    <div className="px-4 py-3 border-b border-gray-100">
                      <p className="font-semibold text-navy-900 text-sm">{user.name}</p>
                      <p className="text-xs text-gray-500">{user.email}</p>
                      <Badge variant="navy" className="mt-2">{ROLE_LABELS[user.role]}</Badge>
                    </div>
                    {ADMINISTRATION_ROLES.includes(user.role) && <Link to="/dashboard/settings" onClick={() => setShowProfile(false)} className="flex items-center gap-2 px-4 py-2.5 text-sm text-navy-700 hover:bg-gray-50"><Settings className="w-4 h-4" /> Settings</Link>}
                    <button onClick={handleLogout} className="flex items-center gap-2 px-4 py-2.5 text-sm text-error-600 hover:bg-red-50 w-full"><LogOut className="w-4 h-4" /> Logout</button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Page content */}
        <div className="flex-1 p-4 md:p-6 max-w-[1600px] w-full mx-auto">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
