import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProviderProvider, useProvider } from './context/ProviderContext';
import {
  ProviderAuthPage,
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

function RequireProviderAuth({ children }) {
  const { isAuthenticated } = useProvider();
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

export default function App() {
  return (
    <ProviderProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<ProviderAuthPage mode="login" />} />
          <Route path="/register" element={<ProviderAuthPage mode="register" />} />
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
