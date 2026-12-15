import { Suspense, lazy, type ComponentType, type ReactNode } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import {
  ACADEMIC_STAFF_ROLES,
  ADMINISTRATION_ROLES,
  AuthProvider,
  EXEC_ROLES,
  FEE_ROLES,
  HOSTEL_ROLES,
  LIBRARY_ROLES,
  PLACEMENT_ROLES,
  SCANNER_ROLES,
  TRANSPORT_ROLES,
  useAuth,
} from '@/context/AuthContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { ToastProvider } from '@/context/ToastContext';
import { PublicLayout } from '@/components/PublicLayout';
import { DashboardLayout } from '@/components/DashboardLayout';
import { ErrorBoundary, PageLoader } from '@/components/ui/ErrorBoundary';
import type { Role } from '@/types';

function lazyNamed<TModule extends Record<string, any>, TKey extends keyof TModule>(
  loader: () => Promise<TModule>,
  key: TKey,
) {
  return lazy(async () => {
    const mod = await loader();
    return { default: mod[key] as ComponentType<any> };
  });
}

// Public & Auth lazy pages
const HomePage = lazyNamed(() => import('@/pages/public/HomePage'), 'HomePage');
const AboutPage = lazyNamed(() => import('@/pages/public/PublicPages'), 'AboutPage');
const AcademicsPage = lazyNamed(() => import('@/pages/public/PublicPages'), 'AcademicsPage');
const DepartmentsPage = lazyNamed(() => import('@/pages/public/PublicPages'), 'DepartmentsPage');
const DepartmentDetailPage = lazyNamed(() => import('@/pages/public/PublicPages'), 'DepartmentDetailPage');
const AdmissionsPage = lazyNamed(() => import('@/pages/public/PublicPages'), 'AdmissionsPage');
const CampusLifePage = lazyNamed(() => import('@/pages/public/PublicPages'), 'CampusLifePage');
const FacilitiesPage = lazyNamed(() => import('@/pages/public/PublicPages'), 'FacilitiesPage');
const ResearchPage = lazyNamed(() => import('@/pages/public/PublicPages'), 'ResearchPage');
const PlacementsPage = lazyNamed(() => import('@/pages/public/PublicPages'), 'PlacementsPage');
const LibraryPage = lazyNamed(() => import('@/pages/public/PublicPages'), 'LibraryPage');
const HostelPage = lazyNamed(() => import('@/pages/public/PublicPages'), 'HostelPage');
const TransportPage = lazyNamed(() => import('@/pages/public/PublicPages'), 'TransportPage');
const SportsPage = lazyNamed(() => import('@/pages/public/PublicPages'), 'SportsPage');
const ClubsPage = lazyNamed(() => import('@/pages/public/PublicPages'), 'ClubsPage');
const EventsPage = lazyNamed(() => import('@/pages/public/PublicPages'), 'EventsPage');
const NewsPage = lazyNamed(() => import('@/pages/public/PublicPages'), 'NewsPage');
const GalleryPage = lazyNamed(() => import('@/pages/public/PublicPages'), 'GalleryPage');
const AlumniPage = lazyNamed(() => import('@/pages/public/PublicPages'), 'AlumniPage');
const ContactPage = lazyNamed(() => import('@/pages/public/PublicPages'), 'ContactPage');

const LoginPage = lazyNamed(() => import('@/pages/LoginPage'), 'LoginPage');
const StudentLoginPage = lazyNamed(() => import('@/pages/StudentLoginPage'), 'StudentLoginPage');

// Dashboard lazy pages (route-level code splitting)
const DashboardPage = lazyNamed(() => import('@/pages/dashboard/DashboardPage'), 'DashboardPage');
const Student360Page = lazyNamed(() => import('@/pages/dashboard/Student360Page'), 'Student360Page');
const ParentsPage = lazyNamed(() => import('@/pages/dashboard/ParentsPage'), 'ParentsPage');
const SmartScannerPage = lazyNamed(() => import('@/pages/dashboard/SmartScannerPage'), 'SmartScannerPage');
const StudentsPage = lazyNamed(() => import('@/pages/dashboard/StudentsPage'), 'StudentsPage');
const PlacementPage = lazyNamed(() => import('@/pages/dashboard/PlacementPage'), 'PlacementPage');
const StudentIdPage = lazyNamed(() => import('@/pages/dashboard/StudentIdPage'), 'StudentIdPage');
const StudentTimetablePage = lazyNamed(() => import('@/pages/dashboard/StudentTimetablePage'), 'StudentTimetablePage');
const CoAttainmentPage = lazyNamed(() => import('@/pages/dashboard/IntelligencePages'), 'CoAttainmentPage');
const PredictionsPage = lazyNamed(() => import('@/pages/dashboard/IntelligencePages'), 'PredictionsPage');

