import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  Plus,
  CloudSun,
  AlertTriangle,
  ArrowRight,
  Compass,
  Clock,
  MapPin,
  ShieldCheck,
} from 'lucide-react';
import { TravelerShell } from '../components/TravelerShell';
import { useApp } from '../context/AppContext';
import { NIGERIAN_CITIES } from '../data/nigeriaLocations';
import { StatusBadge } from '../components/FreshnessBadge';

const API_BASE = 'http://localhost:4000';

export function HomePage() {
  const {
    user,
    trips,
    alerts,
    activeTrip,
    nextUpcomingTrip,
    openPlanDrawer,
    fetchLiveWeather,
  } = useApp();
  const navigate = useNavigate();
  const [quickDest, setQuickDest] = useState('');
  const [homeWeather, setHomeWeather] = useState(null);
  const [weekendPicks, setWeekendPicks] = useState([]);

  useEffect(() => {
    let cancelled = false;
    const hubCity = user?.homeCity || 'Lagos';
    const t = setTimeout(async () => {
      try {
        const w = await fetchLiveWeather(hubCity);
        if (!cancelled && w) setHomeWeather(w);
      } catch {
        // Keep loading fallback silently
      }
      try {
        const r = await fetch(
          `${API_BASE}/api/explore?category=Tourist%20Centers&city=${encodeURIComponent(hubCity)}`
        );
        const d = await r.json();
        if (!cancelled && r.ok && Array.isArray(d.items)) {
          setWeekendPicks(d.items.slice(0, 3));
        }
      } catch {
        // Ignore transient offline errors
      }
    }, 0);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [user?.homeCity, fetchLiveWeather]);

  const featuredTrip = activeTrip || nextUpcomingTrip;
  const unreadAlerts = alerts.filter((a) => !a.read);

  const handleQuickPlan = (e) => {
    e.preventDefault();
    const matched =
      NIGERIAN_CITIES.find((c) =>
        c.toLowerCase().includes(quickDest.trim().toLowerCase())
      ) || 'Ibadan';
    openPlanDrawer({ origin: user.homeCity || 'Lagos', destination: matched });
  };

  return (
    <TravelerShell>
      <div className="space-y-6">
        {/* Hero Card (Fixed Contrast: Crisp White Text on Deep Navy Gradient) */}
        <section className="rounded-3xl bg-gradient-to-br from-[#082052] via-[#0B2D6E] to-[#014BAA] text-white p-6 sm:p-8 shadow-lg relative overflow-hidden">
          <div className="absolute -right-12 -top-12 w-64 h-64 rounded-full bg-white/10 blur-2xl pointer-events-none" />
          <div className="relative z-10 grid lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-white">
                <CloudSun className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
                <span>
                  {homeWeather
                    ? `${homeWeather.city} · ${homeWeather.tempC}°C ${homeWeather.condition}`
                    : `${user.homeCity || 'Lagos'} · Live Weather`}
                </span>
              </div>

              <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white leading-tight">
                Plan better. Travel smarter.
              </h2>

              <p className="text-sm sm:text-base text-blue-100 max-w-xl">
                Check real-time weather windows, highway advisories, and verified coach departures before setting out.
              </p>

              {/* Inline Search & Plan Bar (Fixed Contrast: #0C1A3A Heading on #FFFFFF Bar) */}
              <form
                onSubmit={handleQuickPlan}
                className="bg-white rounded-2xl p-3 sm:p-3.5 shadow-md flex flex-col sm:flex-row sm:items-center gap-3 text-[#0C1A3A]"
              >
                <div className="flex-1 px-2">
                  <label
                    htmlFor="home-where-to"
                    className="block text-[11px] font-extrabold uppercase tracking-wider text-[#0C1A3A]"
                  >
                    Where to?
                  </label>
                  <div className="flex items-center gap-2 mt-0.5">
                    <Search className="w-4 h-4 text-[#014BAA] shrink-0" aria-hidden="true" />
                    <input
                      id="home-where-to"
                      name="whereTo"
                      type="text"
                      placeholder="Ibadan, Akure, Abeokuta, Abuja..."
                      value={quickDest}
                      onChange={(e) => setQuickDest(e.target.value)}
                      className="w-full text-sm font-semibold text-[#0C1A3A] placeholder:text-[#4B5B7C] bg-transparent focus:outline-none"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#014BAA] text-white text-sm font-bold hover:bg-[#0029FF] transition-colors shrink-0 cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  Plan a trip
                </button>
              </form>
            </div>

            {/* Right Featured Trip or Empty Prompt */}
            <div className="lg:col-span-5">
              {featuredTrip ? (
                <div className="rounded-2xl bg-white/12 border border-white/20 backdrop-blur-sm p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-blue-200">
                      {featuredTrip.status === 'In progress' ? 'Active Live Trip' : 'Next Upcoming Trip'}
                    </span>
                    <span className="rounded-full bg-emerald-400 text-[#082052] px-2.5 py-0.5 text-[11px] font-extrabold">
                      {featuredTrip.status === 'In progress'
                        ? `${featuredTrip.liveProgress}% route`
                        : `${featuredTrip.readiness}% ready`}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-xl font-extrabold text-white">{featuredTrip.title}</h3>
                    <p className="text-xs text-blue-100 mt-1 flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                      {featuredTrip.date} · Leaves {featuredTrip.departureTime}
                    </p>
                  </div>
                  <p className="text-xs text-blue-100/90 bg-black/15 rounded-xl p-2.5">
                    {featuredTrip.weatherSummary}
                  </p>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        navigate(
                          featuredTrip.status === 'In progress'
                            ? `/active/${featuredTrip.id}`
                            : `/trips/${featuredTrip.id}`
                        )
                      }
                      className="flex-1 py-2.5 px-4 rounded-xl bg-white text-[#082052] text-xs font-extrabold hover:bg-blue-50 transition-colors cursor-pointer"
                    >
                      {featuredTrip.status === 'In progress' ? 'Open live tracking' : 'View trip briefing'}
                    </button>
                    {!featuredTrip.bookingId && (
                      <Link
                        to={`/booking/${featuredTrip.id}`}
                        className="py-2.5 px-3.5 rounded-xl border border-white/30 text-white text-xs font-bold hover:bg-white/10"
                      >
                        Book seat
                      </Link>
                    )}
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl bg-white/10 border border-white/20 p-6 text-center space-y-3">
                  <p className="text-base font-extrabold text-white">No upcoming trips scheduled</p>
                  <p className="text-xs text-blue-100">
                    Start planning a corridor journey to unlock weather timing and verified bookings.
                  </p>
                  <button
                    type="button"
                    onClick={() => openPlanDrawer()}
                    className="px-5 py-2.5 rounded-xl bg-white text-[#082052] text-xs font-extrabold cursor-pointer"
                  >
                    Plan first trip
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Quick Corridor Cards + Live Advisories */}
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Active Corridor Briefings */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#0C1A3A]">
                Your Recent & Upcoming Trips ({trips.length})
              </h3>
              <Link to="/trips" className="text-xs font-bold text-[#014BAA] hover:underline">
                View all trips →
              </Link>
            </div>

            {trips.length === 0 ? (
              <div className="rounded-2xl bg-white border border-dashed border-[#DDE4F0] p-6 text-center space-y-2">
                <p className="text-sm font-bold text-[#0C1A3A]">No planned trips yet</p>
                <p className="text-xs text-[#4B5B7C]">
                  Use &ldquo;Plan a trip&rdquo; above to create your first synchronized corridor itinerary.
                </p>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 gap-4">
                {trips.slice(0, 2).map((t) => (
                  <Link
                    key={t.id}
                    to={t.status === 'In progress' ? `/active/${t.id}` : `/trips/${t.id}`}
                    className="rounded-2xl bg-white border border-[#DDE4F0] p-5 hover:border-[#014BAA] hover:shadow-md transition-all space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <StatusBadge status={t.status} />
                      <span className="text-xs font-bold text-[#4B5B7C]">{t.date}</span>
                    </div>
                    <div>
                      <h4 className="text-base font-extrabold text-[#0C1A3A]">{t.title}</h4>
                      <p className="text-xs text-[#4B5B7C] mt-0.5 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#014BAA]" aria-hidden="true" />
                        {t.routeName}
                      </p>
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px] font-semibold">
                        <span className="text-[#4B5B7C]">Readiness</span>
                        <span className="text-[#0C1A3A]">{t.readiness}%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#F5F7FB] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#014BAA]"
                          style={{ width: `${t.readiness}%` }}
                        />
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}

            {/* Explore Lagos Feature Banner (Fixed Contrast: Dark Gradient Scrim + White Text) */}
            <Link
              to="/explore"
              className="group block relative rounded-3xl overflow-hidden border border-[#DDE4F0] shadow-sm h-52 sm:h-56"
            >
              <img
                src="/images/home/explore-lagos-banner.jpg"
                alt="Scenic Lagos Ikoyi waterfront link bridge at golden sunset"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#082052]/95 via-[#082052]/55 to-transparent" />
              <div className="absolute inset-0 p-6 flex flex-col justify-end text-white">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-blue-200">
                  <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                  Explore Lagos & Nigeria
                </span>
                <div className="flex items-end justify-between gap-4 mt-1">
                  <div>
                    <h4 className="text-xl sm:text-2xl font-extrabold text-white">
                      Make more of the journey
                    </h4>
                    <p className="text-xs sm:text-sm text-blue-100 mt-0.5">
                      Discover Lekki Canopy Walkway, Olumo Rock, Nike Art Gallery & safe weekend escapes.
                    </p>
                  </div>
                  <span className="shrink-0 w-10 h-10 rounded-full bg-white text-[#082052] flex items-center justify-center group-hover:bg-[#EBF2FF]">
                    <ArrowRight className="w-5 h-5" aria-hidden="true" />
                  </span>
                </div>
              </div>
            </Link>
          </div>

          {/* Right Live Corridor Advisories */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#0C1A3A]">
                Corridor Advisories
              </h3>
              <Link to="/alerts" className="text-xs font-bold text-[#014BAA] hover:underline">
                {unreadAlerts.length} unread
              </Link>
            </div>

            <div className="rounded-2xl bg-white border border-[#DDE4F0] divide-y divide-[#DDE4F0]">
              {alerts.length === 0 ? (
                <div className="p-5 text-xs text-[#4B5B7C]">
                  No active highway safety alerts published right now.
                </div>
              ) : (
                alerts.slice(0, 3).map((alert) => (
                  <Link
                    key={alert.id}
                    to="/alerts"
                    className="block p-4 hover:bg-[#F5F7FB] transition-colors space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <StatusBadge status={alert.severity} />
                      <span className="text-[11px] text-[#4B5B7C]">{alert.timeAgo}</span>
                    </div>
                    <p className="text-sm font-bold text-[#0C1A3A]">{alert.title}</p>
                    <p className="text-xs text-[#4B5B7C] line-clamp-2">{alert.body}</p>
                  </Link>
                ))
              )}
              <div className="p-3 bg-[#F5F7FB] rounded-b-2xl flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#0F7855]">
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                  {alerts.length > 0 ? 'Corridor advisories monitored' : 'Highway conditions monitored'}
                </span>
                <AlertTriangle className="w-4 h-4 text-[#8A4E05]" aria-hidden="true" />
              </div>
            </div>

            {/* Mini Destination Picks */}
            <div className="rounded-2xl bg-white border border-[#DDE4F0] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-extrabold text-[#0C1A3A]">Nearby Attractions</h4>
                <Link to="/explore" className="text-xs font-bold text-[#014BAA] hover:underline">
                  See all
                </Link>
              </div>
              {weekendPicks.length === 0 ? (
                <p className="text-xs text-[#4B5B7C]">
                  Explore verified Nigerian tourist spots, restaurants, and hotels in Explore.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {weekendPicks.map((place) => (
                    <Link
                      key={place.id}
                      to={`/explore/${encodeURIComponent(place.id)}`}
                      state={{ place }}
                      className="flex items-center gap-3 p-2 rounded-xl hover:bg-[#F5F7FB] transition-colors"
                    >
                      <div className="w-12 h-11 rounded-lg bg-[#EBF2FF] text-[#014BAA] flex items-center justify-center shrink-0">
                        <Compass className="w-5 h-5" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#0C1A3A] truncate">{place.name}</p>
                        <p className="text-[11px] text-[#4B5B7C] truncate">
                          {place.city} · {place.category}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </TravelerShell>
  );
}
