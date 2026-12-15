import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, Navigate, Outlet } from 'react-router-dom';
import {
  LayoutDashboard, Users, GraduationCap, Building2, BookOpen, Calendar,
  ClipboardList, FileText, Award, DollarSign, Library, BedDouble, Bus,
  Briefcase, FlaskConical, Users2, ScrollText, Wrench, Package,
  BarChart3, QrCode, UserSearch, Bell, FileClock, Settings,
  LogOut, Menu, X, Search, ChevronDown, Brain, Sun, Moon,
} from 'lucide-react';
import {
  ADMINISTRATION_ROLES,
  ACADEMIC_STAFF_ROLES,
  EXEC_ROLES,
  FEE_ROLES,
  HOSTEL_ROLES,
  LIBRARY_ROLES,
  PLACEMENT_ROLES,
  SCANNER_ROLES,
  TRANSPORT_ROLES,
  useAuth,
} from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { useToast } from '@/context/ToastContext';
import { db } from '@/lib/store';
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
      { label: 'Student 360°', icon: UserSearch, path: '/dashboard/student-360', roles: ACADEMIC_STAFF_ROLES },
      { label: 'Parents', icon: Users2, path: '/dashboard/parents', roles: ['admin'] },
      { label: 'Smart Scanner', icon: QrCode, path: '/dashboard/scanner', roles: SCANNER_ROLES },
    ],
  },
  {
    title: 'Academics',
    items: [
      { label: 'Students', icon: Users, path: '/dashboard/students', roles: ACADEMIC_STAFF_ROLES },
      { label: 'Faculty', icon: GraduationCap, path: '/dashboard/faculty', roles: [...EXEC_ROLES, 'hod'] },
      { label: 'Departments', icon: Building2, path: '/dashboard/departments', roles: [...EXEC_ROLES, 'hod'] },
      { label: 'Subjects', icon: BookOpen, path: '/dashboard/subjects', roles: ACADEMIC_STAFF_ROLES },
      { label: 'Attendance', icon: Calendar, path: '/dashboard/attendance', roles: ACADEMIC_STAFF_ROLES },
      { label: 'Timetable', icon: Calendar, path: '/dashboard/timetable', roles: ACADEMIC_STAFF_ROLES },
      { label: 'Assignments', icon: ClipboardList, path: '/dashboard/assignments', roles: ACADEMIC_STAFF_ROLES },
      { label: 'Examinations', icon: FileText, path: '/dashboard/exams', roles: ACADEMIC_STAFF_ROLES },
      { label: 'Results', icon: Award, path: '/dashboard/results', roles: ACADEMIC_STAFF_ROLES },
      { label: 'CO Attainment', icon: Award, path: '/dashboard/co-attainment', roles: ACADEMIC_STAFF_ROLES },
      { label: 'Predictive ML', icon: Brain, path: '/dashboard/predictions', roles: ACADEMIC_STAFF_ROLES },
    ],
  },
  {
    title: 'Administration',
    items: [
      { label: 'Admissions', icon: UserSearch, path: '/dashboard/admissions', roles: ADMINISTRATION_ROLES },
      { label: 'Fees', icon: DollarSign, path: '/dashboard/fees', roles: FEE_ROLES },
      { label: 'Library', icon: Library, path: '/dashboard/library', roles: LIBRARY_ROLES },
      { label: 'Hostel', icon: BedDouble, path: '/dashboard/hostel', roles: HOSTEL_ROLES },
      { label: 'Transport', icon: Bus, path: '/dashboard/transport', roles: TRANSPORT_ROLES },
      { label: 'HR & Placement', icon: Briefcase, path: '/dashboard/placement', roles: PLACEMENT_ROLES },
      { label: 'Research', icon: FlaskConical, path: '/dashboard/research', roles: ADMINISTRATION_ROLES },
      { label: 'Events', icon: Calendar, path: '/dashboard/events' },
      { label: 'Clubs', icon: Users2, path: '/dashboard/clubs' },
      { label: 'Certificates', icon: ScrollText, path: '/dashboard/certificates', roles: EXEC_ROLES },
      { label: 'Inventory', icon: Package, path: '/dashboard/inventory', roles: ADMINISTRATION_ROLES },
      { label: 'Maintenance', icon: Wrench, path: '/dashboard/maintenance', roles: ADMINISTRATION_ROLES },
    ],
  },
  {
    title: 'System',
    items: [
      { label: 'Reports', icon: BarChart3, path: '/dashboard/reports', roles: [...EXEC_ROLES, 'hod', 'accountant'] },
      { label: 'Notifications', icon: Bell, path: '/dashboard/notifications' },
      { label: 'Audit Logs', icon: FileClock, path: '/dashboard/audit', roles: [...EXEC_ROLES, 'hod'] },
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

const STUDENT_ALLOWED_PATHS = [
  '/dashboard',
  '/dashboard/student-360',
  '/dashboard/student-id',
  '/dashboard/scan-history',
  '/dashboard/student-timetable',
  '/dashboard/assignments',
  '/dashboard/exams',
  '/dashboard/results',
  '/dashboard/fees',
  '/dashboard/library',
  '/dashboard/hostel',
  '/dashboard/transport',
  '/dashboard/placement',
  '/dashboard/events',
  '/dashboard/clubs',
  '/dashboard/certificates',
  '/dashboard/notifications',
  '/dashboard/settings',
];

export function DashboardLayout() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { show } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [showNotifs, setShowNotifs] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [, setNotifTick] = useState(0);

  const searchWrapRef = useRef<HTMLDivElement>(null);
  const notifWrapRef = useRef<HTMLDivElement>(null);
  const profileWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(searchQuery), 150);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (searchWrapRef.current && !searchWrapRef.current.contains(target)) setSearchFocused(false);
      if (notifWrapRef.current && !notifWrapRef.current.contains(target)) setShowNotifs(false);
      if (profileWrapRef.current && !profileWrapRef.current.contains(target)) setShowProfile(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSearchFocused(false);
        setShowNotifs(false);
        setShowProfile(false);
        setSidebarOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const visibleNav = useMemo(() => {
    if (!user) return [];
    if (user.role === 'parent') {
      return [{ title: 'Parent Portal', items: [{ label: 'Parents Student 360', icon: Users2, path: '/dashboard/parents' }] }];
    }
    if (user.role === 'student') {
      return [{
        title: 'Student Portal',
        items: [
          { label: 'Dashboard', icon: LayoutDashboard, path: '/dashboard' },
          { label: 'Student 360°', icon: UserSearch, path: '/dashboard/student-360' },
          { label: 'Smart ID Card', icon: QrCode, path: '/dashboard/student-id' },
          { label: 'Scan History', icon: FileClock, path: '/dashboard/scan-history' },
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
        ],
      }];
    }
    if (user.role === 'chairman') {
      return [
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
      ].filter(section => section.items.length > 0);
    }
    return ALL_NAV.map(section => ({
      ...section,
      items: section.items.filter(item => !item.roles || item.roles.includes(user.role)),
    })).filter(section => section.items.length > 0 && (!section.roles || section.roles.includes(user.role)));
  }, [user]);

  const searchResults = useMemo(() => {
    if (!user || !debouncedQuery.trim()) return [];
    const q = debouncedQuery.toLowerCase();
    const results: { type: string; label: string; sub: string; path: string }[] = [];
    const canSearchStudents = !['student', 'parent'].includes(user.role);
    if (canSearchStudents) {
      db.getDepartments()
        .filter(d => d.fullName.toLowerCase().includes(q) || d.code.toLowerCase().includes(q))
        .slice(0, 4)
        .forEach(d => results.push({ type: 'Department', label: d.fullName, sub: d.code, path: '/dashboard/departments' }));
      db.getStudents()
        .filter(s => s.name.toLowerCase().includes(q) || s.registerNo.toLowerCase().includes(q))
        .slice(0, 5)
        .forEach(s => results.push({ type: 'Student', label: s.name, sub: s.registerNo, path: `/dashboard/student-360?reg=${s.registerNo}` }));
      db.getFaculty()
        .filter(f => f.name.toLowerCase().includes(q) || f.departmentCode.toLowerCase().includes(q))
        .slice(0, 3)
        .forEach(f => results.push({ type: 'Faculty', label: f.name, sub: f.departmentCode, path: '/dashboard/faculty' }));
    }
    db.getBooks()
      .filter(b => b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q))
      .slice(0, 3)
      .forEach(b => results.push({ type: 'Book', label: b.title, sub: b.author, path: '/dashboard/library' }));
    db.getDrives()
      .filter(d => d.company.toLowerCase().includes(q) || d.jobRole.toLowerCase().includes(q))
      .slice(0, 3)
      .forEach(d => results.push({ type: 'Placement', label: d.company, sub: d.jobRole, path: '/dashboard/placement' }));
    return results;
  }, [user, debouncedQuery]);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role === 'parent' && location.pathname !== '/dashboard/parents') {
    return <Navigate to="/dashboard/parents" replace />;
  }
  if (user.role === 'student' && !STUDENT_ALLOWED_PATHS.includes(location.pathname)) {
    return <Navigate to="/dashboard" replace />;
  }

  const notifications = db.getNotifications();
  const unread = notifications.filter(n => !n.read).length;

  const handleLogout = async () => {
    await logout();
    show('info', 'You have been logged out.');
    navigate('/');
  };

  const markAllRead = async () => {
    await db.markAllRead();
    setNotifTick(t => t + 1);
    show('success', 'All notifications marked as read.');
  };

  const markOneRead = async (id: string) => {
    await db.markNotificationRead(id);
    setNotifTick(t => t + 1);
  };

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="min-h-screen bg-canvas dark:bg-navy-950 flex">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[120] focus:px-4 focus:py-2 focus:rounded-xl focus:bg-royal-600 focus:text-white focus:text-sm focus:font-semibold"
      >
        Skip to main content
      </a>

      {/* Sidebar */}
      {sidebarOpen && <div className="fixed inset-0 bg-navy-950/50 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} aria-hidden="true" />}
      <aside
        aria-label="Primary sidebar navigation"
        className={`fixed lg:sticky top-0 left-0 h-screen w-64 bg-navy-950 text-navy-200 z-50 lg:z-30 transition-transform overflow-y-auto print:hidden ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-4 flex items-center justify-between gap-2 border-b border-navy-800 sticky top-0 bg-navy-950 z-10">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-navy-800 flex items-center justify-center">
              <GraduationCap className="w-5 h-5 text-gold-400" />
            </div>
            <div>
              <p className="font-display font-extrabold text-white text-sm leading-none">THE SMART AMS</p>
              <p className="text-[9px] text-navy-400">Smart Academic Mgmt System</p>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation menu"
            className="lg:hidden p-1.5 rounded-lg text-navy-300 hover:bg-navy-800 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <nav className="p-3 space-y-4">
          {visibleNav.map((section, si) => (
            <div key={section.title || si}>
              {section.title && <p className="text-[10px] font-bold text-navy-400 uppercase tracking-wider px-3 mb-1.5">{section.title}</p>}
              <div className="space-y-0.5">
                {section.items.map(item => (
                  <Link
                    key={item.path}
                    to={item.path}
                    aria-current={isActive(item.path) ? 'page' : undefined}
                    onClick={() => setSidebarOpen(false)}
                    className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition ${
                      isActive(item.path) ? 'bg-royal-600 text-white font-medium' : 'text-navy-300 hover:bg-navy-800 hover:text-white'
                    }`}
                  >
                    <item.icon className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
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
        <header className="bg-white dark:bg-navy-900 border-b border-gray-100 dark:border-navy-800 sticky top-0 z-30 print:hidden">
          <div className="flex items-center justify-between px-3 sm:px-4 h-16 gap-2 sm:gap-4">
            <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open navigation menu"
                aria-expanded={sidebarOpen}
                className="lg:hidden p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-navy-800 flex-shrink-0"
              >
                <Menu className="w-5 h-5 text-navy-700 dark:text-navy-200" />
              </button>
              {/* Global Search */}
              <div ref={searchWrapRef} className="relative flex-1 max-w-md min-w-0">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-navy-400 pointer-events-none" aria-hidden="true" />
                <input
                  type="search"
                  aria-label="Global campus search"
                  placeholder="Search students, faculty, books..."
                  value={searchQuery}
                  onFocus={() => setSearchFocused(true)}
                  onChange={e => { setSearchQuery(e.target.value); setSearchFocused(true); }}
                  className="w-full pl-9 pr-8 py-2 text-sm rounded-lg border border-gray-200 dark:border-navy-700 bg-gray-50 dark:bg-navy-950 text-navy-900 dark:text-navy-50 placeholder:text-gray-400 dark:placeholder:text-navy-400 focus:outline-none focus:ring-2 focus:ring-royal-500/20 focus:border-royal-400 focus:bg-white dark:focus:bg-navy-950"
                />
                {searchQuery && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => { setSearchQuery(''); setDebouncedQuery(''); }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-navy-200"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
                {searchFocused && searchResults.length > 0 && (
                  <div className="absolute top-full mt-1 left-0 right-0 bg-white dark:bg-navy-900 rounded-xl shadow-lg border border-gray-100 dark:border-navy-800 max-h-80 overflow-y-auto z-50">
                    {searchResults.map((r, i) => (
                      <Link
                        key={`${r.type}-${r.label}-${i}`}
                        to={r.path}
                        onClick={() => { setSearchQuery(''); setDebouncedQuery(''); setSearchFocused(false); }}
                        className="flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50 dark:hover:bg-navy-800 border-b border-gray-50 dark:border-navy-800 last:border-0"
                      >
                        <Badge variant="info">{r.type}</Badge>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-navy-900 dark:text-white truncate">{r.label}</p>
                          <p className="text-xs text-gray-500 dark:text-navy-300 truncate">{r.sub}</p>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
              {/* Theme toggle */}
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-navy-800 text-navy-700 dark:text-navy-200 transition"
                title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
              >
                {theme === 'dark' ? <Sun className="w-5 h-5 text-gold-400" /> : <Moon className="w-5 h-5" />}
              </button>

              {/* Notifications */}
              <div ref={notifWrapRef} className="relative">
                <button
                  type="button"
                  onClick={() => { setShowNotifs(!showNotifs); setShowProfile(false); }}
                  aria-label={`Notifications${unread > 0 ? `, ${unread} unread` : ''}`}
                  aria-expanded={showNotifs}
                  aria-haspopup="true"
                  className="relative p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-navy-800"
                >
                  <Bell className="w-5 h-5 text-navy-700 dark:text-navy-200" />
                  {unread > 0 && (
                    <span className="absolute top-1 right-1 w-4 h-4 bg-error-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                      {unread > 9 ? '9+' : unread}
                    </span>
                  )}
                </button>
                {showNotifs && (
                  <div className="absolute top-full right-0 mt-1 w-80 max-w-[calc(100vw-1.5rem)] bg-white dark:bg-navy-900 rounded-xl shadow-lg border border-gray-100 dark:border-navy-800 z-50 max-h-96 overflow-y-auto animate-scale-in">
                    <div className="px-4 py-3 border-b border-gray-100 dark:border-navy-800 flex items-center justify-between">
                      <p className="font-semibold text-navy-900 dark:text-white text-sm">Notifications</p>
                      {unread > 0 && (
                        <button type="button" onClick={markAllRead} className="text-xs text-royal-600 dark:text-royal-400 hover:underline">
                          Mark all read
                        </button>
                      )}
                    </div>
                    {notifications.length === 0 ? (
                      <p className="px-4 py-6 text-center text-xs text-gray-500 dark:text-navy-300">No notifications.</p>
                    ) : notifications.map(n => (
                      <button
                        type="button"
                        key={n.id}
                        onClick={() => { if (!n.read) void markOneRead(n.id); }}
                        className={`w-full text-left px-4 py-3 border-b border-gray-50 dark:border-navy-800 hover:bg-gray-50 dark:hover:bg-navy-800/60 ${!n.read ? 'bg-royal-50/30 dark:bg-royal-950/30' : ''}`}
                      >
                        <div className="flex items-start gap-2">
                          {!n.read && <span className="w-2 h-2 bg-royal-500 rounded-full mt-1.5 flex-shrink-0" />}
                          <div className={n.read ? 'ml-4' : ''}>
                            <p className="text-sm font-medium text-navy-900 dark:text-white">{n.title}</p>
                            <p className="text-xs text-gray-500 dark:text-navy-300 mt-0.5">{n.message}</p>
                            <p className="text-[10px] text-gray-400 dark:text-navy-400 mt-1">{n.date}</p>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Profile */}
              <div ref={profileWrapRef} className="relative">
                <button
                  type="button"
                  onClick={() => { setShowProfile(!showProfile); setShowNotifs(false); }}
                  aria-label="Account menu"
                  aria-expanded={showProfile}
                  aria-haspopup="true"
                  className="flex items-center gap-2 p-1 pr-2 rounded-lg hover:bg-gray-100 dark:hover:bg-navy-800"
                >
                  <Avatar name={user.name} color={user.avatarColor || '#3366ff'} size="sm" />
                  <div className="hidden md:block text-left">
                    <p className="text-sm font-semibold text-navy-900 dark:text-white leading-none">{user.name}</p>
                    <p className="text-xs text-gray-500 dark:text-navy-300 mt-0.5">{ROLE_LABELS[user.role]}</p>
                  </div>
                  <ChevronDown className="w-4 h-4 text-gray-400 hidden md:block" />
                </button>
                {showProfile && (
                  <div className="absolute top-full right-0 mt-1 w-56 bg-white dark:bg-navy-900 rounded-xl shadow-lg border border-gray-100 dark:border-navy-800 z-50 animate-scale-in overflow-hidden">
                    <div className="px-4 py-3 border-b border-gray-100 dark:border-navy-800">
                      <p className="font-semibold text-navy-900 dark:text-white text-sm">{user.name}</p>
                      <p className="text-xs text-gray-500 dark:text-navy-300 truncate">{user.email}</p>
                      <Badge variant="navy" className="mt-2">{ROLE_LABELS[user.role]}</Badge>
                    </div>
                    {ADMINISTRATION_ROLES.includes(user.role) && (
                      <Link
                        to="/dashboard/settings"
                        onClick={() => setShowProfile(false)}
                        className="flex items-center gap-2 px-4 py-2.5 text-sm text-navy-700 dark:text-navy-200 hover:bg-gray-50 dark:hover:bg-navy-800"
                      >
                        <Settings className="w-4 h-4" /> Settings
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex items-center gap-2 px-4 py-2.5 text-sm text-error-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 w-full text-left"
                    >
                      <LogOut className="w-4 h-4" /> Logout
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main id="main-content" className="flex-1 p-4 md:p-6 max-w-[1600px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
