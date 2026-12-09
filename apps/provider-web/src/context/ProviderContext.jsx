import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const API_BASE = 'http://localhost:4000';
const SESSION_KEY = 'ts_provider_session_v2';

const ProviderContext = createContext(null);

function loadSession() {
  try {
    localStorage.removeItem('ts_provider_app_v1');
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

  const sessionProviderId = session?.providerId || '';

  const syncFromServer = useCallback(
    async (pid) => {
      const targetId = pid ?? sessionProviderId;
      if (!targetId) return;
      try {
        const data = await apiRequest(
          `/api/state/provider?providerId=${encodeURIComponent(targetId)}`
        );
        if (!data.operator) {
          persistSession(null);
          setOperator(null);
          setFleet([]);
          setSchedules([]);
          setBookings([]);
          return;
        }
        if (data.operator.status === 'Suspended') {
          persistSession(null);
          setOperator(null);
          showToast('Operator account suspended by Admin', 'error');
          return;
        }
        setOperator(data.operator);
        setFleet(data.fleet || []);
        setSchedules(data.schedules || []);
        setBookings(data.bookings || []);
      } catch {
        // Keep current view if API temporarily unreachable
      }
    },
    [sessionProviderId, persistSession, showToast]
  );

  useEffect(() => {
    const t = setTimeout(() => {
      syncFromServer();
    }, 0);
    const ev = new EventSource(`${API_BASE}/api/events`);
    ev.onmessage = () => syncFromServer();
    return () => {
      clearTimeout(t);
      ev.close();
    };
  }, [syncFromServer]);

  const registerOperator = async (payload) => {
    const data = await apiRequest('/api/auth/provider/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    const nextSess = { token: data.token, providerId: data.operator.id, operator: data.operator };
    persistSession(nextSess);
    setOperator(data.operator);
    await syncFromServer(data.operator.id);
    showToast(`Registered ${data.operator.name} — live on Admin Console`);
    return data.operator;
  };

  const login = async (email, password) => {
    const data = await apiRequest('/api/auth/provider/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    const nextSess = { token: data.token, providerId: data.operator.id, operator: data.operator };
    persistSession(nextSess);
    setOperator(data.operator);
    await syncFromServer(data.operator.id);
    showToast(`Signed in to ${data.operator.name}`);
    return data.operator;
  };

  const logout = () => {
    persistSession(null);
    setOperator(null);
    setFleet([]);
    setSchedules([]);
    setBookings([]);
    showToast('Signed out of Provider Console', 'info');
  };

  const registerVehicle = async (payload) => {
    if (!operator) throw new Error('Not signed in');
    const data = await apiRequest('/api/fleet', {
      method: 'POST',
      body: JSON.stringify({ ...payload, providerId: operator.id }),
    });
    setFleet((prev) => [data.vehicle, ...prev]);
    showToast(`Vehicle ${data.vehicle.plateNumber} added to Fleet & synced to Admin`);
    return data.vehicle;
  };

  const toggleVehicleStatus = async (fleetId) => {
    const target = fleet.find((f) => f.id === fleetId);
    if (!target) return;
    const nextStatus = target.status === 'Active' ? 'Maintenance' : 'Active';
    const data = await apiRequest(`/api/fleet/${fleetId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: nextStatus }),
    });
    setFleet((prev) => prev.map((f) => (f.id === fleetId ? data.vehicle : f)));
    showToast(`${target.plateNumber} marked ${nextStatus}`);
  };

  const dispatchBus = async (payload) => {
    if (!operator) throw new Error('Not signed in');
    const data = await apiRequest('/api/schedules', {
      method: 'POST',
      body: JSON.stringify({ ...payload, providerId: operator.id }),
    });
    setSchedules((prev) => [data.schedule, ...prev]);
    showToast(`Dispatched ${data.schedule.plateNumber} (${data.schedule.route})`);
    return data.schedule;
  };

  const updateSchedule = async (id, patch) => {
    const data = await apiRequest(`/api/schedules/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    setSchedules((prev) => prev.map((s) => (s.id === id ? data.schedule : s)));
  };

  const boardPassenger = async (bookingId) => {
    const data = await apiRequest(`/api/bookings/${bookingId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'Boarded' }),
    });
    setBookings((prev) => prev.map((b) => (b.id === bookingId ? data.booking : b)));
    showToast('Passenger verified & boarded');
  };

  const refundBooking = async (bookingId) => {
    const data = await apiRequest(`/api/bookings/${bookingId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'Refunded' }),
    });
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
        period: 'Current Active Cycle (Synced Live)',
        gross,
        commission,
        net: gross - commission,
        status: 'Accruing',
        bank: `${operator?.name || 'Operator'} Payout Ledger`,
      },
    ];
  }, [bookings, operator?.name]);

  const isAuthenticated = Boolean(session?.token && operator);

  return (
    <ProviderContext.Provider
      value={{
        isAuthenticated,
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
