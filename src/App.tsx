import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from '@/context/AuthContext';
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

// Dashboard pages
import { DashboardPage } from '@/pages/dashboard/DashboardPage';
import { Student360Page } from '@/pages/dashboard/Student360Page';
import { SmartScannerPage } from '@/pages/dashboard/SmartScannerPage';
import { StudentsPage } from '@/pages/dashboard/StudentsPage';
import { PlacementPage } from '@/pages/dashboard/PlacementPage';
import { StudentIdPage } from '@/pages/dashboard/StudentIdPage';
import {
  FacultyPage, DepartmentsPage as DeptDashPage, SubjectsPage, AttendancePage,
  TimetablePage, AssignmentsPage, ExamsPage, ResultsPage, AdmissionsPage as AdmissionsDashPage,
  FeesPage, LibraryPage as LibDashPage, HostelPage as HostelDashPage,
  TransportPage as TransportDashPage, ResearchPage as ResearchDashPage,
  EventsPage as EventsDashPage, ClubsPage as ClubsDashPage,
  CertificatesPage, InventoryPage, MaintenancePage, ReportsPage,
  AuditLogsPage, NotificationsPage, SettingsPage, ScanHistoryPage,
} from '@/pages/dashboard/ModulePages';

const PROTECTED_ROLES: Role[] = ['admin', 'principal', 'chairman', 'hod', 'hr_placement', 'faculty', 'student', 'parent', 'librarian', 'hostel_warden', 'transport_manager'];

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center"><div className="animate-spin w-8 h-8 border-4 border-royal-500 border-t-transparent rounded-full" /></div>;
  if (!user) return <Navigate to="/login" replace />;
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

            {/* Dashboard routes */}
            <Route path="/dashboard" element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
              <Route index element={<DashboardPage />} />
              <Route path="student-360" element={<Student360Page />} />
              <Route path="scanner" element={<SmartScannerPage />} />
              <Route path="students" element={<StudentsPage />} />
              <Route path="faculty" element={<FacultyPage />} />
              <Route path="departments" element={<DeptDashPage />} />
              <Route path="subjects" element={<SubjectsPage />} />
              <Route path="attendance" element={<AttendancePage />} />
              <Route path="timetable" element={<TimetablePage />} />
              <Route path="assignments" element={<AssignmentsPage />} />
              <Route path="exams" element={<ExamsPage />} />
              <Route path="results" element={<ResultsPage />} />
              <Route path="admissions" element={<AdmissionsDashPage />} />
              <Route path="fees" element={<FeesPage />} />
              <Route path="library" element={<LibDashPage />} />
              <Route path="hostel" element={<HostelDashPage />} />
              <Route path="transport" element={<TransportDashPage />} />
              <Route path="placement" element={<PlacementPage />} />
              <Route path="research" element={<ResearchDashPage />} />
              <Route path="events" element={<EventsDashPage />} />
              <Route path="clubs" element={<ClubsDashPage />} />
              <Route path="certificates" element={<CertificatesPage />} />
              <Route path="inventory" element={<InventoryPage />} />
              <Route path="maintenance" element={<MaintenancePage />} />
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