const FacultyPage = lazyNamed(() => import('@/pages/dashboard/AcademicModules'), 'FacultyPage');
const DeptDashPage = lazyNamed(() => import('@/pages/dashboard/AcademicModules'), 'DepartmentsPage');
const SubjectsPage = lazyNamed(() => import('@/pages/dashboard/AcademicModules'), 'SubjectsPage');
const AttendancePage = lazyNamed(() => import('@/pages/dashboard/AcademicModules'), 'AttendancePage');
const TimetablePage = lazyNamed(() => import('@/pages/dashboard/AcademicModules'), 'TimetablePage');
const AssignmentsPage = lazyNamed(() => import('@/pages/dashboard/AcademicModules'), 'AssignmentsPage');
const ExamsPage = lazyNamed(() => import('@/pages/dashboard/AcademicModules'), 'ExamsPage');
const ResultsPage = lazyNamed(() => import('@/pages/dashboard/AcademicModules'), 'ResultsPage');

const AdmissionsDashPage = lazyNamed(() => import('@/pages/dashboard/ErpModules'), 'AdmissionsPage');
const FeesPage = lazyNamed(() => import('@/pages/dashboard/ErpModules'), 'FeesPage');
const LibDashPage = lazyNamed(() => import('@/pages/dashboard/ErpModules'), 'LibraryPage');
const HostelDashPage = lazyNamed(() => import('@/pages/dashboard/ErpModules'), 'HostelPage');
const TransportDashPage = lazyNamed(() => import('@/pages/dashboard/ErpModules'), 'TransportPage');
const InventoryPage = lazyNamed(() => import('@/pages/dashboard/ErpModules'), 'InventoryPage');
const MaintenancePage = lazyNamed(() => import('@/pages/dashboard/ErpModules'), 'MaintenancePage');
const ReportsPage = lazyNamed(() => import('@/pages/dashboard/ErpModules'), 'ReportsPage');

