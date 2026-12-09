import { useState } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  CalendarClock,
  Armchair,
  BadgeDollarSign,
  TicketCheck,
  XOctagon,
  Bus,
  Wallet,
  BarChart3,
  LifeBuoy,
  Navigation,
  LogOut,
  Menu,
  X,
  CheckCircle2,
  Info,
} from 'lucide-react';
import { useProvider } from '../context/ProviderContext';

const LINKS = [
  { to: '/', label: 'Overview', icon: LayoutDashboard },
  { to: '/schedules', label: 'Schedules', icon: CalendarClock },
  { to: '/availability', label: 'Seat Availability', icon: Armchair },
  { to: '/pricing', label: 'Pricing Rules', icon: BadgeDollarSign },
  { to: '/bookings', label: 'Bookings & Boarding', icon: TicketCheck },
  { to: '/cancellations', label: 'Cancellations', icon: XOctagon },
  { to: '/fleet', label: 'Fleet & Terminals', icon: Bus },
  { to: '/settlements', label: 'Settlements', icon: Wallet },
  { to: '/performance', label: 'Performance', icon: BarChart3 },
  { to: '/support', label: 'Support', icon: LifeBuoy },
];

export function ProviderShell({ title, children }) {
  const { operator, logout, toast } = useProvider();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const renderLinks = (onSelect) =>
    LINKS.map((item) => {
      const Icon = item.icon;
      return (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.to === '/'}
          onClick={onSelect}
          className={({ isActive }) =>
            `relative flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors ${
              isActive
                ? 'bg-white/15 text-white'
                : 'text-blue-100/80 hover:bg-white/10 hover:text-white'
            }`
          }
        >
          {({ isActive }) => (
            <>
              {isActive && (
                <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-white" />
              )}
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </>
          )}
        </NavLink>
      );
    });

  return (
    <div className="min-h-dvh flex bg-[#F5F7FB] text-[#0C1A3A]">
      {/* Desktop Sidebar */}
      <aside
        aria-label="Provider navigation"
        className="hidden md:flex md:flex-col md:w-64 md:fixed md:inset-y-0 md:left-0 bg-[#082052] text-white z-30 border-r border-[#051436]"
      >
        <div className="px-5 py-5 flex items-center gap-3 border-b border-white/10">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-white text-[#082052] flex items-center justify-center">
              <Navigation className="w-5 h-5 fill-current" aria-hidden="true" />
            </div>
            <div>
              <span className="text-base font-extrabold block leading-none">TravelSense</span>
              <span className="text-[11px] font-semibold text-emerald-300">Provider Portal</span>
            </div>
          </Link>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">{renderLinks()}</nav>

        <div className="p-4 border-t border-white/10 space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-emerald-400 text-[#082052] font-extrabold text-xs flex items-center justify-center shrink-0">
              {operator.initials}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-white truncate">{operator.managerName}</p>
              <p className="text-[11px] text-blue-200 truncate">{operator.shortName}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              logout();
              navigate('/login');
            }}
            className="w-full flex items-center justify-center gap-2 rounded-xl border border-white/15 py-2 text-xs font-semibold text-blue-100 hover:bg-white/10 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            Sign out
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div className="w-72 bg-[#082052] text-white h-full flex flex-col p-4 space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-sm">Provider Menu</span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="p-1.5 rounded-lg bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 overflow-y-auto">
              {renderLinks(() => setMobileOpen(false))}
            </nav>
          </div>
          <div
            className="flex-1 bg-black/40"
            onClick={() => setMobileOpen(false)}
          />
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 md:pl-64 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-[#DDE4F0]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open menu"
                className="md:hidden p-2 rounded-xl border border-[#DDE4F0] text-[#0C1A3A] cursor-pointer"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#4B5B7C]">
                  {operator.hub}
                </p>
                <h1 className="text-base sm:text-lg font-extrabold text-[#0C1A3A]">
                  {title || 'Operator Overview'}
                </h1>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-bold text-[#0F7855] whitespace-nowrap shrink-0">
              <span className="w-2 h-2 rounded-full bg-[#0F7855]" />
              {operator.tier}
            </span>
          </div>
        </header>

        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 animate-page-enter">
          {children}
        </main>
      </div>

      {toast && (
        <div
          aria-live="polite"
          className={`fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-3 rounded-xl shadow-lg text-sm font-semibold text-white ${
            toast.tone === 'info' ? 'bg-[#082052]' : 'bg-[#0F7855]'
          }`}
        >
          {toast.tone === 'info' ? (
            <Info className="w-4 h-4" />
          ) : (
            <CheckCircle2 className="w-4 h-4" />
          )}
          {toast.message}
        </div>
      )}
    </div>
  );
}
