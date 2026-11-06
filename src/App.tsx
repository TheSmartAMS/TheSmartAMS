import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ADMINISTRATION_ROLES, AuthProvider, useAuth } from '@/context/AuthContext';
import { ToastProvider } from '@/context/ToastContext';
import { PublicLayout } from '@/components/PublicLayout';
import { DashboardLayout } from '@/components/DashboardLayout';
import type { Role } from '@/types';

// Public pages
import { HomePage } from '@/pages/public/HomePage';
import {
  AboutPage, AcademicsPage, DepartmentsPage, DepartmentDetailPage,
  AdmissionsPage, CampusLifePage, FacilitiesPage, ResearchPage,
  PlacementsPage, LibraryPage, HostelPage, TransportPage, SportsPage,
  ClubsPage, EventsPage, NewsPage, GalleryPage, AlumniPage, ContactPage,
} from '@/pages/public/PublicPages';
import { LoginPage } from '@/pages/LoginPage';
import { StudentLoginPage } from '@/pages/StudentLoginPage';
import { ParentsPage } from '@/pages/dashboard/ParentsPage';

// Dashboard pages
import { DashboardPage } from '@/pages/dashboard/DashboardPage';
import { Student360Page } from '@/pages/dashboard/Student360Page';
import { SmartScannerPage } from '@/pages/dashboard/SmartScannerPage';
import { StudentsPage } from '@/pages/dashboard/StudentsPage';
import { PlacementPage } from '@/pages/dashboard/PlacementPage';
import { StudentIdPage } from '@/pages/dashboard/StudentIdPage';
import { StudentTimetablePage } from '@/pages/dashboard/StudentTimetablePage';
import {
  FacultyPage, DepartmentsPage as DeptDashPage, SubjectsPage, AttendancePage,
  TimetablePage, AssignmentsPage, ExamsPage, ResultsPage, AdmissionsPage as AdmissionsDashPage,
  FeesPage, LibraryPage as LibDashPage, HostelPage as HostelDashPage,
  TransportPage as TransportDashPage, ResearchPage as ResearchDashPage,
  EventsPage as EventsDashPage, ClubsPage as ClubsDashPage,
  CertificatesPage, InventoryPage, MaintenancePage, ReportsPage,
  AuditLogsPage, NotificationsPage, SettingsPage, ScanHistoryPage,
} from '@/pages/dashboard/ModulePages';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center"><div className="animate-spin w-8 h-8 border-4 border-royal-500 border-t-transparent rounded-full" /></div>;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function RoleProtectedRoute({ children, roles }: { children: React.ReactNode; roles: Role[] }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center"><div className="animate-spin w-8 h-8 border-4 border-royal-500 border-t-transparent rounded-full" /></div>;
  if (!user) return <Navigate to="/login" replace />;
  if (!roles.includes(user.role)) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}

