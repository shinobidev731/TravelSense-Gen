import { createContext, useCallback, useContext, useEffect, useState } from 'react';

const API_BASE = 'http://localhost:4000';
const SESSION_KEY = 'ts_admin_session_v2';

const AdminContext = createContext(null);

function loadSession() {
  try {
    localStorage.removeItem('ts_admin_app_v1');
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

export function AdminProvider({ children }) {
  const initialSession = loadSession();
  const [session, setSession] = useState(initialSession);
  const [currentAdmin, setCurrentAdmin] = useState(initialSession?.admin || null);
  const [admins, setAdmins] = useState([]);
  const [users, setUsers] = useState([]);
  const [providers, setProviders] = useState([]);
  const [fleet, setFleet] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [platformTrips, setPlatformTrips] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [content, setContent] = useState([]);
  const [flags, setFlags] = useState({});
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

  const syncFromServer = useCallback(async () => {
    try {
      const data = await apiRequest('/api/state/admin');
      setAdmins(data.admins || []);
      setUsers(data.users || []);
      setProviders(data.providers || []);
      setFleet(data.fleet || []);
      setSchedules(data.schedules || []);
      setPlatformTrips(data.trips || []);
      setBookings(data.bookings || []);
      setAlerts(data.alerts || []);
      setContent(data.content || []);
      setFlags(data.flags || {});
    } catch {
      // Keep UI responsive if API temporarily unavailable
    }
  }, []);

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

  const registerAdmin = async (payload) => {
    const data = await apiRequest('/api/auth/admin/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    const nextSess = { token: data.token, admin: data.admin };
    persistSession(nextSess);
    setCurrentAdmin(data.admin);
    await syncFromServer();
    showToast(`Registered admin ${data.admin.name}`);
    return data.admin;
  };

  const login = async (email, password) => {
    const data = await apiRequest('/api/auth/admin/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    const nextSess = { token: data.token, admin: data.admin };
    persistSession(nextSess);
    setCurrentAdmin(data.admin);
    await syncFromServer();
    showToast(`Signed in as ${data.admin.name}`);
    return data.admin;
  };

  const logout = () => {
    persistSession(null);
    setCurrentAdmin(null);
    showToast('Admin session ended', 'info');
  };

  const toggleUserStatus = async (userIdOrEmail) => {
    const target = users.find((u) => u.id === userIdOrEmail || u.email === userIdOrEmail);
    if (!target) return;
    const nextStatus = target.status === 'Active' ? 'Suspended' : 'Active';
    await apiRequest(`/api/travelers/${target.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: nextStatus }),
    });
    await syncFromServer();
    showToast(`${target.name} is now ${nextStatus}`);
  };

  const toggleProviderStatus = async (providerId) => {
    const target = providers.find((p) => p.id === providerId);
    if (!target) return;
    const nextStatus = target.status === 'Active' ? 'Suspended' : 'Active';
    await apiRequest(`/api/providers/${target.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: nextStatus }),
    });
    await syncFromServer();
    showToast(`${target.name} marked ${nextStatus}`);
  };

  const addAlert = async (payload) => {
    await apiRequest('/api/alerts', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    await syncFromServer();
    showToast(`Published ${payload.severity} alert live to Travelers`);
  };

  const resolveAlert = async (id) => {
    await apiRequest(`/api/alerts/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'Resolved' }),
    });
    await syncFromServer();
    showToast('Marked alert as resolved', 'info');
  };

  const deleteAlert = async (id) => {
    await apiRequest(`/api/alerts/${id}`, { method: 'DELETE' });
    await syncFromServer();
    showToast('Alert removed', 'info');
  };

  const toggleContentPublish = async (id) => {
    const item = content.find((c) => c.id === id);
    if (!item) return;
    await apiRequest(`/api/content/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ published: !item.published }),
    });
    await syncFromServer();
    showToast('Updated guide publish state');
  };

  const addContent = async (payload) => {
    await apiRequest('/api/content', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    await syncFromServer();
    showToast('Published editorial guide');
  };

  const deleteContent = async (id) => {
    await apiRequest(`/api/content/${id}`, { method: 'DELETE' });
    await syncFromServer();
    showToast('Guide deleted', 'info');
  };

  const toggleFlag = async (key) => {
    await apiRequest('/api/flags', {
      method: 'PATCH',
      body: JSON.stringify({ [key]: !flags[key] }),
    });
    await syncFromServer();
    showToast(`Updated platform flag: ${key}`);
  };

  const clearAllData = async () => {
    await apiRequest('/api/reset', { method: 'POST' });
    persistSession(null);
    setCurrentAdmin(null);
    await syncFromServer();
    showToast('All database records wiped cleanly', 'info');
  };

  const isAuthenticated = Boolean(session?.token && currentAdmin);

  return (
    <AdminContext.Provider
      value={{
        isAuthenticated,
        currentAdmin: currentAdmin || { name: 'Admin', initials: 'AD', role: 'Admin' },
        admins,
        users,
        providers,
        fleet,
        schedules,
        platformTrips,
        bookings,
        alerts,
        content,
        flags,
        toast,
        showToast,
        registerAdmin,
        login,
        logout,
        toggleUserStatus,
        toggleProviderStatus,
        addAlert,
        resolveAlert,
        deleteAlert,
        toggleContentPublish,
        addContent,
        deleteContent,
        toggleFlag,
        clearAllData,
      }}
    >
      {children}
    </AdminContext.Provider>
  );
}

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error('useAdmin must be inside AdminProvider');
  return ctx;
}
