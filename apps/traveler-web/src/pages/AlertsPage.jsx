import { useMemo, useState } from 'react';
import { CheckCheck, Bell } from 'lucide-react';
import { TravelerShell } from '../components/TravelerShell';
import { useApp } from '../context/AppContext';
import { StatusBadge } from '../components/FreshnessBadge';

const FILTERS = ['All', 'Trips', 'Weather', 'Safety'];

export function AlertsPage() {
  const { alerts, unreadAlertsCount, markAlertRead, markAllAlertsRead } = useApp();
  const [filter, setFilter] = useState('All');

  const visible = useMemo(
    () => (filter === 'All' ? alerts : alerts.filter((a) => a.category === filter)),
    [alerts, filter]
  );

  return (
    <TravelerShell pageTitle="Alerts">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold text-[#0C1A3A]">Alerts & Corridor Advisories</h2>
            <p className="text-sm text-[#4B5B7C]">
              Live weather shifts, highway roadworks, and departure reminders ({unreadAlertsCount} unread).
            </p>
          </div>
          <button
            type="button"
            onClick={markAllAlertsRead}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#082052] text-white text-xs font-bold hover:bg-[#014BAA] cursor-pointer shrink-0"
          >
            <CheckCheck className="w-4 h-4" aria-hidden="true" />
            Mark all read
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {FILTERS.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              className={`px-4 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                filter === cat
                  ? 'bg-[#014BAA] text-white border-[#014BAA]'
                  : 'bg-white border-[#DDE4F0] text-[#4B5B7C] hover:bg-[#F5F7FB]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="space-y-3">
          {visible.length === 0 ? (
            <div className="rounded-3xl bg-white border border-[#DDE4F0] p-12 text-center space-y-2">
              <Bell className="w-8 h-8 text-[#4B5B7C] mx-auto" aria-hidden="true" />
              <p className="text-base font-bold text-[#0C1A3A]">No advisories in {filter}</p>
            </div>
          ) : (
            visible.map((alert) => (
              <div
                key={alert.id}
                onClick={() => markAlertRead(alert.id)}
                className={`rounded-2xl border p-5 transition-colors cursor-pointer ${
                  alert.read
                    ? 'bg-white border-[#DDE4F0]'
                    : 'bg-[#EBF2FF]/45 border-[#014BAA]/35'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <StatusBadge status={alert.severity} />
                    <span className="text-xs font-bold text-[#014BAA]">{alert.category}</span>
                    {!alert.read && (
                      <span className="px-2 py-0.5 rounded-full bg-[#014BAA] text-white text-[10px] font-extrabold">
                        NEW
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-[#4B5B7C]">
                    {alert.corridor} · {alert.timeAgo}
                  </span>
                </div>
                <h3 className="text-base font-extrabold text-[#0C1A3A]">{alert.title}</h3>
                <p className="text-sm text-[#4B5B7C] mt-1">{alert.body}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </TravelerShell>
  );
}