function ChairmanRestrictedRoute({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  if (user?.role === 'chairman') return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}

function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <Routes>
            {/* Public routes */}
            <Route path="/" element={<PublicLayout><HomePage /></PublicLayout>} />
            <Route path="/about" element={<PublicLayout><AboutPage /></PublicLayout>} />
            <Route path="/academics" element={<PublicLayout><AcademicsPage /></PublicLayout>} />
            <Route path="/departments" element={<PublicLayout><DepartmentsPage /></PublicLayout>} />
            <Route path="/departments/:code" element={<PublicLayout><DepartmentDetailPage /></PublicLayout>} />
            <Route path="/admissions" element={<PublicLayout><AdmissionsPage /></PublicLayout>} />
            <Route path="/campus-life" element={<PublicLayout><CampusLifePage /></PublicLayout>} />
            <Route path="/facilities" element={<PublicLayout><FacilitiesPage /></PublicLayout>} />
            <Route path="/research" element={<PublicLayout><ResearchPage /></PublicLayout>} />
            <Route path="/placements" element={<PublicLayout><PlacementsPage /></PublicLayout>} />
            <Route path="/library" element={<PublicLayout><LibraryPage /></PublicLayout>} />
            <Route path="/hostel" element={<PublicLayout><HostelPage /></PublicLayout>} />
            <Route path="/transport" element={<PublicLayout><TransportPage /></PublicLayout>} />
            <Route path="/sports" element={<PublicLayout><SportsPage /></PublicLayout>} />
            <Route path="/clubs" element={<PublicLayout><ClubsPage /></PublicLayout>} />
            <Route path="/events" element={<PublicLayout><EventsPage /></PublicLayout>} />
            <Route path="/news" element={<PublicLayout><NewsPage /></PublicLayout>} />
            <Route path="/gallery" element={<PublicLayout><GalleryPage /></PublicLayout>} />
            <Route path="/alumni" element={<PublicLayout><AlumniPage /></PublicLayout>} />
            <Route path="/contact" element={<PublicLayout><ContactPage /></PublicLayout>} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/student/login" element={<StudentLoginPage />} />

            {/* Dashboard routes */}
            <Route path="/dashboard" element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
              <Route index element={<DashboardPage />} />
              <Route path="student-360" element={<Student360Page />} />
              <Route path="parents" element={<RoleProtectedRoute roles={['admin', 'parent']}><ParentsPage /></RoleProtectedRoute>} />
              <Route path="scanner" element={<SmartScannerPage />} />
              <Route path="students" element={<ChairmanRestrictedRoute><StudentsPage /></ChairmanRestrictedRoute>} />
              <Route path="faculty" element={<ChairmanRestrictedRoute><FacultyPage /></ChairmanRestrictedRoute>} />
              <Route path="departments" element={<ChairmanRestrictedRoute><DeptDashPage /></ChairmanRestrictedRoute>} />
              <Route path="subjects" element={<SubjectsPage />} />
              <Route path="attendance" element={<AttendancePage />} />
              <Route path="timetable" element={<ChairmanRestrictedRoute><TimetablePage /></ChairmanRestrictedRoute>} />
              <Route path="student-timetable" element={<StudentTimetablePage />} />
              <Route path="assignments" element={<ChairmanRestrictedRoute><AssignmentsPage /></ChairmanRestrictedRoute>} />
              <Route path="exams" element={<ChairmanRestrictedRoute><ExamsPage /></ChairmanRestrictedRoute>} />
              <Route path="results" element={<ChairmanRestrictedRoute><ResultsPage /></ChairmanRestrictedRoute>} />
              <Route path="admissions" element={<RoleProtectedRoute roles={ADMINISTRATION_ROLES}><AdmissionsDashPage /></RoleProtectedRoute>} />
              <Route path="fees" element={<RoleProtectedRoute roles={[...ADMINISTRATION_ROLES, 'accountant', 'student']}><FeesPage /></RoleProtectedRoute>} />
              <Route path="library" element={<RoleProtectedRoute roles={[...ADMINISTRATION_ROLES, 'student']}><LibDashPage /></RoleProtectedRoute>} />
              <Route path="hostel" element={<RoleProtectedRoute roles={[...ADMINISTRATION_ROLES, 'student']}><HostelDashPage /></RoleProtectedRoute>} />
              <Route path="transport" element={<RoleProtectedRoute roles={[...ADMINISTRATION_ROLES, 'student']}><TransportDashPage /></RoleProtectedRoute>} />
              <Route path="placement" element={<RoleProtectedRoute roles={[...ADMINISTRATION_ROLES, 'student']}><PlacementPage /></RoleProtectedRoute>} />
              <Route path="research" element={<RoleProtectedRoute roles={ADMINISTRATION_ROLES}><ResearchDashPage /></RoleProtectedRoute>} />
              <Route path="events" element={<EventsDashPage />} />
              <Route path="clubs" element={<ClubsDashPage />} />
              <Route path="certificates" element={<CertificatesPage />} />
              <Route path="inventory" element={<RoleProtectedRoute roles={ADMINISTRATION_ROLES}><InventoryPage /></RoleProtectedRoute>} />
              <Route path="maintenance" element={<RoleProtectedRoute roles={ADMINISTRATION_ROLES}><MaintenancePage /></RoleProtectedRoute>} />
              <Route path="reports" element={<ReportsPage />} />
              <Route path="audit" element={<AuditLogsPage />} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="student-id" element={<StudentIdPage />} />
              <Route path="scan-history" element={<ScanHistoryPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}

export default App;
