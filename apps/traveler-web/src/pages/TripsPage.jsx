import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Calendar, MapPin, Users, ArrowRight } from 'lucide-react';
import { TravelerShell } from '../components/TravelerShell';
import { useApp } from '../context/AppContext';
import { StatusBadge } from '../components/FreshnessBadge';

const TABS = [
  { id: 'all', label: 'All trips' },
  { id: 'Planned', label: 'Upcoming' },
  { id: 'In progress', label: 'In progress' },
  { id: 'Completed', label: 'Past' },
  { id: 'Draft', label: 'Drafts' },
];

export function TripsPage() {
  const { trips, openPlanDrawer } = useApp();
  const [activeTab, setActiveTab] = useState('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    return trips.filter((t) => {
      const matchesTab = activeTab === 'all' || t.status === activeTab;
      const q = query.trim().toLowerCase();
      const matchesSearch =
        !q ||
        t.title.toLowerCase().includes(q) ||
        t.origin.toLowerCase().includes(q) ||
        t.destination.toLowerCase().includes(q);
      return matchesTab && matchesSearch;
    });
  }, [trips, activeTab, query]);

  return (
    <TravelerShell pageTitle="Trips">
      <div className="space-y-6">
        {/* Top Action Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold text-[#0C1A3A]">Your Trips</h2>
            <p className="text-sm text-[#4B5B7C]">
              Manage upcoming corridor journeys, drafts, e-tickets, and completed trip logs.
            </p>
          </div>
          <button
            type="button"
            onClick={() => openPlanDrawer()}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#014BAA] text-white text-sm font-bold hover:bg-[#0029FF] transition-colors cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            New trip
          </button>
        </div>

        {/* Filter Tabs + Search */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter trips by status">
            {TABS.map((tab) => {
              const count =
                tab.id === 'all'
                  ? trips.length
                  : trips.filter((t) => t.status === tab.id).length;
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#082052] text-white'
                      : 'bg-white border border-[#DDE4F0] text-[#4B5B7C] hover:bg-[#F5F7FB]'
                  }`}
                >
                  {tab.label} ({count})
                </button>
              );
            })}
          </div>

          <div className="relative w-full md:w-72">
            <Search
              className="w-4 h-4 text-[#4B5B7C] absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              placeholder="Search city or trip title..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full rounded-xl border border-[#DDE4F0] bg-white pl-10 pr-4 py-2 text-sm"
            />
          </div>
        </div>

        {/* Trip Cards */}
        {filtered.length === 0 ? (
          <div className="rounded-3xl bg-white border border-[#DDE4F0] p-12 text-center space-y-3">
            <p className="text-lg font-extrabold text-[#0C1A3A]">No trips match this filter</p>
            <p className="text-sm text-[#4B5B7C]">
              Create a new corridor trip or switch tabs to view saved plans.
            </p>
            <button
              type="button"
              onClick={() => openPlanDrawer()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#014BAA] text-white text-sm font-bold cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Plan a new trip
            </button>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((trip) => (
              <div
                key={trip.id}
                className="rounded-2xl bg-white border border-[#DDE4F0] p-5 flex flex-col justify-between gap-4 hover:border-[#014BAA] transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <StatusBadge status={trip.status} />
                    <span className="text-xs font-bold text-[#4B5B7C]">
                      {trip.mode}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-lg font-extrabold text-[#0C1A3A]">{trip.title}</h3>
                    <p className="text-xs text-[#4B5B7C] mt-1 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#014BAA]" aria-hidden="true" />
                      {trip.origin} → {trip.destination}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs text-[#4B5B7C] bg-[#F5F7FB] rounded-xl p-3 border border-[#DDE4F0]">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#0C1A3A]">
                      <Calendar className="w-3.5 h-3.5 text-[#014BAA]" aria-hidden="true" />
                      {trip.date}
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#0C1A3A]">
                      <Users className="w-3.5 h-3.5 text-[#014BAA]" aria-hidden="true" />
                      {trip.travelers} {trip.travelers === 1 ? 'traveler' : 'travelers'}
                    </span>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-bold mb-1">
                      <span className="text-[#4B5B7C]">Readiness</span>
                      <span className="text-[#0C1A3A]">{trip.readiness}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#F5F7FB] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#014BAA]"
                        style={{ width: `${trip.readiness}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-[#DDE4F0]">
                  <Link
                    to={trip.status === 'In progress' ? `/active/${trip.id}` : `/trips/${trip.id}`}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[#082052] text-white text-xs font-bold hover:bg-[#014BAA]"
                  >
                    {trip.status === 'In progress' ? 'Open live trip' : 'Open briefing'}
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                  {!trip.bookingId && trip.status !== 'Completed' && (
                    <Link
                      to={`/booking/${trip.id}`}
                      className="px-3.5 py-2.5 rounded-xl border border-[#DDE4F0] text-xs font-bold text-[#014BAA] hover:bg-[#EBF2FF]"
                    >
                      Book
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </TravelerShell>
  );
}
