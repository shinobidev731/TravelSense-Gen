import { Link, useNavigate } from 'react-router-dom';
import {
  User,
  Sliders,
  Bookmark,
  ShieldAlert,
  CreditCard,
  Bell,
  Lock,
  HelpCircle,
  Info,
  ChevronRight,
  LogOut,
} from 'lucide-react';
import { TravelerShell } from '../components/TravelerShell';
import { useApp } from '../context/AppContext';

const MENU_LINKS = [
  { to: '/profile/edit', label: 'Edit profile details', sub: 'Name, email, phone, home city', icon: User },
  { to: '/profile/preferences', label: 'Travel preferences', sub: 'Seat, departure window, alert level', icon: Sliders },
  { to: '/profile/saved', label: 'Saved places', sub: 'Bookmarked Nigerian destinations', icon: Bookmark },
  { to: '/profile/contacts', label: 'Emergency contacts', sub: 'SMS & SOS trusted recipients', icon: ShieldAlert },
  { to: '/profile/payments', label: 'Payment methods', sub: 'Saved Verve & Mastercard cards', icon: CreditCard },
  { to: '/settings/notifications', label: 'Notification settings', sub: 'Weather, hazard & evening reminders', icon: Bell },
  { to: '/profile/security', label: 'Security & privacy', sub: 'Password, 2FA, NDPR export', icon: Lock },
  { to: '/help', label: 'Help & emergency lines', sub: 'FRSC 122, 112 & traveler FAQ', icon: HelpCircle },
  { to: '/about', label: 'About TravelSense', sub: 'Platform version & corridor coverage', icon: Info },
];

export function ProfilePage() {
  const { user, trips, bookings, savedPlaceIds, logout } = useApp();
  const navigate = useNavigate();

  return (
    <TravelerShell pageTitle="Profile & Settings">
      <div className="max-w-3xl space-y-6">
        {/* Account Card */}
        <div className="rounded-3xl bg-[#082052] text-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-white text-[#082052] text-xl font-extrabold flex items-center justify-center shrink-0">
              {user.initials}
            </div>
            <div>
              <h2 className="text-xl font-extrabold">{user.name}</h2>
              <p className="text-xs text-blue-200">{user.email} · {user.phone}</p>
              <p className="text-xs text-blue-200 mt-1">
                Home hub: <strong className="text-white">{user.homeCity}</strong> · Member since {user.memberSince}
              </p>
            </div>
          </div>

          <Link
            to="/profile/edit"
            className="px-4 py-2.5 rounded-xl bg-white text-[#082052] text-xs font-extrabold hover:bg-blue-50 text-center shrink-0"
          >
            Edit profile
          </Link>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-2xl bg-white border border-[#DDE4F0] p-4 text-center">
            <span className="text-2xl font-extrabold text-[#082052] block">{trips.length}</span>
            <span className="text-xs font-semibold text-[#4B5B7C]">Trips saved</span>
          </div>
          <div className="rounded-2xl bg-white border border-[#DDE4F0] p-4 text-center">
            <span className="text-2xl font-extrabold text-[#014BAA] block">{bookings.length}</span>
            <span className="text-xs font-semibold text-[#4B5B7C]">Tickets</span>
          </div>
          <div className="rounded-2xl bg-white border border-[#DDE4F0] p-4 text-center">
            <span className="text-2xl font-extrabold text-[#0F7855] block">{savedPlaceIds.length}</span>
            <span className="text-xs font-semibold text-[#4B5B7C]">Saved spots</span>
          </div>
        </div>

        {/* Sub-page Directory */}
        <div className="rounded-3xl bg-white border border-[#DDE4F0] divide-y divide-[#DDE4F0] overflow-hidden">
          {MENU_LINKS.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-[#F5F7FB] transition-colors"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-[#F5F7FB] border border-[#DDE4F0] text-[#014BAA] flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#0C1A3A]">{item.label}</p>
                    <p className="text-xs text-[#4B5B7C]">{item.sub}</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#4B5B7C] shrink-0" aria-hidden="true" />
              </Link>
            );
          })}
        </div>

        {/* Utility Buttons */}
        <div className="flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => {
              logout();
              navigate('/login');
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-red-50 border border-red-200 text-xs font-bold text-[#B3261E] hover:bg-red-100 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            Log out
          </button>
        </div>
      </div>
    </TravelerShell>
  );
}
