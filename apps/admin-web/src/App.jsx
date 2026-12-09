import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AdminProvider, useAdmin } from './context/AdminContext';
import {
  AdminAlertsPage,
  AdminAuthPage,
  AdminContentPage,
  AdminDashboardPage,
  AdminNewAlertPage,
  AdminOperatorsPage,
  AdminReportsPage,
  AdminSettingsPage,
  AdminTripsPage,
  AdminUserDetailPage,
  AdminUsersPage,
  AdminVerifyPage,
} from './pages/AdminPages';

function RequireAdminAuth({ children }) {
  const { isAuthenticated, isVerified } = useAdmin();
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  if (!isVerified) {
    return <Navigate to="/verify" replace />;
  }
  return children;
}

export default function App() {
  return (
    <AdminProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<AdminAuthPage mode="login" />} />
          <Route path="/register" element={<AdminAuthPage mode="register" />} />
          <Route path="/verify" element={<AdminVerifyPage />} />
          <Route path="/" element={<RequireAdminAuth><AdminDashboardPage /></RequireAdminAuth>} />
          <Route path="/users" element={<RequireAdminAuth><AdminUsersPage /></RequireAdminAuth>} />
          <Route path="/users/:email" element={<RequireAdminAuth><AdminUserDetailPage /></RequireAdminAuth>} />
          <Route path="/operators" element={<RequireAdminAuth><AdminOperatorsPage /></RequireAdminAuth>} />
          <Route path="/trips" element={<RequireAdminAuth><AdminTripsPage /></RequireAdminAuth>} />
          <Route path="/alerts" element={<RequireAdminAuth><AdminAlertsPage /></RequireAdminAuth>} />
          <Route path="/alerts/new" element={<RequireAdminAuth><AdminNewAlertPage /></RequireAdminAuth>} />
          <Route path="/content" element={<RequireAdminAuth><AdminContentPage /></RequireAdminAuth>} />
          <Route path="/reports" element={<RequireAdminAuth><AdminReportsPage /></RequireAdminAuth>} />
          <Route path="/settings" element={<RequireAdminAuth><AdminSettingsPage /></RequireAdminAuth>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AdminProvider>
  );
}
