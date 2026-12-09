import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const API_BASE = (import.meta.env.VITE_API_BASE || 'http://localhost:4000').replace(/\/+$/, '');
const SESSION_KEY = 'ts_provider_session_v3';

const ProviderContext = createContext(null);

function loadSession() {
  try {
    localStorage.removeItem('ts_provider_app_v1');
    localStorage.removeItem('ts_provider_session_v2');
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

export function ProviderProvider({ children }) {
  const initialSession = loadSession();
  const [session, setSession] = useState(initialSession);
  const [operator, setOperator] = useState(initialSession?.operator || null);
  const [fleet, setFleet] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, tone = 'success') => {
    const id = Date.now();
    setToast({ id, message, tone });
    setTimeout(() => setToast((p) => (p?.id === id ? null : p)), 3400);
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
  const isVerified = Boolean(operator?.verified);

  const syncFromServer = useCallback(
    async (explicitToken) => {
      const tok = explicitToken ?? sessionToken;
      if (!tok) return;
      try {
        const data = await apiRequest('/api/state/provider', {}, tok);
        if (data.operator) {
          if (data.operator.status === 'Suspended') {
            persistSession(null);
            setOperator(null);
            showToast('Operator account suspended by Admin', 'error');
            return;
          }
          setOperator(data.operator);
        }
        setFleet(data.fleet || []);
        setSchedules(data.schedules || []);
        setBookings(data.bookings || []);
      } catch (err) {
        if (err.status === 401) {
          persistSession(null);
          setOperator(null);
          setFleet([]);
          setSchedules([]);
          setBookings([]);
        }
      }
    },
    [sessionToken, persistSession, showToast]
  );

  useEffect(() => {
    if (!sessionToken || !isVerified) return undefined;
    const t = setTimeout(() => {
      syncFromServer();
    }, 0);
    const ev = new EventSource(`${API_BASE}/api/events`);
    ev.onmessage = () => syncFromServer();
    return () => {
      clearTimeout(t);
      ev.close();
    };
  }, [sessionToken, isVerified, syncFromServer]);

  const registerOperator = async (payload) => {
    const data = await apiRequest('/api/auth/provider/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    const nextSess = { token: data.token, operator: data.operator };
    persistSession(nextSess);
    setOperator(data.operator);
    showToast('Operator created — email verification required');
    return data.operator;
  };

  const verifyCode = async (email, code) => {
    const data = await apiRequest('/api/auth/verify', {
      method: 'POST',
      body: JSON.stringify({ email, role: 'provider', code }),
    });
    const nextSess = { token: data.token, operator: data.account };
    persistSession(nextSess);
    setOperator(data.account);
    await syncFromServer(data.token);
    showToast('Operator account verified');
    return data.account;
  };

  const resendOtp = async (email) => {
    const data = await apiRequest('/api/auth/resend-otp', {
      method: 'POST',
      body: JSON.stringify({ email, role: 'provider' }),
    });
    showToast(data.message || 'Verification code resent');
    return data;
  };

  const login = async (email, password) => {
    try {
      const data = await apiRequest('/api/auth/provider/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      const nextSess = { token: data.token, operator: data.operator };
      persistSession(nextSess);
      setOperator(data.operator);
      await syncFromServer(data.token);
      showToast(`Signed in to ${data.operator.name}`);
      return { operator: data.operator, verificationRequired: false };
    } catch (err) {
      if (err.data?.verificationRequired && err.data?.operator) {
        persistSession({ token: err.data.token, operator: err.data.operator });
        setOperator(err.data.operator);
        return { operator: err.data.operator, verificationRequired: true };
      }
      throw err;
    }
  };

  const logout = () => {
    persistSession(null);
    setOperator(null);
    setFleet([]);
    setSchedules([]);
    setBookings([]);
    showToast('Signed out of Provider Console', 'info');
  };

  const forgotPassword = async (email) => {
    const data = await apiRequest('/api/auth/provider/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
    showToast(data.message || 'Password reset code sent');
    return data;
  };

  const resetPassword = async (email, code, password) => {
    await apiRequest('/api/auth/provider/reset-password', {
      method: 'POST',
      body: JSON.stringify({ email, code, password }),
    });
    showToast('Operator password updated — sign in with your new credentials');
  };

  const registerVehicle = async (payload) => {
    if (!operator) throw new Error('Not signed in');
    const data = await apiRequest(
      '/api/fleet',
      { method: 'POST', body: JSON.stringify(payload) },
      sessionToken
    );
    setFleet((prev) => [data.vehicle, ...prev]);
    showToast(`Vehicle ${data.vehicle.plateNumber} added to Fleet`);
    return data.vehicle;
  };

  const toggleVehicleStatus = async (fleetId) => {
    const target = fleet.find((f) => f.id === fleetId);
    if (!target) return;
    const nextStatus = target.status === 'Active' ? 'Maintenance' : 'Active';
    const data = await apiRequest(
      `/api/fleet/${fleetId}`,
      { method: 'PATCH', body: JSON.stringify({ status: nextStatus }) },
      sessionToken
    );
    setFleet((prev) => prev.map((f) => (f.id === fleetId ? data.vehicle : f)));
    showToast(`${target.plateNumber} marked ${nextStatus}`);
  };

  const dispatchBus = async (payload) => {
    if (!operator) throw new Error('Not signed in');
    const data = await apiRequest(
      '/api/schedules',
      { method: 'POST', body: JSON.stringify(payload) },
      sessionToken
    );
    setSchedules((prev) => [data.schedule, ...prev]);
    showToast(`Dispatched ${data.schedule.plateNumber} (${data.schedule.route})`);
    return data.schedule;
  };

  const updateSchedule = async (id, patch) => {
    const data = await apiRequest(
      `/api/schedules/${id}`,
      { method: 'PATCH', body: JSON.stringify(patch) },
      sessionToken
    );
    setSchedules((prev) => prev.map((s) => (s.id === id ? data.schedule : s)));
  };

  const boardPassenger = async (bookingId) => {
    const data = await apiRequest(
      `/api/bookings/${bookingId}`,
      { method: 'PATCH', body: JSON.stringify({ status: 'Boarded' }) },
      sessionToken
    );
    setBookings((prev) => prev.map((b) => (b.id === bookingId ? data.booking : b)));
    showToast('Passenger verified & boarded');
  };

  const refundBooking = async (bookingId) => {
    const data = await apiRequest(
      `/api/bookings/${bookingId}`,
      { method: 'PATCH', body: JSON.stringify({ status: 'Refunded' }) },
      sessionToken
    );
    setBookings((prev) => prev.map((b) => (b.id === bookingId ? data.booking : b)));
    showToast('Refund processed', 'info');
  };

  const settlements = useMemo(() => {
    const confirmed = bookings.filter((b) => b.status === 'Confirmed' || b.status === 'Boarded');
    const gross = confirmed.reduce((acc, b) => acc + (Number(b.fare) || 0), 0);
    if (gross === 0) return [];
    const commission = Math.round(gross * 0.07);
    return [
      {
        id: 'set-live',
        period: 'Active Payout Cycle',
        gross,
        commission,
        net: gross - commission,
        status: 'Accruing',
        bank: `${operator?.name || 'Operator'} Settlement Ledger`,
      },
    ];
  }, [bookings, operator?.name]);

  const isAuthenticated = Boolean(session?.token && operator);

  return (
    <ProviderContext.Provider
      value={{
        isAuthenticated,
        isVerified,
        operator: operator || {
          name: '',
          shortName: '',
          initials: 'OP',
          managerName: '',
          email: '',
          hub: '',
          state: '',
          tier: 'Verified Operator',
        },
        fleet,
        schedules,
        bookings,
        settlements,
        toast,
        showToast,
        registerOperator,
        verifyCode,
        resendOtp,
        forgotPassword,
        resetPassword,
        login,
        logout,
        registerVehicle,
        toggleVehicleStatus,
        dispatchBus,
        updateSchedule,
        boardPassenger,
        refundBooking,
      }}
    >
      {children}
    </ProviderContext.Provider>
  );
}

export function useProvider() {
  const ctx = useContext(ProviderContext);
  if (!ctx) throw new Error('useProvider must be inside ProviderProvider');
  return ctx;
}
