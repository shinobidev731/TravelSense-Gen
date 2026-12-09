import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getCorridorProfile } from '../data/mockData';

const API_BASE = 'http://localhost:4000';
const SESSION_KEY = 'ts_traveler_session_v2';

const AppContext = createContext(null);

function loadSession() {
  try {
    localStorage.removeItem('ts_traveler_app_v1'); // Clear legacy demo cache
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

async function apiRequest(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export function AppProvider({ children }) {
  const initialSession = loadSession();
  const [session, setSession] = useState(initialSession);
  const [user, setUser] = useState(initialSession?.user || null);
  const [trips, setTrips] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [savedPlaceIds, setSavedPlaceIds] = useState([]);
  const [readAlertIds, setReadAlertIds] = useState([]);
  const [pendingOtpHint, setPendingOtpHint] = useState('');
  const [planDrawerState, setPlanDrawerState] = useState({
    open: false,
    prefillDestination: '',
    prefillOrigin: 'Lagos',
  });
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, tone = 'success') => {
    const id = Date.now();
    setToast({ id, message, tone });
    setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3600);
  }, []);

  const persistSession = useCallback((nextSession) => {
    setSession(nextSession);
    if (nextSession) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(nextSession));
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
  }, []);

  const sessionUserId = session?.userId || '';

  const syncFromServer = useCallback(
    async (activeUserId) => {
      try {
        const uid = activeUserId ?? sessionUserId;
        const data = await apiRequest(`/api/state/traveler?userId=${encodeURIComponent(uid)}`);
        if (uid && !data.user) {
          persistSession(null);
          setUser(null);
          setTrips([]);
          setBookings([]);
          return;
        }
        if (data.user) {
          if (data.user.status === 'Suspended') {
            persistSession(null);
            setUser(null);
            showToast('Your account was suspended by an administrator', 'error');
            return;
          }
          setUser(data.user);
          setSavedPlaceIds(data.user.savedPlaceIds || []);
        }
        setTrips(data.trips || []);
        setBookings(data.bookings || []);
        setSchedules(data.schedules || []);
        setAlerts(
          (data.alerts || []).map((a) => ({
            ...a,
            read: readAlertIds.includes(a.id),
          }))
        );
      } catch {
        // Keep current view if API momentarily unreachable
      }
    },
    [sessionUserId, persistSession, showToast, readAlertIds]
  );

  useEffect(() => {
    const t = setTimeout(() => {
      syncFromServer();
    }, 0);
    const ev = new EventSource(`${API_BASE}/api/events`);
    ev.onmessage = () => {
      syncFromServer();
    };
    return () => {
      clearTimeout(t);
      ev.close();
    };
  }, [syncFromServer]);

  const signup = async ({ name, email, phone, password, homeCity }) => {
    const data = await apiRequest('/api/auth/traveler/signup', {
      method: 'POST',
      body: JSON.stringify({ name, email, phone, password, homeCity }),
    });
    const nextSess = { token: data.token, userId: data.user.id, user: data.user };
    persistSession(nextSess);
    setUser(data.user);
    setPendingOtpHint(data.verificationCodeHint || '123456');
    showToast(`Account created! Verification code: ${data.verificationCodeHint}`);
    return data;
  };

  const verifyCode = async (email, code) => {
    const data = await apiRequest('/api/auth/traveler/verify', {
      method: 'POST',
      body: JSON.stringify({ email, code }),
    });
    setUser(data.user);
    if (session) {
      persistSession({ ...session, user: data.user });
    }
    showToast('Email verified successfully');
    return data.user;
  };

  const login = async (email, password) => {
    const data = await apiRequest('/api/auth/traveler/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    const nextSess = { token: data.token, userId: data.user.id, user: data.user };
    persistSession(nextSess);
    setUser(data.user);
    await syncFromServer(data.user.id);
    showToast(`Welcome back, ${data.user.firstName}`);
    return data.user;
  };

  const resetPassword = async (email, password) => {
    await apiRequest('/api/auth/traveler/reset-password', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    showToast('Password updated — log in with your new password');
  };

  const logout = () => {
    persistSession(null);
    setUser(null);
    setTrips([]);
    setBookings([]);
    showToast('Signed out safely', 'info');
  };

  const completeOnboarding = async (prefsPatch) => {
    if (!user) return;
    const patch = {
      onboardingCompleted: true,
      homeCity: prefsPatch?.defaultOrigin || user.homeCity,
      preferences: { ...user.preferences, ...prefsPatch },
    };
    const data = await apiRequest(`/api/travelers/${user.id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    setUser(data.user);
    showToast('Traveler workspace ready');
  };

  const openPlanDrawer = (prefill = {}) => {
    setPlanDrawerState({
      open: true,
      prefillDestination: prefill.destination || '',
      prefillOrigin: prefill.origin || user?.homeCity || 'Lagos',
    });
  };

  const closePlanDrawer = () => {
    setPlanDrawerState((prev) => ({ ...prev, open: false }));
  };

  const addTrip = async (payload) => {
    if (!user) return null;
    const profile = getCorridorProfile(payload.origin, payload.destination);
    const body = {
      userId: user.id,
      travelerName: user.name,
      travelerEmail: user.email,
      title: payload.title || `${payload.origin} to ${payload.destination}`,
      origin: payload.origin,
      destination: payload.destination,
      date: payload.date,
      endDate: payload.endDate || payload.date,
      departureTime: payload.departureTime || profile.recommendedDeparture,
      mode: payload.mode || 'Intercity Coach',
      routeId: payload.routeId || 'rt-main',
      routeName: payload.routeName || profile.routes[0].name,
      travelers: Number(payload.travelers) || 1,
      status: payload.status || 'Planned',
      readiness: payload.status === 'Draft' ? 55 : 82,
      eveningReminder: true,
      weatherSummary: profile.weatherSummary,
      safetyLevel: profile.safetyLevel,
      budget: payload.budget || {
        limit: 40000,
        transport: profile.fareRange.min,
        foodAndStops: 4500,
        accommodation: 15000,
        buffer: 3000,
      },
      checklist: payload.checklist || [
        { id: `chk-${Date.now()}-1`, label: 'Compare morning departures & book seat', done: false },
        { id: `chk-${Date.now()}-2`, label: 'Share itinerary with emergency contact', done: false },
        { id: `chk-${Date.now()}-3`, label: 'Review corridor weather before bed', done: false },
      ],
      bookingId: null,
      liveProgress: 0,
      checkIns: [],
      notes: payload.notes || '',
    };
    const data = await apiRequest('/api/trips', {
      method: 'POST',
      body: JSON.stringify(body),
    });
    setTrips((prev) => [data.trip, ...prev]);
    showToast(
      data.trip.status === 'Draft'
        ? `Saved draft: ${data.trip.title}`
        : `Trip planned: ${data.trip.title}`
    );
    return data.trip;
  };

  const updateTrip = async (tripId, patch) => {
    const data = await apiRequest(`/api/trips/${tripId}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    setTrips((prev) => prev.map((t) => (t.id === tripId ? data.trip : t)));
  };

  const deleteTrip = async (tripId) => {
    await apiRequest(`/api/trips/${tripId}`, { method: 'DELETE' });
    setTrips((prev) => prev.filter((t) => t.id !== tripId));
    showToast('Trip removed from workspace', 'info');
  };

  const startTrip = async (tripId) => {
    const target = trips.find((t) => t.id === tripId);
    if (!target) return;
    await updateTrip(tripId, {
      status: 'In progress',
      liveProgress: Math.max(target.liveProgress || 0, 28),
      checkIns: target.checkIns?.length
        ? target.checkIns
        : [
            {
              id: `ci-${Date.now()}`,
              time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              location: `${target.origin} Departure Terminal`,
              note: 'Departed terminal safely',
            },
          ],
    });
    showToast('Trip is now active — synced to Admin monitor');
  };

  const addCheckIn = async (tripId, location, note) => {
    const target = trips.find((t) => t.id === tripId);
    if (!target) return;
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    await updateTrip(tripId, {
      liveProgress: Math.min(95, (target.liveProgress || 25) + 22),
      checkIns: [
        {
          id: `ci-${Date.now()}`,
          time,
          location: location || 'Highway Corridor Check-in',
          note: note || 'Checked in safe',
        },
        ...(target.checkIns || []),
      ],
    });
    showToast('Safe check-in recorded & synced');
  };

  const endTrip = async (tripId) => {
    await updateTrip(tripId, {
      status: 'Completed',
      liveProgress: 100,
      readiness: 100,
    });
    showToast('Welcome! Arrival logged across TravelSense');
  };

  const addReview = async (tripId, review) => {
    await updateTrip(tripId, { review });
    showToast('Thank you for rating your corridor journey');
  };

  const addSafetyReport = async ({ corridor, type, description }) => {
    await apiRequest('/api/alerts', {
      method: 'POST',
      body: JSON.stringify({
        category: 'Safety',
        severity: 'Caution',
        title: `Traveler Report: ${type}`,
        corridor,
        body: description,
      }),
    });
    await syncFromServer();
    showToast('Corridor hazard report published live');
  };

  const createBooking = async ({
    tripId,
    scheduleId,
    seat,
    passengerName,
    passengerPhone,
    paymentMethod,
    paymentSummary,
    payerName,
  }) => {
    const data = await apiRequest('/api/bookings', {
      method: 'POST',
      body: JSON.stringify({
        userId: user.id,
        tripId,
        scheduleId,
        seat,
        passengerName,
        passengerPhone,
        paymentMethod,
        paymentSummary,
        payerName,
      }),
    });
    await syncFromServer();
    showToast(`E-Ticket ${data.booking.ticketCode} issued & synced to Operator!`);
    return data.booking;
  };

  const cancelBooking = async (bookingId) => {
    await apiRequest(`/api/bookings/${bookingId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'Cancelled' }),
    });
    await syncFromServer();
    showToast('Booking cancelled and seat released to operator', 'info');
  };

  const markAlertRead = (alertId) => {
    setReadAlertIds((prev) => (prev.includes(alertId) ? prev : [...prev, alertId]));
    setAlerts((prev) =>
      prev.map((a) => (a.id === alertId ? { ...a, read: true } : a))
    );
  };

  const markAllAlertsRead = () => {
    const ids = alerts.map((a) => a.id);
    setReadAlertIds(ids);
    setAlerts((prev) => prev.map((a) => ({ ...a, read: true })));
    showToast('All alerts marked as read');
  };

  const toggleSavePlace = async (placeId) => {
    if (!user) return;
    const exists = savedPlaceIds.includes(placeId);
    const next = exists
      ? savedPlaceIds.filter((id) => id !== placeId)
      : [...savedPlaceIds, placeId];
    setSavedPlaceIds(next);
    await apiRequest(`/api/travelers/${user.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ savedPlaceIds: next }),
    });
    showToast(exists ? 'Removed from saved places' : 'Saved destination to your list', exists ? 'info' : 'success');
  };

  const updateUserProfile = async (patch) => {
    if (!user) return;
    const data = await apiRequest(`/api/travelers/${user.id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    setUser(data.user);
    if (session) persistSession({ ...session, user: data.user });
    showToast('Account settings updated');
  };

  const isAuthenticated = Boolean(session?.token && user);
  const onboardingCompleted = Boolean(user?.onboardingCompleted);

  const unreadAlertsCount = useMemo(
    () => alerts.filter((a) => !a.read).length,
    [alerts]
  );

  const activeTrip = useMemo(
    () => trips.find((t) => t.status === 'In progress') || null,
    [trips]
  );

  const nextUpcomingTrip = useMemo(
    () =>
      trips.find((t) => t.status === 'Planned') ||
      trips.find((t) => t.status === 'Draft') ||
      null,
    [trips]
  );

  const value = {
    isAuthenticated,
    onboardingCompleted,
    user: user || {
      name: '',
      firstName: '',
      initials: 'TS',
      email: '',
      phone: '',
      homeCity: 'Lagos',
      emergencyContacts: [],
      preferences: {},
      notificationSettings: {},
      paymentMethods: [],
    },
    trips,
    alerts,
    bookings,
    schedules,
    savedPlaceIds,
    unreadAlertsCount,
    activeTrip,
    nextUpcomingTrip,
    pendingOtpHint,
    planDrawerState,
    toast,
    showToast,
    login,
    signup,
    verifyCode,
    resetPassword,
    logout,
    completeOnboarding,
    openPlanDrawer,
    closePlanDrawer,
    addTrip,
    updateTrip,
    deleteTrip,
    startTrip,
    addCheckIn,
    endTrip,
    addReview,
    addSafetyReport,
    createBooking,
    cancelBooking,
    markAlertRead,
    markAllAlertsRead,
    toggleSavePlace,
    updateUserProfile,
    syncFromServer,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
