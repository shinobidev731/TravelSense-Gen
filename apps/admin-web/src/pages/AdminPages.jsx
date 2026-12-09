import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Users,
  Briefcase,
  AlertTriangle,
  Bus,
  Plus,
  Download,
  RotateCcw,
  Trash2,
  Navigation,
  ArrowLeft,
  AlertCircle,
  Lock,
  RefreshCw,
} from 'lucide-react';
import { useAdmin } from '../context/AdminContext';
import { AdminShell } from '../components/AdminShell';
import { ADMIN_ROLES } from '../data/nigeriaLocations';

export function AdminDashboardPage() {
  const { users, providers, fleet, schedules, platformTrips, bookings, alerts } = useAdmin();

  const recentFeed = [
    ...users.slice(0, 3).map((u) => ({
      id: u.id,
      kind: 'Traveler Sign-Up',
      title: `${u.name} (${u.email})`,
      detail: `${u.homeCity} · ${u.verified ? 'Email Verified' : 'Pending Verify'}`,
    })),
    ...providers.slice(0, 3).map((p) => ({
      id: p.id,
      kind: 'Provider Registration',
      title: `${p.name} (${p.hub}, ${p.state})`,
      detail: `Manager: ${p.managerName} · ${p.fleetCount || 0} vehicles`,
    })),
    ...schedules.slice(0, 3).map((s) => ({
      id: s.id,
      kind: 'Bus Dispatch',
      title: `${s.plateNumber} — ${s.route}`,
      detail: `Driver: ${s.driverName} (${s.driverPhone}) · ${s.bookedSeats || 0}/${s.totalSeats} booked`,
    })),
  ];

  return (
    <AdminShell title="Live Platform Dashboard">
      <div className="space-y-6">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Registered Travelers', val: users.length, icon: Users, sub: `${users.filter((u) => u.verified).length} verified accounts` },
            { label: 'Operators & Fleet', val: `${providers.length} / ${fleet.length}`, icon: Bus, sub: `${schedules.length} active bus dispatches` },
            { label: 'Trips & Bookings', val: `${platformTrips.length} / ${bookings.length}`, icon: Briefcase, sub: 'Synced live across portals' },
            { label: 'Published Alerts', val: alerts.filter((a) => a.status === 'Published').length, icon: AlertTriangle, sub: 'Visible to travelers' },
          ].map((k) => {
            const Icon = k.icon;
            return (
              <div key={k.label} className="rounded-2xl bg-white border border-[#DDE4F0] p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#4B5B7C]">{k.label}</span>
                  <Icon className="w-5 h-5 text-[#014BAA]" />
                </div>
                <p className="text-2xl font-extrabold text-[#0C1A3A]">{k.val}</p>
                <p className="text-xs font-semibold text-[#0F7855]">{k.sub}</p>
              </div>
            );
          })}
        </div>

        {/* Live Cross-Portal Activity Feed */}
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 rounded-3xl bg-white border border-[#DDE4F0] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-extrabold text-[#0C1A3A]">Live Cross-Portal Activity</h2>
                <p className="text-xs text-[#4B5B7C]">Updates automatically when Travelers or Providers register, verify, or dispatch buses.</p>
              </div>
              <Link to="/operators" className="text-xs font-bold text-[#014BAA] hover:underline">
                View Operators &amp; Fleet →
              </Link>
            </div>

            {recentFeed.length === 0 ? (
              <div className="rounded-2xl bg-[#F5F7FB] border border-dashed border-[#DDE4F0] p-8 text-center text-xs text-[#4B5B7C]">
                No traveler registrations, operator accounts, or bus dispatches recorded yet.
              </div>
            ) : (
              <div className="divide-y divide-[#DDE4F0]">
                {recentFeed.map((item) => (
                  <div key={`${item.kind}-${item.id}`} className="py-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#014BAA]">
                        {item.kind}
                      </span>
                      <p className="text-sm font-bold text-[#0C1A3A]">{item.title}</p>
                    </div>
                    <span className="text-xs text-[#4B5B7C]">{item.detail}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Registered Corridors / Bookings Overview */}
          <div className="rounded-3xl bg-white border border-[#DDE4F0] p-6 space-y-4">
            <h2 className="text-base font-extrabold text-[#0C1A3A]">Latest Ticket Bookings ({bookings.length})</h2>
            {bookings.length === 0 ? (
              <p className="text-xs text-[#4B5B7C]">No bookings made yet.</p>
            ) : (
              <div className="space-y-3">
                {bookings.slice(0, 5).map((b) => (
                  <div key={b.id} className="rounded-xl bg-[#F5F7FB] border border-[#DDE4F0] p-3 text-xs space-y-1">
                    <div className="flex items-center justify-between font-bold">
                      <span className="font-mono text-[#014BAA]">{b.ticketCode}</span>
                      <span className="text-[#0F7855]">₦{Number(b.fare).toLocaleString()}</span>
                    </div>
                    <p className="font-bold text-[#0C1A3A]">{b.passengerName} · Seat {b.seat}</p>
                    <p className="text-[#4B5B7C]">{b.operatorName} ({b.plateNumber})</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Live Safety Alerts */}
        <div className="rounded-3xl bg-white border border-[#DDE4F0] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-[#0C1A3A]">Published Safety Advisories</h2>
            <Link
              to="/alerts/new"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#014BAA] text-white text-xs font-bold"
            >
              <Plus className="w-3.5 h-3.5" />
              New alert
            </Link>
          </div>
          {alerts.length === 0 ? (
            <p className="text-xs text-[#4B5B7C]">No safety alerts published yet.</p>
          ) : (
            <div className="grid md:grid-cols-3 gap-4">
              {alerts.slice(0, 3).map((a) => (
                <div key={a.id} className="rounded-2xl border border-[#DDE4F0] bg-[#F5F7FB] p-4 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-bold">
                    <span className={a.severity === 'Critical' ? 'text-[#B3261E]' : 'text-[#8A4E05]'}>
                      {a.severity}
                    </span>
                    <span className="text-[#4B5B7C]">{a.corridor}</span>
                  </div>
                  <p className="text-sm font-extrabold text-[#0C1A3A]">{a.title}</p>
                  <p className="text-xs text-[#4B5B7C] line-clamp-2">{a.body}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AdminShell>
  );
}

export function AdminUsersPage() {
  const { users, toggleUserStatus } = useAdmin();
  return (
    <AdminShell title="Registered Travelers">
      <div className="rounded-3xl bg-white border border-[#DDE4F0] overflow-hidden">
        {users.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#4B5B7C]">
            No travelers have signed up yet. Complete Sign Up on the Traveler Portal to view live user profiles here.
          </div>
        ) : (
          <div className="ts-table-wrapper p-4 sm:p-0" tabIndex="0" role="region" aria-label="Traveler directory">
            <table className="ts-table ts-table-responsive text-left text-xs">
              <thead className="bg-[#F5F7FB] text-[#4B5B7C] font-bold uppercase tracking-wider border-b border-[#DDE4F0]">
                <tr>
                  <th className="px-6 py-3.5">Traveler</th>
                  <th className="px-4 py-3.5">Hub City / Auth</th>
                  <th className="px-4 py-3.5">Trips</th>
                  <th className="px-4 py-3.5">Standing</th>
                  <th className="px-6 py-3.5">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDE4F0]">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td data-label="Traveler" className="px-6 py-4">
                      <Link to={`/users/${encodeURIComponent(u.email)}`} className="font-bold text-[#014BAA] hover:underline">
                        {u.name}
                      </Link>
                      <span className="block text-[#4B5B7C]">{u.email} · {u.phone}</span>
                    </td>
                    <td data-label="Auth" className="px-4 py-4 font-semibold">
                      {u.homeCity} · {u.verified ? 'Verified' : 'Unverified'}
                    </td>
                    <td data-label="Trips" className="px-4 py-4 font-bold">{u.tripsCount || 0}</td>
                    <td data-label="Standing" className="px-4 py-4">
                      <span className={`px-2.5 py-0.5 rounded-full font-bold text-[11px] ${u.status === 'Active' ? 'bg-emerald-50 text-[#0F7855]' : 'bg-red-50 text-[#B3261E]'}`}>
                        {u.status}
                      </span>
                    </td>
                    <td data-label="Actions" className="px-6 py-4">
                      <button
                        type="button"
                        onClick={() => toggleUserStatus(u.id)}
                        className="px-3 py-1.5 rounded-lg border border-[#DDE4F0] font-bold text-[#0C1A3A] hover:bg-[#F5F7FB] cursor-pointer"
                      >
                        {u.status === 'Active' ? 'Suspend' : 'Reactivate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminShell>
  );
}

export function AdminUserDetailPage() {
  const { email } = useParams();
  const decoded = decodeURIComponent(email || '');
  const { users, platformTrips, bookings, toggleUserStatus } = useAdmin();
  const user = users.find((u) => u.email === decoded);

  if (!user) {
    return (
      <AdminShell title="Traveler Not Found">
        <Link to="/users" className="text-sm font-bold text-[#014BAA]">← Back to Travelers</Link>
      </AdminShell>
    );
  }

  const userTrips = platformTrips.filter((t) => t.userId === user.id);
  const userBookings = bookings.filter((b) => b.userId === user.id);

  return (
    <AdminShell title={`Traveler · ${user.name}`}>
      <div className="max-w-3xl space-y-5">
        <Link to="/users" className="inline-flex items-center gap-1.5 text-sm font-bold text-[#4B5B7C]">
          <ArrowLeft className="w-4 h-4" /> Back to Travelers
        </Link>
        <div className="rounded-3xl bg-white border border-[#DDE4F0] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-extrabold text-[#0C1A3A]">{user.name}</h2>
              <p className="text-xs text-[#4B5B7C]">
                {user.email} · {user.phone} · Home: {user.homeCity} · {user.verified ? 'Email Verified' : 'Unverified'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => toggleUserStatus(user.id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                user.status === 'Active'
                  ? 'bg-red-50 text-[#B3261E] border border-red-200'
                  : 'bg-[#0F7855] text-white'
              }`}
            >
              {user.status === 'Active' ? 'Suspend account' : 'Reactivate account'}
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3 pt-2 text-xs">
            <div className="rounded-xl bg-[#F5F7FB] p-3">
              <span className="text-[#4B5B7C] block">Planned / Active Trips</span>
              <strong className="text-base text-[#0C1A3A]">{userTrips.length}</strong>
            </div>
            <div className="rounded-xl bg-[#F5F7FB] p-3">
              <span className="text-[#4B5B7C] block">Ticket Bookings</span>
              <strong className="text-base text-[#0C1A3A]">{userBookings.length}</strong>
            </div>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}

export function AdminOperatorsPage() {
  const { providers, fleet, schedules, toggleProviderStatus } = useAdmin();

  return (
    <AdminShell title="Operators, Fleet & Dispatches">
      <div className="space-y-6">
        {/* Registered Operators */}
        <div className="rounded-3xl bg-white border border-[#DDE4F0] p-6 space-y-4">
          <h2 className="text-base font-extrabold text-[#0C1A3A]">Registered Bus Operators ({providers.length})</h2>
          {providers.length === 0 ? (
            <p className="text-xs text-[#4B5B7C]">
              No bus operators registered yet. Enrolled operators from the Provider Console appear here automatically.
            </p>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {providers.map((p) => (
                <div key={p.id} className="rounded-2xl border border-[#DDE4F0] bg-[#F5F7FB] p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-extrabold text-[#0C1A3A]">{p.name}</p>
                    <p className="text-xs text-[#4B5B7C]">
                      {p.hub}, {p.state} · Mgr: {p.managerName}
                    </p>
                    <p className="text-[11px] font-semibold text-[#014BAA] mt-1">
                      {p.email} · {p.fleetCount || 0} buses · {p.dispatchesCount || 0} dispatches
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleProviderStatus(p.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                      p.status === 'Active'
                        ? 'bg-red-50 text-[#B3261E] border border-red-200'
                        : 'bg-[#0F7855] text-white'
                    }`}
                  >
                    {p.status === 'Active' ? 'Suspend' : 'Reactivate'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Registered Fleet Table */}
        <div className="rounded-3xl bg-white border border-[#DDE4F0] overflow-hidden">
          <div className="px-6 py-4 border-b border-[#DDE4F0]">
            <h2 className="text-base font-extrabold text-[#0C1A3A]">Registered Operator Fleet ({fleet.length})</h2>
          </div>
          {fleet.length === 0 ? (
            <p className="p-6 text-xs text-[#4B5B7C]">No vehicles registered yet.</p>
          ) : (
            <div className="ts-table-wrapper p-4 sm:p-0" tabIndex="0" role="region" aria-label="Registered operator fleet">
              <table className="ts-table ts-table-responsive text-left text-xs">
                <thead className="bg-[#F5F7FB] text-[#4B5B7C] font-bold uppercase tracking-wider border-b border-[#DDE4F0]">
                  <tr>
                    <th className="px-6 py-3.5">Plate No.</th>
                    <th className="px-4 py-3.5">Brand Name</th>
                    <th className="px-4 py-3.5">Operator / Terminal</th>
                    <th className="px-4 py-3.5">State</th>
                    <th className="px-6 py-3.5">Default Driver</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DDE4F0]">
                  {fleet.map((v) => (
                    <tr key={v.id}>
                      <td data-label="Plate" className="px-6 py-4 font-mono font-extrabold text-[#082052]">{v.plateNumber}</td>
                      <td data-label="Brand" className="px-4 py-4 font-bold">{v.brandName} ({v.totalSeats} seats)</td>
                      <td data-label="Terminal" className="px-4 py-4">{v.providerName} · {v.terminal}</td>
                      <td data-label="State" className="px-4 py-4">{v.state}</td>
                      <td data-label="Driver" className="px-6 py-4">{v.driverName} · {v.driverPhone}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Active Dispatches with Locked Plate + Assigned Trip Driver */}
        <div className="rounded-3xl bg-white border border-[#DDE4F0] p-6 space-y-4">
          <h2 className="text-base font-extrabold text-[#0C1A3A]">Dispatched Buses ({schedules.length})</h2>
          {schedules.length === 0 ? (
            <p className="text-xs text-[#4B5B7C]">No buses dispatched yet.</p>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {schedules.map((s) => (
                <div key={s.id} className="rounded-2xl border border-[#DDE4F0] bg-[#F5F7FB] p-4 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-extrabold text-[#082052] inline-flex items-center gap-1">
                      <Lock className="w-3 h-3" /> {s.plateNumber}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-[#0F7855] font-bold">{s.status}</span>
                  </div>
                  <p className="text-sm font-extrabold text-[#0C1A3A]">{s.route}</p>
                  <p className="text-[#4B5B7C]">
                    Operator: {s.operatorName} · Assigned Driver: <strong className="text-[#0C1A3A]">{s.driverName} ({s.driverPhone})</strong>
                  </p>
                  <p className="font-bold text-[#014BAA]">
                    {s.bookedSeats || 0}/{s.totalSeats} seats booked · ₦{Number(s.fare).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AdminShell>
  );
}

export function AdminTripsPage() {
  const { platformTrips, schedules } = useAdmin();
  const [filter, setFilter] = useState('All');
  const filtered = filter === 'All' ? platformTrips : platformTrips.filter((t) => t.status === filter);

  return (
    <AdminShell title="Platform Trips & Dispatches">
      <div className="space-y-6">
        <div className="flex flex-wrap gap-2">
          {['All', 'Planned', 'In progress', 'Completed', 'Draft'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setFilter(st)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                filter === st ? 'bg-[#082052] text-white border-[#082052]' : 'bg-white border-[#DDE4F0] text-[#4B5B7C]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-3xl bg-white border border-[#DDE4F0] p-10 text-center text-sm text-[#4B5B7C]">
            No traveler trips logged yet ({schedules.length} active bus dispatches open for booking).
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {filtered.map((t) => (
              <div key={t.id} className="rounded-2xl bg-white border border-[#DDE4F0] p-5 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#014BAA]">{t.status}</span>
                  <span className="text-[#4B5B7C]">{t.date} · {t.departureTime}</span>
                </div>
                <h2 className="text-base font-extrabold text-[#0C1A3A]">{t.title}</h2>
                <p className="text-xs text-[#4B5B7C]">
                  Traveler: {t.travelerName || 'Registered Traveler'} · {t.origin} → {t.destination} · Readiness {t.readiness}%
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminShell>
  );
}

export function AdminAlertsPage() {
  const { alerts, resolveAlert, deleteAlert } = useAdmin();
  return (
    <AdminShell title="Safety Alerts Control">
      <div className="space-y-5">
        <div className="flex justify-end">
          <Link to="/alerts/new" className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#014BAA] text-white text-xs font-bold">
            <Plus className="w-4 h-4" /> Create Corridor Alert
          </Link>
        </div>
        {alerts.length === 0 ? (
          <div className="rounded-3xl bg-white border border-[#DDE4F0] p-10 text-center text-sm text-[#4B5B7C]">
            No safety alerts published yet. Create one to broadcast live to all Travelers.
          </div>
        ) : (
          <div className="space-y-3">
            {alerts.map((a) => (
              <div key={a.id} className="rounded-2xl bg-white border border-[#DDE4F0] p-5 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1 max-w-2xl">
                  <div className="flex items-center gap-2 text-xs font-bold">
                    <span className={a.severity === 'Critical' ? 'text-[#B3261E]' : 'text-[#8A4E05]'}>{a.severity}</span>
                    <span className="text-[#4B5B7C]">· {a.corridor} · {a.status}</span>
                  </div>
                  <h2 className="text-base font-extrabold text-[#0C1A3A]">{a.title}</h2>
                  <p className="text-xs text-[#4B5B7C]">{a.body}</p>
                </div>
                <div className="flex items-center gap-2">
                  {a.status === 'Published' && (
                    <button
                      type="button"
                      onClick={() => resolveAlert(a.id)}
                      className="px-3 py-1.5 rounded-xl border border-[#DDE4F0] text-xs font-bold text-[#0F7855] cursor-pointer"
                    >
                      Resolve
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => deleteAlert(a.id)}
                    aria-label="Delete alert"
                    className="p-2 rounded-xl text-[#B3261E] hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminShell>
  );
}

export function AdminNewAlertPage() {
  const { addAlert } = useAdmin();
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [corridor, setCorridor] = useState('Lagos → Ibadan');
  const [severity, setSeverity] = useState('Caution');
  const [body, setBody] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    await addAlert({ title, corridor, severity, body });
    navigate('/alerts');
  };

  return (
    <AdminShell title="Publish Safety Alert">
      <form onSubmit={handleSubmit} className="max-w-xl rounded-3xl bg-white border border-[#DDE4F0] p-6 space-y-4">
        <h2 className="text-lg font-extrabold text-[#0C1A3A]">Broadcast Corridor Advisory</h2>
        <div>
          <label htmlFor="al-title" className="block text-xs font-bold mb-1">Alert headline</label>
          <input id="al-title" type="text" required value={title} onChange={(e) => setTitle(e.target.value)} className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2.5 text-sm" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="al-corr" className="block text-xs font-bold mb-1">Corridor</label>
            <input id="al-corr" type="text" required value={corridor} onChange={(e) => setCorridor(e.target.value)} className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2.5 text-sm" />
          </div>
          <div>
            <label htmlFor="al-sev" className="block text-xs font-bold mb-1">Severity</label>
            <select id="al-sev" value={severity} onChange={(e) => setSeverity(e.target.value)} className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2.5 text-sm bg-white">
              <option>Info</option>
              <option>Caution</option>
              <option>Critical</option>
            </select>
          </div>
        </div>
        <div>
          <label htmlFor="al-body" className="block text-xs font-bold mb-1">Advisory message</label>
          <textarea id="al-body" required rows={4} value={body} onChange={(e) => setBody(e.target.value)} className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2.5 text-sm" />
        </div>
        <div className="flex justify-end gap-2">
          <Link to="/alerts" className="px-4 py-2 rounded-xl border border-[#DDE4F0] text-xs font-bold">Cancel</Link>
          <button type="submit" className="px-5 py-2 rounded-xl bg-[#014BAA] text-white text-xs font-bold cursor-pointer">
            Publish now
          </button>
        </div>
      </form>
    </AdminShell>
  );
}

export function AdminContentPage() {
  const { content, toggleContentPublish, addContent, deleteContent } = useAdmin();
  const [title, setTitle] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [cover, setCover] = useState('/images/content/lagos-waterfront-cover.jpg');

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    await addContent({
      title,
      category: 'Editorial Guide',
      corridor: 'Nigeria',
      excerpt: excerpt || 'Travel advisory guide.',
      image: cover,
    });
    setTitle('');
    setExcerpt('');
  };

  return (
    <AdminShell title="Content & Editorial CMS">
      <div className="space-y-6">
        <form onSubmit={handleAdd} className="rounded-3xl bg-white border border-[#DDE4F0] p-6 grid sm:grid-cols-4 gap-3 items-end">
          <div>
            <label htmlFor="cms-t" className="block text-xs font-bold mb-1">Guide title</label>
            <input id="cms-t" type="text" required placeholder="e.g. Rainy Season Playbook" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full rounded-xl border border-[#DDE4F0] px-3 py-2 text-xs" />
          </div>
          <div>
            <label htmlFor="cms-e" className="block text-xs font-bold mb-1">Summary</label>
            <input id="cms-e" type="text" placeholder="Short editorial summary..." value={excerpt} onChange={(e) => setExcerpt(e.target.value)} className="w-full rounded-xl border border-[#DDE4F0] px-3 py-2 text-xs" />
          </div>
          <div>
            <label htmlFor="cms-img" className="block text-xs font-bold mb-1">Cover Photo</label>
            <select id="cms-img" value={cover} onChange={(e) => setCover(e.target.value)} className="w-full rounded-xl border border-[#DDE4F0] px-3 py-2 text-xs bg-white">
              <option value="/images/content/lagos-waterfront-cover.jpg">Lagos Waterfront</option>
              <option value="/images/content/rainy-season-cover.jpg">Rainy Expressway</option>
            </select>
          </div>
          <button type="submit" className="py-2.5 px-4 rounded-xl bg-[#014BAA] text-white text-xs font-bold cursor-pointer">
            Publish guide
          </button>
        </form>

        {content.length === 0 ? (
          <div className="rounded-3xl bg-white border border-[#DDE4F0] p-10 text-center text-sm text-[#4B5B7C]">
            No editorial guides created yet. Use the form above to publish a guide.
          </div>
        ) : (
          <div className="grid md:grid-cols-3 gap-5">
            {content.map((c) => (
              <div key={c.id} className="rounded-2xl bg-white border border-[#DDE4F0] overflow-hidden flex flex-col justify-between">
                <div>
                  <img src={c.image} alt={c.title} className="h-40 w-full object-cover" />
                  <div className="p-5 space-y-2">
                    <span className="text-[11px] font-bold text-[#014BAA]">{c.category} · {c.updatedAt}</span>
                    <h2 className="text-base font-extrabold text-[#0C1A3A]">{c.title}</h2>
                    <p className="text-xs text-[#4B5B7C]">{c.excerpt}</p>
                  </div>
                </div>
                <div className="px-5 pb-5 flex items-center justify-between border-t border-[#DDE4F0] pt-3">
                  <button
                    type="button"
                    onClick={() => toggleContentPublish(c.id)}
                    className={`px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                      c.published ? 'bg-emerald-50 text-[#0F7855]' : 'bg-slate-100 text-[#4B5B7C]'
                    }`}
                  >
                    {c.published ? 'Published' : 'Draft'}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteContent(c.id)}
                    aria-label={`Delete ${c.title}`}
                    className="p-1.5 text-[#B3261E] hover:bg-red-50 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminShell>
  );
}

export function AdminReportsPage() {
  const { users, providers, schedules, bookings, platformTrips, showToast } = useAdmin();

  const handleExportCsv = () => {
    const rows = [
      ['Metric', 'Count'],
      ['RegisteredTravelers', users.length],
      ['RegisteredProviders', providers.length],
      ['DispatchedBuses', schedules.length],
      ['PlannedTrips', platformTrips.length],
      ['Bookings', bookings.length],
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'travelsense-live-report.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported live CSV report');
  };

  return (
    <AdminShell title="Analytics & CSV Reports">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <p className="text-sm text-[#4B5B7C]">Live counts across Travelers, Providers, Fleet, and Bookings.</p>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#082052] text-white text-xs font-bold cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        </div>

        <div className="grid sm:grid-cols-4 gap-4">
          <div className="rounded-2xl bg-white border border-[#DDE4F0] p-5">
            <span className="text-xs font-bold text-[#4B5B7C]">Travelers</span>
            <p className="text-2xl font-extrabold text-[#082052] mt-1">{users.length}</p>
          </div>
          <div className="rounded-2xl bg-white border border-[#DDE4F0] p-5">
            <span className="text-xs font-bold text-[#4B5B7C]">Providers</span>
            <p className="text-2xl font-extrabold text-[#014BAA] mt-1">{providers.length}</p>
          </div>
          <div className="rounded-2xl bg-white border border-[#DDE4F0] p-5">
            <span className="text-xs font-bold text-[#4B5B7C]">Trips</span>
            <p className="text-2xl font-extrabold text-[#0C1A3A] mt-1">{platformTrips.length}</p>
          </div>
          <div className="rounded-2xl bg-white border border-[#DDE4F0] p-5">
            <span className="text-xs font-bold text-[#4B5B7C]">Bookings</span>
            <p className="text-2xl font-extrabold text-[#0F7855] mt-1">{bookings.length}</p>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}

export function AdminSettingsPage() {
  const { admins, flags, toggleFlag, clearAllData } = useAdmin();
  const navigate = useNavigate();

  return (
    <AdminShell title="Platform Settings">
      <div className="max-w-2xl space-y-6">
        <div className="rounded-3xl bg-white border border-[#DDE4F0] p-6 space-y-4">
          <h2 className="text-base font-extrabold text-[#0C1A3A]">Platform Feature Flags</h2>
          {Object.entries(flags).map(([key, enabled]) => (
            <div key={key} className="flex items-center justify-between py-2 border-b border-[#DDE4F0] last:border-none">
              <span className="text-sm font-semibold text-[#0C1A3A]">{key}</span>
              <button
                type="button"
                role="switch"
                aria-checked={enabled}
                onClick={() => toggleFlag(key)}
                className={`w-11 h-6 rounded-full p-0.5 cursor-pointer ${enabled ? 'bg-[#014BAA]' : 'bg-slate-300'}`}
              >
                <span className={`block w-5 h-5 rounded-full bg-white transition-transform ${enabled ? 'translate-x-5' : 'translate-x-0'}`} />
              </button>
            </div>
          ))}
        </div>

        <div className="rounded-3xl bg-white border border-[#DDE4F0] p-6 space-y-3">
          <h2 className="text-base font-extrabold text-[#0C1A3A]">Registered Admin Staff ({admins.length})</h2>
          {admins.map((adm) => (
            <div key={adm.id} className="flex items-center justify-between p-3 rounded-xl bg-[#F5F7FB]">
              <div>
                <p className="text-sm font-bold text-[#0C1A3A]">{adm.name}</p>
                <p className="text-xs text-[#4B5B7C]">{adm.email} · {adm.role}</p>
              </div>
              <span className="text-xs font-bold text-[#0F7855]">{adm.status}</span>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={async () => {
            await clearAllData();
            navigate('/login');
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-red-200 bg-red-50 text-xs font-bold text-[#B3261E] hover:bg-red-100 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset All Platform Data
        </button>
      </div>
    </AdminShell>
  );
}

export function AdminAuthPage({ mode = 'login' }) {
  const { login, registerAdmin } = useAdmin();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [role, setRole] = useState(ADMIN_ROLES[0]);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'register') {
        await registerAdmin({ name, role, email, password });
        navigate('/verify');
      } else {
        const res = await login(email, password);
        if (res.verificationRequired) {
          navigate('/verify');
        } else {
          navigate('/');
        }
      }
    } catch (err) {
      setError(err.message || 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[#F5F7FB] flex items-center justify-center p-4">
      <div className="max-w-md w-full rounded-3xl bg-white border border-[#DDE4F0] shadow-xl p-8 space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#082052] text-white flex items-center justify-center">
            <Navigation className="w-5 h-5 fill-current" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-[#0C1A3A]">
              {mode === 'register' ? 'Register Admin Account' : 'Admin Console Sign In'}
            </h1>
            <p className="text-xs text-[#4B5B7C]">TravelSense Governance &amp; Safety Operations</p>
          </div>
        </div>

        {error && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-[#B3261E] flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <>
              <div>
                <label htmlFor="adm-name" className="block text-xs font-bold mb-1">Full name *</label>
                <input id="adm-name" type="text" required placeholder="e.g. Adaeze Nwankwo" value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2.5 text-sm" />
              </div>
              <div>
                <label htmlFor="adm-role" className="block text-xs font-bold mb-1">Admin Role</label>
                <select id="adm-role" value={role} onChange={(e) => setRole(e.target.value)} className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2.5 text-sm bg-white">
                  {ADMIN_ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
            </>
          )}

          <div>
            <label htmlFor="adm-email" className="block text-xs font-bold mb-1">Admin email *</label>
            <input id="adm-email" type="email" required placeholder="admin@travelsense.ng" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2.5 text-sm" />
          </div>
          <div>
            <label htmlFor="adm-pw" className="block text-xs font-bold mb-1">
              Password {mode === 'register' ? '(8+ chars, upper, lower, number)' : ''} *
            </label>
            <input
              id="adm-pw"
              type="password"
              required
              minLength={8}
              pattern={mode === 'register' ? '(?=.*\\d)(?=.*[a-z])(?=.*[A-Z]).{8,}' : undefined}
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2.5 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-[#082052] text-white text-sm font-bold hover:bg-[#014BAA] cursor-pointer disabled:opacity-60"
          >
            {submitting
              ? 'Authenticating...'
              : mode === 'register'
              ? 'Register Admin Account'
              : 'Sign in to Admin Console'}
          </button>
        </form>

        <p className="text-center text-xs text-[#4B5B7C]">
          {mode === 'register' ? 'Already have an admin account?' : 'Need an administrator account?'}{' '}
          <Link to={mode === 'register' ? '/login' : '/register'} className="font-bold text-[#014BAA] hover:underline">
            {mode === 'register' ? 'Sign in' : 'Create Admin Account'}
          </Link>
        </p>
      </div>
    </div>
  );
}

export function AdminVerifyPage() {
  const { currentAdmin, verifyCode, resendOtp } = useAdmin();
  const navigate = useNavigate();
  const [email, setEmail] = useState(currentAdmin.email || '');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await verifyCode(email || currentAdmin.email, code);
      navigate('/');
    } catch (err) {
      setError(err.message || 'Verification failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[#F5F7FB] flex items-center justify-center p-4">
      <div className="max-w-md w-full rounded-3xl bg-white border border-[#DDE4F0] shadow-xl p-8 space-y-5">
        <h1 className="text-xl font-extrabold text-[#0C1A3A]">Verify Admin Email</h1>
        <p className="text-xs text-[#4B5B7C]">
          Enter the 6-digit verification code sent to {email || 'your admin email'}.
        </p>
        {error && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-[#B3261E]">
            {error}
          </div>
        )}
        <form onSubmit={handleSubmit} className="space-y-4">
          {!currentAdmin.email && (
            <input
              type="email"
              required
              placeholder="Admin email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2.5 text-sm"
            />
          )}
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            required
            placeholder="000000"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            className="w-full text-center tracking-[0.45em] font-extrabold text-xl rounded-xl border border-[#DDE4F0] py-3"
          />
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-[#082052] text-white text-sm font-bold hover:bg-[#014BAA] cursor-pointer"
          >
            {submitting ? 'Verifying...' : 'Verify & Open Console'}
          </button>
          <button
            type="button"
            onClick={async () => {
              setError('');
              try {
                await resendOtp(email || currentAdmin.email);
              } catch (err) {
                setError(err.message);
              }
            }}
            className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-[#DDE4F0] text-xs font-bold text-[#014BAA] cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Resend Code
          </button>
        </form>
      </div>
    </div>
  );
}