const ResearchDashPage = lazyNamed(() => import('@/pages/dashboard/ModulePages'), 'ResearchPage');
const EventsDashPage = lazyNamed(() => import('@/pages/dashboard/ModulePages'), 'EventsPage');
const ClubsDashPage = lazyNamed(() => import('@/pages/dashboard/ModulePages'), 'ClubsPage');
const CertificatesPage = lazyNamed(() => import('@/pages/dashboard/ModulePages'), 'CertificatesPage');
const AuditLogsPage = lazyNamed(() => import('@/pages/dashboard/ModulePages'), 'AuditLogsPage');
const NotificationsPage = lazyNamed(() => import('@/pages/dashboard/ModulePages'), 'NotificationsPage');
const SettingsPage = lazyNamed(() => import('@/pages/dashboard/ModulePages'), 'SettingsPage');
const ScanHistoryPage = lazyNamed(() => import('@/pages/dashboard/ModulePages'), 'ScanHistoryPage');

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center"><div className="animate-spin w-8 h-8 border-4 border-royal-500 border-t-transparent rounded-full" /></div>;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function RoleProtectedRoute({ children, roles }: { children: ReactNode; roles: Role[] }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center"><div className="animate-spin w-8 h-8 border-4 border-royal-500 border-t-transparent rounded-full" /></div>;
  if (!user) return <Navigate to="/login" replace />;
  if (!roles.includes(user.role)) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <ToastProvider>
          <ErrorBoundary>
            <BrowserRouter>
              <Suspense fallback={<PageLoader />}>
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
                    <Route path="student-360" element={<RoleProtectedRoute roles={[...ACADEMIC_STAFF_ROLES, 'student']}><Student360Page /></RoleProtectedRoute>} />
                    <Route path="parents" element={<RoleProtectedRoute roles={['admin', 'parent']}><ParentsPage /></RoleProtectedRoute>} />
                    <Route path="scanner" element={<RoleProtectedRoute roles={SCANNER_ROLES}><SmartScannerPage /></RoleProtectedRoute>} />
                    <Route path="students" element={<RoleProtectedRoute roles={ACADEMIC_STAFF_ROLES}><StudentsPage /></RoleProtectedRoute>} />
                    <Route path="faculty" element={<RoleProtectedRoute roles={[...EXEC_ROLES, 'hod']}><FacultyPage /></RoleProtectedRoute>} />
                    <Route path="departments" element={<RoleProtectedRoute roles={[...EXEC_ROLES, 'hod']}><DeptDashPage /></RoleProtectedRoute>} />
                    <Route path="subjects" element={<RoleProtectedRoute roles={ACADEMIC_STAFF_ROLES}><SubjectsPage /></RoleProtectedRoute>} />
                    <Route path="attendance" element={<RoleProtectedRoute roles={ACADEMIC_STAFF_ROLES}><AttendancePage /></RoleProtectedRoute>} />
                    <Route path="timetable" element={<RoleProtectedRoute roles={ACADEMIC_STAFF_ROLES}><TimetablePage /></RoleProtectedRoute>} />
                    <Route path="student-timetable" element={<RoleProtectedRoute roles={['student']}><StudentTimetablePage /></RoleProtectedRoute>} />
                    <Route path="assignments" element={<RoleProtectedRoute roles={[...ACADEMIC_STAFF_ROLES, 'student']}><AssignmentsPage /></RoleProtectedRoute>} />
                    <Route path="exams" element={<RoleProtectedRoute roles={[...ACADEMIC_STAFF_ROLES, 'student']}><ExamsPage /></RoleProtectedRoute>} />
                    <Route path="results" element={<RoleProtectedRoute roles={[...ACADEMIC_STAFF_ROLES, 'student']}><ResultsPage /></RoleProtectedRoute>} />
                    <Route path="co-attainment" element={<RoleProtectedRoute roles={ACADEMIC_STAFF_ROLES}><CoAttainmentPage /></RoleProtectedRoute>} />
                    <Route path="predictions" element={<RoleProtectedRoute roles={ACADEMIC_STAFF_ROLES}><PredictionsPage /></RoleProtectedRoute>} />
                    <Route path="admissions" element={<RoleProtectedRoute roles={ADMINISTRATION_ROLES}><AdmissionsDashPage /></RoleProtectedRoute>} />
                    <Route path="fees" element={<RoleProtectedRoute roles={[...FEE_ROLES, 'student']}><FeesPage /></RoleProtectedRoute>} />
                    <Route path="library" element={<RoleProtectedRoute roles={[...LIBRARY_ROLES, 'student']}><LibDashPage /></RoleProtectedRoute>} />
                    <Route path="hostel" element={<RoleProtectedRoute roles={[...HOSTEL_ROLES, 'student']}><HostelDashPage /></RoleProtectedRoute>} />
                    <Route path="transport" element={<RoleProtectedRoute roles={[...TRANSPORT_ROLES, 'student']}><TransportDashPage /></RoleProtectedRoute>} />
                    <Route path="placement" element={<RoleProtectedRoute roles={[...PLACEMENT_ROLES, 'student']}><PlacementPage /></RoleProtectedRoute>} />
                    <Route path="research" element={<RoleProtectedRoute roles={ADMINISTRATION_ROLES}><ResearchDashPage /></RoleProtectedRoute>} />
                    <Route path="events" element={<EventsDashPage />} />
                    <Route path="clubs" element={<ClubsDashPage />} />
                    <Route path="certificates" element={<RoleProtectedRoute roles={[...EXEC_ROLES, 'student']}><CertificatesPage /></RoleProtectedRoute>} />
                    <Route path="inventory" element={<RoleProtectedRoute roles={ADMINISTRATION_ROLES}><InventoryPage /></RoleProtectedRoute>} />
                    <Route path="maintenance" element={<RoleProtectedRoute roles={ADMINISTRATION_ROLES}><MaintenancePage /></RoleProtectedRoute>} />
                    <Route path="reports" element={<RoleProtectedRoute roles={[...EXEC_ROLES, 'hod', 'accountant']}><ReportsPage /></RoleProtectedRoute>} />
                    <Route path="audit" element={<RoleProtectedRoute roles={[...EXEC_ROLES, 'hod']}><AuditLogsPage /></RoleProtectedRoute>} />
                    <Route path="notifications" element={<NotificationsPage />} />
                    <Route path="settings" element={<RoleProtectedRoute roles={[...ADMINISTRATION_ROLES, 'student']}><SettingsPage /></RoleProtectedRoute>} />
                    <Route path="student-id" element={<RoleProtectedRoute roles={['student']}><StudentIdPage /></RoleProtectedRoute>} />
                    <Route path="scan-history" element={<RoleProtectedRoute roles={['student']}><ScanHistoryPage /></RoleProtectedRoute>} />
                  </Route>

                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </Suspense>
            </BrowserRouter>
          </ErrorBoundary>
        </ToastProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
