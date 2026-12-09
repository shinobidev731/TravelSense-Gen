import { useState } from 'react';
import { NavLink, Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Home,
  Briefcase,
  Compass,
  Bell,
  User,
  Navigation,
  LogOut,
  AlertCircle,
  PhoneCall,
  ShieldAlert,
  Plus,
  CheckCheck,
  ArrowRight,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { FreshnessBadge, StatusBadge } from './FreshnessBadge';
import { Modal } from './Modal';
import { Toast } from './Toast';
import { PlanTripDrawer } from './PlanTripDrawer';

const NAV_ITEMS = [
  { to: '/home', label: 'Home', icon: Home },
  { to: '/trips', label: 'Trips', icon: Briefcase },
  { to: '/explore', label: 'Explore', icon: Compass },
  { to: '/alerts', label: 'Alerts', icon: Bell },
  { to: '/profile', label: 'Profile', icon: User },
];

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function TravelerShell({ children, pageTitle }) {
  const {
    user,
    trips,
    alerts,
    unreadAlertsCount,
    activeTrip,
    nextUpcomingTrip,
    lastSyncedAt,
    openPlanDrawer,
    markAlertRead,
    markAllAlertsRead,
    logout,
    showToast,
  } = useApp();

  const location = useLocation();
  const navigate = useNavigate();

  const [sosOpen, setSosOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const isHome = location.pathname === '/home';
  const featuredTrip = activeTrip || nextUpcomingTrip;

  const isRouteActive = (to) => {
    if (to === '/home') return location.pathname === '/home';
    if (to === '/trips') {
      return (
        location.pathname.startsWith('/trips') ||
        location.pathname.startsWith('/booking') ||
        location.pathname.startsWith('/active') ||
        location.pathname.startsWith('/review')
      );
    }
    if (to === '/profile') {
      return (
        location.pathname.startsWith('/profile') ||
        location.pathname.startsWith('/settings') ||
        location.pathname === '/help' ||
        location.pathname === '/about'
      );
    }
    return location.pathname.startsWith(to);
  };

  return (
    <div className="min-h-dvh flex bg-[#F5F7FB] text-[#0C1A3A]">
      {/* Desktop Left Sidebar */}
      <aside
        aria-label="Primary sidebar navigation"
        className="hidden md:flex md:flex-col md:w-60 lg:w-64 md:fixed md:inset-y-0 md:left-0 bg-[#082052] text-white z-30 border-r border-[#051436]"
      >
        {/* Brand */}
        <div className="px-5 pt-6 pb-5 flex items-center gap-3">
          <Link to="/home" className="flex items-center gap-3 group focus:outline-none">
            <div className="w-9 h-9 rounded-xl bg-white text-[#082052] flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
              <Navigation className="w-5 h-5 fill-current" aria-hidden="true" />
            </div>
            <div>
              <span className="text-lg font-extrabold tracking-tight text-white block leading-none">
                TravelSense
              </span>
              <span className="text-[11px] text-blue-200/80 font-medium">
                Traveler Web
              </span>
            </div>
          </Link>
        </div>

        {/* Navigation links */}
        <nav className="flex-1 px-3 space-y-1 overflow-y-auto" aria-label="Traveler sections">
          {NAV_ITEMS.map((item) => {
            const active = isRouteActive(item.to);
            const Icon = item.icon;
            const badge =
              item.to === '/trips'
                ? trips.length > 0
                  ? trips.length
                  : null
                : item.to === '/alerts'
                ? unreadAlertsCount > 0
                  ? unreadAlertsCount
                  : null
                : null;

            return (
              <NavLink
                key={item.to}
                to={item.to}
                aria-current={active ? 'page' : undefined}
                className={`relative flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                  active
                    ? 'bg-white/15 text-white shadow-inner'
                    : 'text-blue-100/80 hover:bg-white/10 hover:text-white'
                }`}
              >
                {active && (
                  <span
                    className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-white"
                    aria-hidden="true"
                  />
                )}
                <span className="flex items-center gap-3">
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </span>
                {badge !== null && (
                  <span
                    className={`px-2 py-0.5 text-[11px] font-bold rounded-full ${
                      active
                        ? 'bg-white text-[#082052]'
                        : item.to === '/alerts'
                        ? 'bg-amber-400 text-[#082052]'
                        : 'bg-white/20 text-white'
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Sidebar Dynamic Trip Card */}
        <div className="px-4 py-3">
          {featuredTrip ? (
            <Link
              to={
                featuredTrip.status === 'In progress'
                  ? `/active/${featuredTrip.id}`
                  : `/trips/${featuredTrip.id}`
              }
              className="block rounded-xl bg-[#103275] border border-white/15 p-3.5 hover:bg-[#143d8c] transition-colors"
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-blue-200">
                  {featuredTrip.status === 'In progress' ? 'Active trip' : 'Next trip'}
                </span>
                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-white/15 text-white">
                  {featuredTrip.status === 'In progress'
                    ? `${featuredTrip.liveProgress || 28}%`
                    : `${featuredTrip.readiness}% ready`}
                </span>
              </div>
              <p className="text-sm font-bold text-white truncate">
                {featuredTrip.title}
              </p>
              <p className="text-[11px] text-blue-200/90 mt-0.5">
                {featuredTrip.date} · {featuredTrip.departureTime}
              </p>
              <div className="mt-2.5 h-1.5 w-full rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full rounded-full bg-emerald-400 transition-all"
                  style={{
                    width: `${
                      featuredTrip.status === 'In progress'
                        ? featuredTrip.liveProgress || 28
                        : featuredTrip.readiness
                    }%`,
                  }}
                />
              </div>
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => openPlanDrawer()}
              className="w-full text-left rounded-xl bg-[#103275] border border-white/15 p-3.5 hover:bg-[#143d8c] transition-colors cursor-pointer"
            >
              <p className="text-[10px] font-bold uppercase tracking-wider text-blue-200">
                NO TRIPS YET
              </p>
              <p className="text-sm font-bold text-white mt-1 flex items-center justify-between">
                <span>Plan your first trip</span>
                <Plus className="w-4 h-4" aria-hidden="true" />
              </p>
            </button>
          )}
        </div>

        {/* Bottom User Profile & Log Out */}
        <div className="p-4 border-t border-white/10 space-y-2.5">
          <Link
            to="/profile"
            className="flex items-center gap-3 p-2 rounded-xl hover:bg-white/10 transition-colors"
          >
            <div className="w-9 h-9 rounded-full bg-white text-[#082052] font-extrabold text-xs flex items-center justify-center shrink-0">
              {user.initials}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-white truncate">{user.name}</p>
              <p className="text-[11px] text-blue-200/80 truncate">View profile</p>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setLogoutConfirmOpen(true)}
            className="w-full flex items-center justify-center gap-2 rounded-xl border border-white/15 py-2 text-xs font-semibold text-blue-100 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            Log out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 md:pl-60 lg:pl-64 flex flex-col min-w-0 pb-24 md:pb-10">
        {/* Top Utility Header */}
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-[#DDE4F0]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
            {/* Left Greeting / Breadcrumb */}
            <div className="flex items-center gap-3 min-w-0">
              <Link
                to="/home"
                className="md:hidden w-9 h-9 rounded-xl bg-[#082052] text-white flex items-center justify-center shrink-0"
                aria-label="TravelSense Home"
              >
                <Navigation className="w-4 h-4 fill-current" aria-hidden="true" />
              </Link>
              <div className="min-w-0">
                {isHome ? (
                  <>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#4B5B7C]">
                      {getGreeting()}
                    </p>
                    <h1 className="text-base sm:text-lg font-extrabold text-[#0C1A3A] truncate">
                      Hi, {user.firstName}
                    </h1>
                  </>
                ) : (
                  <>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#4B5B7C]">
                      TravelSense
                    </p>
                    <h1 className="text-base sm:text-lg font-extrabold text-[#0C1A3A] truncate">
                      {pageTitle || 'Traveler Workspace'}
                    </h1>
                  </>
                )}
              </div>
            </div>

            {/* Right Controls */}
            <div className="flex items-center gap-2 sm:gap-3 relative">
              <div className="hidden sm:block">
                <FreshnessBadge label={lastSyncedAt ? `Synced · ${lastSyncedAt}` : 'Live sync'} />
              </div>

              {/* Emergency Help Red Trigger */}
              <button
                type="button"
                onClick={() => setSosOpen(true)}
                aria-label="Emergency help and safety lines"
                title="Emergency SOS & Helplines"
                className="w-9 h-9 rounded-xl bg-red-50 border border-red-200 text-[#B3261E] hover:bg-red-100 flex items-center justify-center transition-colors cursor-pointer"
              >
                <AlertCircle className="w-4 h-4" aria-hidden="true" />
              </button>

              {/* Bell Notifications Trigger + Popover */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((prev) => !prev)}
                  aria-expanded={notifOpen}
                  aria-label="Notifications"
                  className="relative w-9 h-9 rounded-xl bg-[#F5F7FB] border border-[#DDE4F0] text-[#0C1A3A] hover:bg-[#EBF2FF] flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Bell className="w-4 h-4" aria-hidden="true" />
                  {unreadAlertsCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#B3261E] text-white text-[10px] font-bold flex items-center justify-center">
                      {unreadAlertsCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div
                    role="region"
                    aria-label="Recent notifications"
                    className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white border border-[#DDE4F0] shadow-xl z-40 overflow-hidden"
                  >
                    <div className="px-4 py-3 bg-[#F5F7FB] border-b border-[#DDE4F0] flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#082052]">
                        Notifications ({unreadAlertsCount} unread)
                      </span>
                      <button
                        type="button"
                        onClick={() => markAllAlertsRead()}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#014BAA] hover:underline cursor-pointer"
                      >
                        <CheckCheck className="w-3.5 h-3.5" aria-hidden="true" />
                        Mark all read
                      </button>
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y divide-[#DDE4F0]">
                      {alerts.slice(0, 4).map((alert) => (
                        <button
                          key={alert.id}
                          type="button"
                          onClick={() => {
                            markAlertRead(alert.id);
                            setNotifOpen(false);
                            navigate('/alerts');
                          }}
                          className={`w-full text-left px-4 py-3 hover:bg-[#F5F7FB] transition-colors cursor-pointer ${
                            !alert.read ? 'bg-[#EBF2FF]/40' : ''
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <StatusBadge status={alert.severity} />
                            <span className="text-[11px] text-[#4B5B7C]">{alert.timeAgo}</span>
                          </div>
                          <p className="text-xs font-bold text-[#0C1A3A] line-clamp-1">
                            {alert.title}
                          </p>
                          <p className="text-[11px] text-[#4B5B7C] mt-0.5 line-clamp-2">
                            {alert.body}
                          </p>
                        </button>
                      ))}
                    </div>
                    <div className="px-4 py-2.5 border-t border-[#DDE4F0] bg-[#F5F7FB] text-center">
                      <Link
                        to="/alerts"
                        onClick={() => setNotifOpen(false)}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#014BAA] hover:underline"
                      >
                        Open full Alerts center
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 animate-page-enter">
          {children}
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation */}
      <nav
        aria-label="Mobile bottom navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur border-t border-[#DDE4F0]"
      >
        <div className="grid grid-cols-5 h-16">
          {NAV_ITEMS.map((item) => {
            const active = isRouteActive(item.to);
            const Icon = item.icon;
            const badge =
              item.to === '/alerts' && unreadAlertsCount > 0 ? unreadAlertsCount : null;

            return (
              <NavLink
                key={item.to}
                to={item.to}
                aria-current={active ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${
                  active ? 'text-[#014BAA]' : 'text-[#4B5B7C]'
                }`}
              >
                {active && (
                  <span
                    className="absolute top-0 inset-x-4 h-0.5 rounded-b-full bg-[#014BAA]"
                    aria-hidden="true"
                  />
                )}
                <div
                  className={`relative px-3 py-1 rounded-full ${
                    active ? 'bg-[#EBF2FF]' : ''
                  }`}
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                  {badge !== null && (
                    <span className="absolute -top-0.5 right-0.5 w-2 h-2 rounded-full bg-[#B3261E]" />
                  )}
                </div>
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </div>
      </nav>

      {/* 5-Step Plan Trip Drawer */}
      <PlanTripDrawer />

      {/* Emergency SOS Modal */}
      <Modal
        open={sosOpen}
        onClose={() => setSosOpen(false)}
        title="Emergency Safety & Corridor Help"
        description="Immediate Nigerian highway response contacts and live contact alert."
        footer={
          <button
            type="button"
            autoFocus
            onClick={() => setSosOpen(false)}
            className="px-4 py-2 rounded-xl border border-[#DDE4F0] text-sm font-semibold text-[#0C1A3A] hover:bg-white cursor-pointer"
          >
            Close
          </button>
        }
      >
        <div className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <a
              href="tel:122"
              className="flex items-center gap-3 p-4 rounded-xl bg-red-50 border border-red-200 hover:bg-red-100 transition-colors"
            >
              <PhoneCall className="w-5 h-5 text-[#B3261E] shrink-0" aria-hidden="true" />
              <div>
                <p className="text-sm font-bold text-[#B3261E]">FRSC Highway Patrol · 122</p>
                <p className="text-xs text-[#4B5B7C]">24/7 federal highway breakdown & crash response</p>
              </div>
            </a>
            <a
              href="tel:112"
              className="flex items-center gap-3 p-4 rounded-xl bg-amber-50 border border-amber-200 hover:bg-amber-100 transition-colors"
            >
              <ShieldAlert className="w-5 h-5 text-[#8A4E05] shrink-0" aria-hidden="true" />
              <div>
                <p className="text-sm font-bold text-[#8A4E05]">National Emergency · 112</p>
                <p className="text-xs text-[#4B5B7C]">Police, fire, and ambulance dispatch</p>
              </div>
            </a>
          </div>

          <div className="rounded-xl border border-[#DDE4F0] p-4 bg-[#F5F7FB]">
            <p className="text-xs font-bold uppercase tracking-wider text-[#4B5B7C] mb-2">
              Your Trusted Contacts ({user.emergencyContacts?.length || 0})
            </p>
            <div className="space-y-2">
              {(user.emergencyContacts || []).map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between text-sm bg-white px-3 py-2 rounded-lg border border-[#DDE4F0]"
                >
                  <div>
                    <span className="font-bold text-[#0C1A3A]">{c.name}</span>{' '}
                    <span className="text-xs text-[#4B5B7C]">({c.relation})</span>
                  </div>
                  <span className="text-xs font-semibold text-[#014BAA]">{c.phone}</span>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                setSosOpen(false);
                showToast('Safety location ping dispatched to your emergency contacts');
              }}
              className="mt-3 w-full py-2.5 rounded-xl bg-[#B3261E] text-white text-sm font-bold hover:bg-red-700 transition-colors cursor-pointer"
            >
              Send SOS Location Ping to Contacts
            </button>
          </div>
        </div>
      </Modal>

      {/* Log Out Confirmation Modal */}
      <Modal
        open={logoutConfirmOpen}
        onClose={() => setLogoutConfirmOpen(false)}
        title="Log out of TravelSense?"
        description="Your planned trips, tickets, and corridor preferences remain saved locally."
        footer={
          <>
            <button
              type="button"
              autoFocus
              onClick={() => setLogoutConfirmOpen(false)}
              className="px-4 py-2 rounded-xl border border-[#DDE4F0] text-sm font-semibold text-[#0C1A3A] hover:bg-white cursor-pointer"
            >
              Keep session
            </button>
            <button
              type="button"
              onClick={() => {
                setLogoutConfirmOpen(false);
                logout();
                navigate('/login');
              }}
              className="px-4 py-2 rounded-xl bg-[#082052] text-white text-sm font-bold hover:bg-[#014BAA] cursor-pointer"
            >
              Log out
            </button>
          </>
        }
      >
        <p className="text-sm text-[#4B5B7C]">
          You are currently signed in as <strong className="text-[#0C1A3A]">{user.name}</strong> ({user.email}).
        </p>
      </Modal>

      <Toast />
    </div>
  );
}
