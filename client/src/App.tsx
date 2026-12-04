import { Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { HomeRedirect, RequireAuth, RequireRole } from '@/components/RouteGuards';
import { AppShell } from '@/layouts/AppShell';
import { ApprovedChangesPage } from '@/pages/ApprovedChangesPage';
import { ComparisonPage } from '@/pages/ComparisonPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { DepartmentDeskPage } from '@/pages/DepartmentDeskPage';
import { LoginPage } from '@/pages/LoginPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { NotificationsPage } from '@/pages/NotificationsPage';
import { PendingChangesPage } from '@/pages/PendingChangesPage';
import { ProjectDetailsPage } from '@/pages/ProjectDetailsPage';
import { ProjectsPage } from '@/pages/ProjectsPage';
import { ReviewsPage } from '@/pages/ReviewsPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { UploadPage } from '@/pages/UploadPage';

export default function App() {
  return (
    <>
      <Routes>
        <Route path="/login" element={<LoginPage mode="login" />} />
        <Route path="/signup" element={<LoginPage mode="signup" />} />
        <Route element={<RequireAuth />}>
          <Route element={<AppShell />}>
            <Route index element={<HomeRedirect />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/projects" element={<ProjectsPage />} />
            <Route path="/projects/:projectId" element={<ProjectDetailsPage />} />
            <Route path="/projects/:projectId/upload" element={<RequireRole roles={['DESIGNER', 'REVIEWER']}><UploadPage /></RequireRole>} />
            <Route path="/projects/:projectId/comparisons/:comparisonId" element={<ComparisonPage />} />
            <Route path="/reviews" element={<RequireRole roles={['REVIEWER']}><ReviewsPage /></RequireRole>} />
            <Route path="/pending" element={<RequireRole roles={['DESIGNER']}><PendingChangesPage /></RequireRole>} />
            <Route path="/changes" element={<ApprovedChangesPage />} />
            <Route path="/marketing" element={<RequireRole roles={['MARKETING']}><DepartmentDeskPage department="MARKETING" /></RequireRole>} />
            <Route path="/sales" element={<RequireRole roles={['SALES']}><DepartmentDeskPage department="SALES" /></RequireRole>} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
      <Toaster position="top-right" />
    </>
  );
}
