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

function RequireVerifiedAuth({ children }) {
  const { isAuthenticated, isVerified } = useApp();
  if (!isAuthenticated) {
    return <Navigate to="/welcome" replace />;
  }
  if (!isVerified) {
    return <Navigate to="/verify" replace />;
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

          <Route path="/onboarding/:step" element={<RequireVerifiedAuth><OnboardingPage /></RequireVerifiedAuth>} />
          <Route path="/home" element={<RequireVerifiedAuth><HomePage /></RequireVerifiedAuth>} />
          <Route path="/trips" element={<RequireVerifiedAuth><TripsPage /></RequireVerifiedAuth>} />
          <Route path="/trips/:id" element={<RequireVerifiedAuth><TripDetailPage /></RequireVerifiedAuth>} />
          <Route path="/trips/:id/edit" element={<RequireVerifiedAuth><TripEditPage /></RequireVerifiedAuth>} />
          <Route path="/trips/:id/weather" element={<RequireVerifiedAuth><TripWeatherPage /></RequireVerifiedAuth>} />
          <Route path="/trips/:id/safety" element={<RequireVerifiedAuth><TripSafetyPage /></RequireVerifiedAuth>} />
          <Route path="/trips/:id/budget" element={<RequireVerifiedAuth><TripBudgetPage /></RequireVerifiedAuth>} />
          <Route path="/trips/:id/itinerary" element={<RequireVerifiedAuth><TripItineraryPage /></RequireVerifiedAuth>} />

          <Route path="/booking/:id" element={<RequireVerifiedAuth><BookingPage /></RequireVerifiedAuth>} />
          <Route path="/active/:id" element={<RequireVerifiedAuth><ActiveTripPage /></RequireVerifiedAuth>} />
          <Route path="/review/:id" element={<RequireVerifiedAuth><ReviewPage /></RequireVerifiedAuth>} />

          <Route path="/explore" element={<RequireVerifiedAuth><ExplorePage /></RequireVerifiedAuth>} />
          <Route path="/explore/:placeId" element={<RequireVerifiedAuth><ExploreDetailPage /></RequireVerifiedAuth>} />
          <Route path="/alerts" element={<RequireVerifiedAuth><AlertsPage /></RequireVerifiedAuth>} />

          <Route path="/profile" element={<RequireVerifiedAuth><ProfilePage /></RequireVerifiedAuth>} />
          <Route path="/profile/edit" element={<RequireVerifiedAuth><ProfileEditPage /></RequireVerifiedAuth>} />
          <Route path="/profile/preferences" element={<RequireVerifiedAuth><PreferencesPage /></RequireVerifiedAuth>} />
          <Route path="/profile/saved" element={<RequireVerifiedAuth><SavedPlacesPage /></RequireVerifiedAuth>} />
          <Route path="/profile/contacts" element={<RequireVerifiedAuth><EmergencyContactsPage /></RequireVerifiedAuth>} />
          <Route path="/profile/payments" element={<RequireVerifiedAuth><PaymentMethodsPage /></RequireVerifiedAuth>} />
          <Route path="/settings/notifications" element={<RequireVerifiedAuth><NotificationSettingsPage /></RequireVerifiedAuth>} />
          <Route path="/profile/security" element={<RequireVerifiedAuth><SecurityPage /></RequireVerifiedAuth>} />
          <Route path="/help" element={<RequireVerifiedAuth><HelpPage /></RequireVerifiedAuth>} />
          <Route path="/about" element={<RequireVerifiedAuth><AboutPage /></RequireVerifiedAuth>} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}
