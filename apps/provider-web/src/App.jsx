import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProviderProvider, useProvider } from './context/ProviderContext';
import {
  ProviderAvailabilityPage,
  ProviderBookingsPage,
  ProviderCancellationsPage,
  ProviderFleetPage,
  ProviderOverviewPage,
  ProviderPerformancePage,
  ProviderPricingPage,
  ProviderSchedulesPage,
  ProviderSettlementsPage,
  ProviderSupportPage,
} from './pages/ProviderPages';
import {
  ProviderAuthPage,
  ProviderForgotPasswordPage,
  ProviderResetPasswordPage,
  ProviderVerifyPage,
} from './pages/ProviderAuthPages';

function RequireProviderAuth({ children }) {
  const { isAuthenticated, isVerified } = useProvider();
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  if (!isVerified) {
    return <Navigate to="/verify" replace />;
  }
  return children;
}

function RedirectIfVerified({ children }) {
  const { isAuthenticated, isVerified } = useProvider();
  if (isAuthenticated && isVerified) {
    return <Navigate to="/" replace />;
  }
  return children;
}

export default function App() {
  return (
    <ProviderProvider>
      <BrowserRouter>
        <Routes>
          <Route
            path="/login"
            element={
              <RedirectIfVerified>
                <ProviderAuthPage key="login" mode="login" />
              </RedirectIfVerified>
            }
          />
          <Route
            path="/register"
            element={
              <RedirectIfVerified>
                <ProviderAuthPage key="register" mode="register" />
              </RedirectIfVerified>
            }
          />
          <Route path="/verify" element={<ProviderVerifyPage />} />
          <Route path="/forgot" element={<ProviderForgotPasswordPage />} />
          <Route path="/reset" element={<ProviderResetPasswordPage />} />
          <Route path="/" element={<RequireProviderAuth><ProviderOverviewPage /></RequireProviderAuth>} />
          <Route path="/schedules" element={<RequireProviderAuth><ProviderSchedulesPage /></RequireProviderAuth>} />
          <Route path="/availability" element={<RequireProviderAuth><ProviderAvailabilityPage /></RequireProviderAuth>} />
          <Route path="/pricing" element={<RequireProviderAuth><ProviderPricingPage /></RequireProviderAuth>} />
          <Route path="/bookings" element={<RequireProviderAuth><ProviderBookingsPage /></RequireProviderAuth>} />
          <Route path="/cancellations" element={<RequireProviderAuth><ProviderCancellationsPage /></RequireProviderAuth>} />
          <Route path="/fleet" element={<RequireProviderAuth><ProviderFleetPage /></RequireProviderAuth>} />
          <Route path="/settlements" element={<RequireProviderAuth><ProviderSettlementsPage /></RequireProviderAuth>} />
          <Route path="/performance" element={<RequireProviderAuth><ProviderPerformancePage /></RequireProviderAuth>} />
          <Route path="/support" element={<RequireProviderAuth><ProviderSupportPage /></RequireProviderAuth>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </ProviderProvider>
  );
}
