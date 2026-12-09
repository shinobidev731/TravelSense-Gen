import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Plus,
  Trash2,
  PhoneCall,
  ShieldCheck,
  CreditCard,
} from 'lucide-react';
import { TravelerShell } from '../components/TravelerShell';
import { useApp } from '../context/AppContext';
import { NIGERIAN_CITIES } from '../data/nigeriaLocations';

function BackToProfile() {
  return (
    <Link
      to="/profile"
      className="inline-flex items-center gap-1.5 text-sm font-bold text-[#4B5B7C] hover:text-[#0C1A3A]"
    >
      <ArrowLeft className="w-4 h-4" aria-hidden="true" />
      Back to Profile
    </Link>
  );
}

export function ProfileEditPage() {
  const { user, updateUserProfile } = useApp();
  const navigate = useNavigate();
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [phone, setPhone] = useState(user.phone);
  const [homeCity, setHomeCity] = useState(user.homeCity);

  const handleSubmit = (e) => {
    e.preventDefault();
    const parts = name.trim().split(/\s+/);
    const initials =
      parts.length >= 2
        ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
        : name.slice(0, 2).toUpperCase();
    updateUserProfile({
      name,
      firstName: parts[0] || user.firstName,
      initials,
      email,
      phone,
      homeCity,
    });
    navigate('/profile');
  };

  return (
    <TravelerShell pageTitle="Edit Profile">
      <div className="max-w-xl space-y-5">
        <BackToProfile />
        <form onSubmit={handleSubmit} className="rounded-3xl bg-white border border-[#DDE4F0] p-6 space-y-4">
          <h2 className="text-lg font-extrabold text-[#0C1A3A]">Account Identity</h2>
          <div>
            <label htmlFor="pe-name" className="block text-xs font-bold mb-1">Full name</label>
            <input id="pe-name" type="text" required value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2.5 text-sm" />
          </div>
          <div>
            <label htmlFor="pe-email" className="block text-xs font-bold mb-1">Email</label>
            <input id="pe-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2.5 text-sm" />
          </div>
          <div>
            <label htmlFor="pe-phone" className="block text-xs font-bold mb-1">Phone number</label>
            <input id="pe-phone" type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2.5 text-sm" />
          </div>
          <div>
            <label htmlFor="pe-city" className="block text-xs font-bold mb-1">Home departure hub</label>
            <select id="pe-city" value={homeCity} onChange={(e) => setHomeCity(e.target.value)} className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2.5 text-sm bg-white">
              {NIGERIAN_CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <button type="submit" className="w-full py-3 rounded-xl bg-[#014BAA] text-white text-sm font-bold cursor-pointer">
            Save profile
          </button>
        </form>
      </div>
    </TravelerShell>
  );
}

export function PreferencesPage() {
  const { user, updateUserProfile } = useApp();
  const [prefs, setPrefs] = useState(user.preferences);

  const handleSave = (e) => {
    e.preventDefault();
    updateUserProfile({ preferences: prefs });
  };

  return (
    <TravelerShell pageTitle="Travel Preferences">
      <div className="max-w-xl space-y-5">
        <BackToProfile />
        <form onSubmit={handleSave} className="rounded-3xl bg-white border border-[#DDE4F0] p-6 space-y-4">
          <h2 className="text-lg font-extrabold text-[#0C1A3A]">Travel & Route Preferences</h2>
          <div>
            <label htmlFor="pr-seat" className="block text-xs font-bold mb-1">Coach seat preference</label>
            <select id="pr-seat" value={prefs.seatPreference} onChange={(e) => setPrefs({ ...prefs, seatPreference: e.target.value })} className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2.5 text-sm bg-white">
              <option>Window</option>
              <option>Front row</option>
              <option>Aisle</option>
            </select>
          </div>
          <div>
            <label htmlFor="pr-win" className="block text-xs font-bold mb-1">Preferred departure window</label>
            <select id="pr-win" value={prefs.departureWindow} onChange={(e) => setPrefs({ ...prefs, departureWindow: e.target.value })} className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2.5 text-sm bg-white">
              <option>Early Morning (06:00 - 08:30)</option>
              <option>Mid Morning (09:00 - 11:30)</option>
              <option>Early Afternoon (12:00 - 14:30)</option>
            </select>
          </div>
          <div>
            <label htmlFor="pr-tier" className="block text-xs font-bold mb-1">Budget tier</label>
            <select id="pr-tier" value={prefs.budgetTier} onChange={(e) => setPrefs({ ...prefs, budgetTier: e.target.value })} className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2.5 text-sm bg-white">
              <option>Economy Shuttle</option>
              <option>Standard Comfort</option>
              <option>Executive Coach</option>
            </select>
          </div>
          <button type="submit" className="w-full py-3 rounded-xl bg-[#014BAA] text-white text-sm font-bold cursor-pointer">
            Update preferences
          </button>
        </form>
      </div>
    </TravelerShell>
  );
}

export function SavedPlacesPage() {
  const { savedPlaces, toggleSavePlace, openPlanDrawer } = useApp();
  const saved = savedPlaces || [];

  return (
    <TravelerShell pageTitle="Saved Places">
      <div className="max-w-3xl space-y-5">
        <BackToProfile />
        {saved.length === 0 ? (
          <div className="rounded-3xl bg-white border border-[#DDE4F0] p-10 text-center space-y-3">
            <p className="text-base font-bold text-[#0C1A3A]">No bookmarked places yet</p>
            <Link to="/explore" className="inline-block px-4 py-2 rounded-xl bg-[#014BAA] text-white text-xs font-bold">
              Browse Nigerian destinations
            </Link>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-4">
            {saved.map((p) => (
              <div key={p.id} className="rounded-2xl bg-white border border-[#DDE4F0] overflow-hidden">
                {p.image ? (
                  <img src={p.image} alt={p.name} className="h-36 w-full object-cover" />
                ) : (
                  <div className="h-24 bg-gradient-to-br from-[#082052] to-[#014BAA] p-4 flex items-end justify-between text-white">
                    <span className="px-2.5 py-0.5 rounded-full bg-white/15 text-[11px] font-bold">
                      {p.category || 'Destination'}
                    </span>
                    <span className="text-[11px] text-blue-100 font-semibold">{p.city}</span>
                  </div>
                )}
                <div className="p-4 space-y-3">
                  <div>
                    <h3 className="text-base font-extrabold text-[#0C1A3A]">{p.name}</h3>
                    <p className="text-xs text-[#4B5B7C]">
                      {p.city}{p.state ? `, ${p.state}` : ''}
                    </p>
                    {p.address && (
                      <p className="text-[11px] text-[#4B5B7C] mt-1 line-clamp-1">{p.address}</p>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => openPlanDrawer({ destination: p.city })}
                      className="flex-1 py-2 rounded-xl bg-[#014BAA] text-white text-xs font-bold cursor-pointer"
                    >
                      Plan trip
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleSavePlace(p)}
                      className="px-3 py-2 rounded-xl border border-[#DDE4F0] text-xs font-bold text-[#B3261E] cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </TravelerShell>
  );
}

export function EmergencyContactsPage() {
  const { user, updateUserProfile } = useApp();
  const [name, setName] = useState('');
  const [relation, setRelation] = useState('Family');
  const [phone, setPhone] = useState('');

  const addContact = (e) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;
    const next = [
      ...(user.emergencyContacts || []),
      { id: `ec-${Date.now()}`, name: name.trim(), relation, phone: phone.trim(), primary: false },
    ];
    updateUserProfile({ emergencyContacts: next });
    setName('');
    setPhone('');
  };

  const removeContact = (id) => {
    updateUserProfile({
      emergencyContacts: (user.emergencyContacts || []).filter((c) => c.id !== id),
    });
  };

  return (
    <TravelerShell pageTitle="Emergency Contacts">
      <div className="max-w-xl space-y-5">
        <BackToProfile />
        <div className="rounded-3xl bg-white border border-[#DDE4F0] p-6 space-y-4">
          <h2 className="text-lg font-extrabold text-[#0C1A3A]">Trusted SOS Contacts</h2>
          <div className="space-y-2.5">
            {(user.emergencyContacts || []).map((c) => (
              <div key={c.id} className="flex items-center justify-between p-3.5 rounded-xl bg-[#F5F7FB] border border-[#DDE4F0]">
                <div>
                  <p className="text-sm font-bold text-[#0C1A3A]">{c.name}</p>
                  <p className="text-xs text-[#4B5B7C]">{c.relation} · {c.phone}</p>
                </div>
                <button
                  type="button"
                  onClick={() => removeContact(c.id)}
                  aria-label={`Remove ${c.name}`}
                  className="p-2 rounded-lg text-[#B3261E] hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={addContact} className="pt-3 border-t border-[#DDE4F0] space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#4B5B7C]">
              Add trusted recipient
            </h3>
            <div className="grid sm:grid-cols-3 gap-2">
              <input type="text" required placeholder="Full name" value={name} onChange={(e) => setName(e.target.value)} className="rounded-xl border border-[#DDE4F0] px-3 py-2 text-xs" />
              <input type="text" required placeholder="Relation" value={relation} onChange={(e) => setRelation(e.target.value)} className="rounded-xl border border-[#DDE4F0] px-3 py-2 text-xs" />
              <input type="tel" required placeholder="+234 80..." value={phone} onChange={(e) => setPhone(e.target.value)} className="rounded-xl border border-[#DDE4F0] px-3 py-2 text-xs" />
            </div>
            <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#082052] text-white text-xs font-bold cursor-pointer">
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Add emergency contact
            </button>
          </form>
        </div>
      </div>
    </TravelerShell>
  );
}

export function PaymentMethodsPage() {
  const { user, updateUserProfile } = useApp();
  const [brand, setBrand] = useState('Mastercard');
  const [bank, setBank] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');

  const methods = user.paymentMethods || [];

  const setDefault = (id) => {
    updateUserProfile({
      paymentMethods: methods.map((pm) => ({
        ...pm,
        default: pm.id === id,
      })),
    });
  };

  const removeCard = (id) => {
    const remaining = methods.filter((pm) => pm.id !== id);
    if (remaining.length > 0 && !remaining.some((pm) => pm.default)) {
      remaining[0] = { ...remaining[0], default: true };
    }
    updateUserProfile({ paymentMethods: remaining });
  };

  const addCard = (e) => {
    e.preventDefault();
    const digits = cardNumber.replace(/\D/g, '');
    if (digits.length < 4 || !bank.trim() || !expiry.trim()) return;
    const last4 = digits.slice(-4);
    const next = [
      ...methods,
      {
        id: `pm-${Date.now()}`,
        brand,
        bank: bank.trim(),
        last4,
        expiry: expiry.trim(),
        default: methods.length === 0,
      },
    ];
    updateUserProfile({ paymentMethods: next });
    setBank('');
    setCardNumber('');
    setExpiry('');
  };

  return (
    <TravelerShell pageTitle="Payment Methods">
      <div className="max-w-xl space-y-5">
        <BackToProfile />
        <div className="rounded-3xl bg-white border border-[#DDE4F0] p-6 space-y-4">
          <h2 className="text-lg font-extrabold text-[#0C1A3A]">Saved Nigerian Cards</h2>
          {methods.length === 0 ? (
            <p className="text-xs text-[#4B5B7C]">
              No saved cards on file yet. Add a debit card reference below for faster coach checkout.
            </p>
          ) : (
            methods.map((pm) => (
              <div key={pm.id} className="flex items-center justify-between p-4 rounded-2xl border border-[#DDE4F0] bg-[#F5F7FB]">
                <div className="flex items-center gap-3">
                  <CreditCard className="w-5 h-5 text-[#014BAA]" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-bold text-[#0C1A3A]">{pm.brand} ·••• {pm.last4}</p>
                    <p className="text-xs text-[#4B5B7C]">{pm.bank} · Expires {pm.expiry}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {pm.default ? (
                    <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-[#0F7855] border border-emerald-200 text-xs font-bold">
                      Default
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setDefault(pm.id)}
                      className="text-xs font-bold text-[#014BAA] hover:underline cursor-pointer"
                    >
                      Make default
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => removeCard(pm.id)}
                    aria-label={`Remove card ending ${pm.last4}`}
                    className="p-1.5 rounded-lg text-[#B3261E] hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}

          <form onSubmit={addCard} className="pt-4 border-t border-[#DDE4F0] space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#4B5B7C]">
              Add payment card
            </h3>
            <div className="grid sm:grid-cols-2 gap-2.5">
              <select
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="rounded-xl border border-[#DDE4F0] px-3 py-2 text-xs bg-white"
              >
                <option value="Mastercard">Mastercard</option>
                <option value="Verve">Verve</option>
                <option value="Visa">Visa</option>
              </select>
              <input
                type="text"
                required
                placeholder="Issuing bank (e.g. GTBank)"
                value={bank}
                onChange={(e) => setBank(e.target.value)}
                className="rounded-xl border border-[#DDE4F0] px-3 py-2 text-xs"
              />
              <input
                type="text"
                required
                inputMode="numeric"
                maxLength={19}
                placeholder="Last 4 or full card digits"
                value={cardNumber}
                onChange={(e) => setCardNumber(e.target.value)}
                className="rounded-xl border border-[#DDE4F0] px-3 py-2 text-xs font-mono"
              />
              <input
                type="text"
                required
                maxLength={5}
                placeholder="MM/YY"
                value={expiry}
                onChange={(e) => setExpiry(e.target.value)}
                className="rounded-xl border border-[#DDE4F0] px-3 py-2 text-xs font-mono"
              />
            </div>
            <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#082052] text-white text-xs font-bold cursor-pointer">
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Save card metadata
            </button>
          </form>
        </div>
      </div>
    </TravelerShell>
  );
}

export function NotificationSettingsPage() {
  const { user, updateUserProfile } = useApp();
  const settings = user.notificationSettings;

  const toggle = (key) => {
    updateUserProfile({
      notificationSettings: { ...settings, [key]: !settings[key] },
    });
  };

  const rows = [
    { key: 'tripReminders', label: 'Departure & boarding reminders' },
    { key: 'weatherShifts', label: 'Corridor weather & rainfall shifts' },
    { key: 'roadHazards', label: 'FRSC & traveler road hazard reports' },
    { key: 'eveningChecklist', label: '8:00 PM night-before readiness check' },
    { key: 'smsFallback', label: 'Low-data SMS alert fallback' },
  ];

  return (
    <TravelerShell pageTitle="Notification Settings">
      <div className="max-w-xl space-y-5">
        <BackToProfile />
        <div className="rounded-3xl bg-white border border-[#DDE4F0] divide-y divide-[#DDE4F0]">
          {rows.map((r) => (
            <div key={r.key} className="flex items-center justify-between p-5">
              <span className="text-sm font-bold text-[#0C1A3A]">{r.label}</span>
              <button
                type="button"
                role="switch"
                aria-checked={settings[r.key]}
                onClick={() => toggle(r.key)}
                className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer ${
                  settings[r.key] ? 'bg-[#014BAA]' : 'bg-slate-300'
                }`}
              >
                <span className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${settings[r.key] ? 'translate-x-5' : 'translate-x-0'}`} />
              </button>
            </div>
          ))}
        </div>
      </div>
    </TravelerShell>
  );
}

export function SecurityPage() {
  const { showToast } = useApp();
  return (
    <TravelerShell pageTitle="Security & Privacy">
      <div className="max-w-xl space-y-5">
        <BackToProfile />
        <div className="rounded-3xl bg-white border border-[#DDE4F0] p-6 space-y-4">
          <div className="flex items-center gap-2 text-[#0F7855] font-bold text-sm">
            <ShieldCheck className="w-5 h-5" aria-hidden="true" />
            NDPA Compliant Local Session & Encryption
          </div>
          <p className="text-xs text-[#4B5B7C]">
            Emergency SOS pings are shared strictly with listed emergency contacts during active journeys.
          </p>
          <button
            type="button"
            onClick={() => showToast('Two-factor SMS verification active for your account')}
            className="px-4 py-2.5 rounded-xl bg-[#082052] text-white text-xs font-bold cursor-pointer"
          >
            Verify 2FA status
          </button>
        </div>
      </div>
    </TravelerShell>
  );
}

export function HelpPage() {
  return (
    <TravelerShell pageTitle="Help & Emergency Support">
      <div className="max-w-2xl space-y-5">
        <BackToProfile />
        <div className="grid sm:grid-cols-2 gap-4">
          <a href="tel:122" className="rounded-2xl bg-red-50 border border-red-200 p-5 flex items-center gap-3">
            <PhoneCall className="w-6 h-6 text-[#B3261E]" aria-hidden="true" />
            <div>
              <p className="text-sm font-extrabold text-[#B3261E]">FRSC Highway Patrol · 122</p>
              <p className="text-xs text-[#4B5B7C]">Direct highway emergency toll-free line</p>
            </div>
          </a>
          <a href="tel:112" className="rounded-2xl bg-amber-50 border border-amber-200 p-5 flex items-center gap-3">
            <PhoneCall className="w-6 h-6 text-[#8A4E05]" aria-hidden="true" />
            <div>
              <p className="text-sm font-extrabold text-[#8A4E05]">National Emergency · 112</p>
              <p className="text-xs text-[#4B5B7C]">24/7 response dispatch across Nigeria</p>
            </div>
          </a>
        </div>
      </div>
    </TravelerShell>
  );
}

export function AboutPage() {
  return (
    <TravelerShell pageTitle="About TravelSense">
      <div className="max-w-xl space-y-5">
        <BackToProfile />
        <div className="rounded-3xl bg-white border border-[#DDE4F0] p-6 space-y-3">
          <h2 className="text-xl font-extrabold text-[#0C1A3A]">TravelSense Traveler Web v1.0</h2>
          <p className="text-sm text-[#4B5B7C]">
            Built for safer, better-timed intercity road travel across Nigerian highway corridors.
          </p>
          <p className="text-xs font-semibold text-[#014BAA]">
            Live highway routing, real-time weather forecasts, and verified intercity coach dispatch across Nigeria.
          </p>
        </div>
      </div>
    </TravelerShell>
  );
}
