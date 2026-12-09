import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { SplashPage } from './pages/SplashPage';
import { WelcomePage } from './pages/WelcomePage';
import {
  ForgotPasswordPage,
  LegalPage,
  LoginPage,
  ResetPasswordPage,
  SignUpPage,
  VerifyPage,
} from './pages/AuthPages';
import { OnboardingPage } from './pages/OnboardingPage';
import { HomePage } from './pages/HomePage';
import { TripsPage } from './pages/TripsPage';
import { TripDetailPage } from './pages/TripDetailPage';
import {
  TripBudgetPage,
  TripEditPage,
  TripItineraryPage,
  TripSafetyPage,
  TripSharePage,
  TripWeatherPage,
} from './pages/TripSubPages';
import { BookingPage } from './pages/BookingPage';
import { ActiveTripPage, ReviewPage } from './pages/ActiveTripPage';
import { ExploreDetailPage, ExplorePage } from './pages/ExplorePage';
import { AlertsPage } from './pages/AlertsPage';
import { ProfilePage } from './pages/ProfilePage';
import {
  AboutPage,
  EmergencyContactsPage,
  HelpPage,
  NotificationSettingsPage,
  PaymentMethodsPage,
  PreferencesPage,
  ProfileEditPage,
  SavedPlacesPage,
  SecurityPage,
} from './pages/ProfileSubPages';

function RequireAuth({ children }) {
  const { isAuthenticated } = useApp();
  if (!isAuthenticated) {
    return <Navigate to="/welcome" replace />;
  }
  return children;
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<SplashPage />} />
          <Route path="/welcome" element={<WelcomePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignUpPage />} />
          <Route path="/verify" element={<VerifyPage />} />
          <Route path="/forgot" element={<ForgotPasswordPage />} />
          <Route path="/reset" element={<ResetPasswordPage />} />
          <Route path="/terms" element={<LegalPage type="terms" />} />
          <Route path="/privacy" element={<LegalPage type="privacy" />} />

          <Route path="/onboarding/:step" element={<RequireAuth><OnboardingPage /></RequireAuth>} />
          <Route path="/home" element={<RequireAuth><HomePage /></RequireAuth>} />
          <Route path="/trips" element={<RequireAuth><TripsPage /></RequireAuth>} />
          <Route path="/trips/:id" element={<RequireAuth><TripDetailPage /></RequireAuth>} />
          <Route path="/trips/:id/edit" element={<RequireAuth><TripEditPage /></RequireAuth>} />
          <Route path="/trips/:id/weather" element={<RequireAuth><TripWeatherPage /></RequireAuth>} />
          <Route path="/trips/:id/safety" element={<RequireAuth><TripSafetyPage /></RequireAuth>} />
          <Route path="/trips/:id/budget" element={<RequireAuth><TripBudgetPage /></RequireAuth>} />
          <Route path="/trips/:id/itinerary" element={<RequireAuth><TripItineraryPage /></RequireAuth>} />
          <Route path="/trips/:id/share" element={<RequireAuth><TripSharePage /></RequireAuth>} />

          <Route path="/booking/:id" element={<RequireAuth><BookingPage /></RequireAuth>} />
          <Route path="/active/:id" element={<RequireAuth><ActiveTripPage /></RequireAuth>} />
          <Route path="/review/:id" element={<RequireAuth><ReviewPage /></RequireAuth>} />

          <Route path="/explore" element={<RequireAuth><ExplorePage /></RequireAuth>} />
          <Route path="/explore/:placeId" element={<RequireAuth><ExploreDetailPage /></RequireAuth>} />
          <Route path="/alerts" element={<RequireAuth><AlertsPage /></RequireAuth>} />

          <Route path="/profile" element={<RequireAuth><ProfilePage /></RequireAuth>} />
          <Route path="/profile/edit" element={<RequireAuth><ProfileEditPage /></RequireAuth>} />
          <Route path="/profile/preferences" element={<RequireAuth><PreferencesPage /></RequireAuth>} />
          <Route path="/profile/saved" element={<RequireAuth><SavedPlacesPage /></RequireAuth>} />
          <Route path="/profile/contacts" element={<RequireAuth><EmergencyContactsPage /></RequireAuth>} />
          <Route path="/profile/payments" element={<RequireAuth><PaymentMethodsPage /></RequireAuth>} />
          <Route path="/settings/notifications" element={<RequireAuth><NotificationSettingsPage /></RequireAuth>} />
          <Route path="/profile/security" element={<RequireAuth><SecurityPage /></RequireAuth>} />
          <Route path="/help" element={<RequireAuth><HelpPage /></RequireAuth>} />
          <Route path="/about" element={<RequireAuth><AboutPage /></RequireAuth>} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}
