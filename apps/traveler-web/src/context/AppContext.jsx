import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { API_BASE } from '../config/api';

const SESSION_KEY = 'ts_traveler_session_v3';

const AppContext = createContext(null);

function loadSession() {
  try {
    localStorage.removeItem('ts_traveler_app_v1');
    localStorage.removeItem('ts_traveler_session_v2');
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

async function apiRequest(path, options = {}, token = '') {
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };
  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.data = data;
    throw err;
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
  const [savedPlaces, setSavedPlaces] = useState([]);
  const [readAlertIds, setReadAlertIds] = useState([]);
  const [lastSyncedAt, setLastSyncedAt] = useState('');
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

  const sessionToken = session?.token || '';
  const isUserVerified = Boolean(user?.verified);

  const syncFromServer = useCallback(
    async (explicitToken) => {
      const tok = explicitToken ?? sessionToken;
      if (!tok) return;
      try {
        const data = await apiRequest('/api/state/traveler', {}, tok);
        if (data.user) {
          if (data.user.status === 'Suspended') {
            persistSession(null);
            setUser(null);
            showToast('Your account was suspended by an administrator', 'error');
            return;
          }
          setUser(data.user);
          setSavedPlaces(data.user.savedPlaces || []);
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
        setLastSyncedAt(
          new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        );
      } catch (err) {
        if (err.status === 401) {
          persistSession(null);
          setUser(null);
          setTrips([]);
          setBookings([]);
        }
      }
    },
    [sessionToken, persistSession, showToast, readAlertIds]
  );

  useEffect(() => {
    if (!sessionToken || !isUserVerified) return undefined;
    const t = setTimeout(() => {
      syncFromServer();
    }, 0);
    const ev = new EventSource(`${API_BASE}/api/events`);
    ev.onmessage = () => syncFromServer();
    return () => {
      clearTimeout(t);
      ev.close();
    };
  }, [sessionToken, isUserVerified, syncFromServer]);

  const signup = async ({ name, email, phone, password, homeCity }) => {
    const data = await apiRequest('/api/auth/traveler/signup', {
      method: 'POST',
      body: JSON.stringify({ name, email, phone, password, homeCity }),
    });
    const nextSess = { token: data.token, user: data.user };
    persistSession(nextSess);
    setUser(data.user);
    showToast('Account created — verify your email to continue');
    return data;
  };

  const verifyCode = async (email, code) => {
    const data = await apiRequest('/api/auth/verify', {
      method: 'POST',
      body: JSON.stringify({ email, role: 'traveler', code }),
    });
    const nextSess = { token: data.token, user: data.account };
    persistSession(nextSess);
    setUser(data.account);
    await syncFromServer(data.token);
    showToast('Email verified successfully');
    return data.account;
  };

  const resendOtp = async (email) => {
    const data = await apiRequest('/api/auth/resend-otp', {
      method: 'POST',
      body: JSON.stringify({ email, role: 'traveler' }),
    });
    showToast(data.message || 'Verification code resent');
    return data;
  };

  const login = async (email, password) => {
    try {
      const data = await apiRequest('/api/auth/traveler/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      const nextSess = { token: data.token, user: data.user };
      persistSession(nextSess);
      setUser(data.user);
      await syncFromServer(data.token);
      showToast(`Welcome back, ${data.user.firstName}`);
      return { user: data.user, verificationRequired: false };
    } catch (err) {
      if (err.data?.verificationRequired && err.data?.user) {
        persistSession({ token: err.data.token, user: err.data.user });
        setUser(err.data.user);
        return { user: err.data.user, verificationRequired: true };
      }
      throw err;
    }
  };

  const forgotPassword = async (email) => {
    const data = await apiRequest('/api/auth/traveler/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
    showToast(data.message || 'Reset code dispatched');
    return data;
  };

  const resetPassword = async (email, code, password) => {
    await apiRequest('/api/auth/traveler/reset-password', {
      method: 'POST',
      body: JSON.stringify({ email, code, password }),
    });
    showToast('Password updated — log in with your new credentials');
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
    const data = await apiRequest(
      `/api/travelers/${user.id}`,
      { method: 'PATCH', body: JSON.stringify(patch) },
      sessionToken
    );
    setUser(data.user);
    persistSession({ token: sessionToken, user: data.user });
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

  const fetchLiveWeather = useCallback(async (city) => {
    const data = await apiRequest(`/api/weather?city=${encodeURIComponent(city || 'Lagos')}`);
    return data.weather;
  }, []);

  const fetchLiveCorridor = useCallback(async (origin, destination) => {
    const data = await apiRequest(
      `/api/corridor?origin=${encodeURIComponent(origin || 'Lagos')}&destination=${encodeURIComponent(destination || 'Ibadan')}`
    );
    return data.corridor;
  }, []);

  const addTrip = async (payload) => {
    if (!user) return null;
    const body = {
      travelerName: user.name,
      travelerEmail: user.email,
      title: payload.title || `${payload.origin} to ${payload.destination}`,
      origin: payload.origin,
      destination: payload.destination,
      date: payload.date,
      endDate: payload.endDate || payload.date,
      departureTime: payload.departureTime || '06:30 AM',
      mode: payload.mode || 'Intercity Coach',
      routeId: payload.routeId || 'rt-main',
      routeName: payload.routeName || `${payload.origin}–${payload.destination} Highway`,
      travelers: Number(payload.travelers) || 1,
      status: payload.status || 'Planned',
      readiness: payload.status === 'Draft' ? 55 : 82,
      eveningReminder: true,
      weatherSummary: payload.weatherSummary || '',
      safetyLevel: payload.safetyLevel || 'Clear',
      budget: payload.budget || {
        limit: 40000,
        transport: 0,
        foodAndStops: 4500,
        accommodation: 15000,
        buffer: 3000,
      },
      checklist: payload.checklist || [
        { id: `chk-${Date.now()}-1`, label: 'Compare morning departures & book seat', done: false },
        { id: `chk-${Date.now()}-2`, label: 'Share itinerary with emergency contact', done: false },
        { id: `chk-${Date.now()}-3`, label: 'Review corridor weather before departure', done: false },
      ],
      bookingId: null,
      liveProgress: 0,
      checkIns: [],
      notes: payload.notes || '',
    };
    const data = await apiRequest(
      '/api/trips',
      { method: 'POST', body: JSON.stringify(body) },
      sessionToken
    );
    setTrips((prev) => [data.trip, ...prev]);
    showToast(
      data.trip.status === 'Draft'
        ? `Saved draft: ${data.trip.title}`
        : `Trip planned: ${data.trip.title}`
    );
    return data.trip;
  };

  const updateTrip = async (tripId, patch) => {
    const data = await apiRequest(
      `/api/trips/${tripId}`,
      { method: 'PATCH', body: JSON.stringify(patch) },
      sessionToken
    );
    setTrips((prev) => prev.map((t) => (t.id === tripId ? data.trip : t)));
  };

  const deleteTrip = async (tripId) => {
    await apiRequest(`/api/trips/${tripId}`, { method: 'DELETE' }, sessionToken);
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
              location: `${target.origin} Departure`,
              note: 'Departed safely',
            },
          ],
    });
    showToast('Trip is now active');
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
          location: location || 'Corridor Check-in',
          note: note || 'Checked in safe',
        },
        ...(target.checkIns || []),
      ],
    });
    showToast('Safe check-in recorded');
  };

  const endTrip = async (tripId) => {
    await updateTrip(tripId, {
      status: 'Completed',
      liveProgress: 100,
      readiness: 100,
    });
    showToast('Arrival confirmed — thank you for travelling with TravelSense');
  };

  const addReview = async (tripId, review) => {
    await updateTrip(tripId, { review });
    showToast('Thank you for rating your journey');
  };

  const addSafetyReport = async ({ corridor, type, description }) => {
    await apiRequest(
      '/api/alerts',
      {
        method: 'POST',
        body: JSON.stringify({
          category: 'Safety',
          severity: 'Caution',
          title: `Traveler Report: ${type}`,
          corridor,
          body: description,
        }),
      },
      sessionToken
    );
    await syncFromServer();
    showToast('Corridor hazard report published');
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
    const data = await apiRequest(
      '/api/bookings',
      {
        method: 'POST',
        body: JSON.stringify({
          tripId,
          scheduleId,
          seat,
          passengerName,
          passengerPhone,
          paymentMethod,
          paymentSummary,
          payerName,
        }),
      },
      sessionToken
    );
    await syncFromServer();
    showToast(`Ticket ${data.booking.ticketCode} issued`);
    return data.booking;
  };

  const cancelBooking = async (bookingId) => {
    await apiRequest(
      `/api/bookings/${bookingId}`,
      { method: 'PATCH', body: JSON.stringify({ status: 'Cancelled' }) },
      sessionToken
    );
    await syncFromServer();
    showToast('Booking cancelled and seat released', 'info');
  };

  const markAlertRead = (alertId) => {
    setReadAlertIds((prev) => (prev.includes(alertId) ? prev : [...prev, alertId]));
    setAlerts((prev) =>
      prev.map((a) => (a.id === alertId ? { ...a, read: true } : a))
    );
  };

  const markAllAlertsRead = () => {
    setReadAlertIds(alerts.map((a) => a.id));
    setAlerts((prev) => prev.map((a) => ({ ...a, read: true })));
    showToast('All alerts marked as read');
  };

  const toggleSavePlace = async (place) => {
    if (!user) return;
    const placeObj = typeof place === 'string' ? { id: place, name: place } : place;
    const exists = savedPlaces.some((p) => p.id === placeObj.id);
    const next = exists
      ? savedPlaces.filter((p) => p.id !== placeObj.id)
      : [placeObj, ...savedPlaces];
    setSavedPlaces(next);
    await apiRequest(
      `/api/travelers/${user.id}`,
      { method: 'PATCH', body: JSON.stringify({ savedPlaces: next }) },
      sessionToken
    );
    showToast(exists ? 'Removed from saved places' : 'Saved location', exists ? 'info' : 'success');
  };

  const updateUserProfile = async (patch) => {
    if (!user) return;
    const data = await apiRequest(
      `/api/travelers/${user.id}`,
      { method: 'PATCH', body: JSON.stringify(patch) },
      sessionToken
    );
    setUser(data.user);
    persistSession({ token: sessionToken, user: data.user });
    showToast('Profile settings updated');
  };

  const isAuthenticated = Boolean(session?.token && user);
  const isVerified = Boolean(user?.verified);
  const onboardingCompleted = Boolean(user?.onboardingCompleted);
  const savedPlaceIds = useMemo(() => savedPlaces.map((p) => p.id), [savedPlaces]);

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

  return (
    <AppContext.Provider
      value={{
        isAuthenticated,
        isVerified,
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
        savedPlaces,
        savedPlaceIds,
        unreadAlertsCount,
        activeTrip,
        nextUpcomingTrip,
        lastSyncedAt,
        planDrawerState,
        toast,
        showToast,
        login,
        signup,
        verifyCode,
        resendOtp,
        forgotPassword,
        resetPassword,
        logout,
        completeOnboarding,
        openPlanDrawer,
        closePlanDrawer,
        fetchLiveWeather,
        fetchLiveCorridor,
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
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
