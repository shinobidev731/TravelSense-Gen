import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Bus,
  TicketCheck,
  Wallet,
  TrendingUp,
  Plus,
  Search,
  CheckCircle2,
  Navigation,
  ShieldCheck,
  Lock,
  AlertCircle,
  ArrowRight,
  UserCheck,
} from 'lucide-react';
import { useProvider } from '../context/ProviderContext';
import { ProviderShell } from '../components/ProviderShell';
import { NIGERIAN_CITIES, NIGERIAN_STATES } from '../data/mockData';

export function ProviderOverviewPage() {
  const { schedules, bookings, fleet, settlements } = useProvider();
  const totalSeatsBooked = schedules.reduce((acc, s) => acc + (s.bookedSeats || 0), 0);
  const totalSeatsCap = schedules.reduce((acc, s) => acc + (s.totalSeats || 0), 0);
  const loadFactor =
    totalSeatsCap > 0 ? Math.round((totalSeatsBooked / totalSeatsCap) * 100) : 0;

  return (
    <ProviderShell title="Overview">
      <div className="space-y-6">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Registered Fleet', val: fleet.length, sub: 'Active vehicles ready', icon: Bus, color: 'text-[#014BAA]' },
            { label: 'Seat Load Factor', val: `${loadFactor}%`, sub: `${totalSeatsBooked} of ${totalSeatsCap} seats booked`, icon: TrendingUp, color: 'text-[#0F7855]' },
            { label: 'Ticket Bookings', val: bookings.length, sub: 'Synced from Travelers', icon: TicketCheck, color: 'text-[#082052]' },
            { label: 'Live Settlement', val: `₦${(settlements[0]?.net || 0).toLocaleString()}`, sub: 'After 7% platform fee', icon: Wallet, color: 'text-[#8A4E05]' },
          ].map((k) => {
            const Icon = k.icon;
            return (
              <div key={k.label} className="rounded-2xl bg-white border border-[#DDE4F0] p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#4B5B7C]">{k.label}</span>
                  <Icon className={`w-5 h-5 ${k.color}`} aria-hidden="true" />
                </div>
                <p className="text-2xl font-extrabold text-[#0C1A3A]">{k.val}</p>
                <p className="text-xs text-[#4B5B7C]">{k.sub}</p>
              </div>
            );
          })}
        </div>

        {/* Dispatched Buses Table */}
        <div className="rounded-3xl bg-white border border-[#DDE4F0] overflow-hidden">
          <div className="px-6 py-4 border-b border-[#DDE4F0] flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold text-[#0C1A3A]">Active Bus Dispatches ({schedules.length})</h2>
              <p className="text-xs text-[#4B5B7C]">Dispatched vehicles and seat bookings visible to Travelers and Admin.</p>
            </div>
            <div className="flex gap-2">
              <Link
                to="/fleet"
                className="px-4 py-2 rounded-xl border border-[#DDE4F0] text-xs font-bold text-[#0C1A3A] hover:bg-[#F5F7FB]"
              >
                Register Fleet
              </Link>
              <Link
                to="/schedules"
                className="px-4 py-2 rounded-xl bg-[#014BAA] text-white text-xs font-bold hover:bg-[#0029FF]"
              >
                Dispatch Bus →
              </Link>
            </div>
          </div>

          {schedules.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <p className="text-base font-extrabold text-[#0C1A3A]">No buses dispatched yet</p>
              <p className="text-xs text-[#4B5B7C] max-w-md mx-auto">
                Register a vehicle in Fleet Management first (plate number, brand, terminal, state, driver), then dispatch it here.
              </p>
              <Link
                to="/fleet"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#082052] text-white text-xs font-bold"
              >
                Go to Fleet Registration <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ) : (
            <div className="ts-table-wrapper p-4 sm:p-0" tabIndex="0" role="region" aria-label="Dispatched buses">
              <table className="ts-table ts-table-responsive text-left text-xs">
                <thead className="bg-[#F5F7FB] text-[#4B5B7C] font-bold uppercase tracking-wider border-b border-[#DDE4F0]">
                  <tr>
                    <th className="px-6 py-3.5">Route</th>
                    <th className="px-4 py-3.5">Plate / Brand</th>
                    <th className="px-4 py-3.5">Assigned Driver</th>
                    <th className="px-4 py-3.5">Seat Load</th>
                    <th className="px-4 py-3.5">Fare</th>
                    <th className="px-6 py-3.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DDE4F0]">
                  {schedules.map((s) => {
                    const pct = Math.round(((s.bookedSeats || 0) / Math.max(1, s.totalSeats)) * 100);
                    return (
                      <tr key={s.id} className="hover:bg-[#F5F7FB]/60">
                        <td data-label="Route" className="px-6 py-4 font-bold text-[#0C1A3A]">
                          {s.route}
                          <span className="block text-[11px] font-normal text-[#4B5B7C]">
                            {s.date} · {s.departureTime}
                          </span>
                        </td>
                        <td data-label="Vehicle" className="px-4 py-4">
                          <strong className="text-[#082052] font-mono">{s.plateNumber}</strong>
                          <span className="block text-[11px] text-[#4B5B7C]">{s.brandName}</span>
                        </td>
                        <td data-label="Driver" className="px-4 py-4">
                          <span className="font-semibold text-[#0C1A3A]">{s.driverName}</span>
                          <span className="block text-[11px] text-[#4B5B7C]">{s.driverPhone}</span>
                        </td>
                        <td data-label="Load" className="px-4 py-4">
                          <div className="flex items-center gap-2">
                            <div className="w-20 h-2 rounded-full bg-[#F5F7FB] border border-[#DDE4F0] overflow-hidden">
                              <div className="h-full bg-[#014BAA]" style={{ width: `${pct}%` }} />
                            </div>
                            <span className="font-bold">{s.bookedSeats || 0}/{s.totalSeats}</span>
                          </div>
                        </td>
                        <td data-label="Fare" className="px-4 py-4 font-bold text-[#082052]">
                          ₦{Number(s.fare).toLocaleString()}
                        </td>
                        <td data-label="Status" className="px-6 py-4">
                          <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#EBF2FF] text-[#014BAA]">
                            {s.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </ProviderShell>
  );
}

export function ProviderFleetPage() {
  const { operator, fleet, registerVehicle, toggleVehicleStatus } = useProvider();
  const navigate = useNavigate();

  const [plateNumber, setPlateNumber] = useState('');
  const [brandName, setBrandName] = useState('');
  const [terminal, setTerminal] = useState(operator.hub || '');
  const [state, setState] = useState(operator.state || 'Lagos');
  const [totalSeats, setTotalSeats] = useState(14);
  const [driverName, setDriverName] = useState('');
  const [driverPhone, setDriverPhone] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await registerVehicle({
        plateNumber,
        brandName,
        terminal,
        state,
        totalSeats,
        driverName,
        driverPhone,
      });
      setPlateNumber('');
      setBrandName('');
      setDriverName('');
      setDriverPhone('');
    } catch (err) {
      setError(err.message || 'Could not register vehicle');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ProviderShell title="Fleet Registration & Terminals">
      <div className="space-y-6">
        {/* Fleet Registration Form */}
        <form onSubmit={handleRegister} className="rounded-3xl bg-white border border-[#DDE4F0] p-6 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-extrabold text-[#0C1A3A]">Register Bus / Vehicle to Fleet</h2>
              <p className="text-xs text-[#4B5B7C]">
                Registered plate numbers are permanently locked when dispatching trips.
              </p>
            </div>
            <span className="text-xs font-bold text-[#014BAA] bg-[#EBF2FF] px-3 py-1 rounded-full">
              {fleet.length} Registered
            </span>
          </div>

          {error && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-[#B3261E] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {error}
            </div>
          )}

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label htmlFor="flt-plate" className="block text-xs font-bold mb-1">
                Vehicle Plate Number *
              </label>
              <input
                id="flt-plate"
                type="text"
                required
                placeholder="e.g. LSR-442XA"
                value={plateNumber}
                onChange={(e) => setPlateNumber(e.target.value.toUpperCase())}
                className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2.5 text-sm font-mono uppercase"
              />
            </div>

            <div>
              <label htmlFor="flt-brand" className="block text-xs font-bold mb-1">
                Vehicle Brand Name *
              </label>
              <input
                id="flt-brand"
                type="text"
                required
                placeholder="e.g. Toyota Hiace Jet Mover"
                value={brandName}
                onChange={(e) => setBrandName(e.target.value)}
                className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="flt-seats" className="block text-xs font-bold mb-1">
                Seat Capacity
              </label>
              <input
                id="flt-seats"
                type="number"
                min="4"
                max="60"
                required
                value={totalSeats}
                onChange={(e) => setTotalSeats(e.target.value)}
                className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="flt-terminal" className="block text-xs font-bold mb-1">
                Bus Terminal *
              </label>
              <input
                id="flt-terminal"
                type="text"
                required
                placeholder="e.g. Jibowu Terminal"
                value={terminal}
                onChange={(e) => setTerminal(e.target.value)}
                className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="flt-state" className="block text-xs font-bold mb-1">
                State *
              </label>
              <select
                id="flt-state"
                value={state}
                onChange={(e) => setState(e.target.value)}
                className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2.5 text-sm bg-white"
              >
                {NIGERIAN_STATES.map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="flt-drv-name" className="block text-xs font-bold mb-1">
                Assigned Driver Name *
              </label>
              <input
                id="flt-drv-name"
                type="text"
                required
                placeholder="e.g. Musa Ibrahim"
                value={driverName}
                onChange={(e) => setDriverName(e.target.value)}
                className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="flt-drv-phone" className="block text-xs font-bold mb-1">
                Driver Phone Number *
              </label>
              <input
                id="flt-drv-phone"
                type="tel"
                required
                placeholder="e.g. +234 803 111 2233"
                value={driverPhone}
                onChange={(e) => setDriverPhone(e.target.value)}
                className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#014BAA] text-white text-sm font-bold hover:bg-[#0029FF] cursor-pointer disabled:opacity-60"
            >
              <Plus className="w-4 h-4" />
              {submitting ? 'Registering...' : 'Register Vehicle to Fleet'}
            </button>
          </div>
        </form>

        {/* Registered Fleet Cards */}
        {fleet.length === 0 ? (
          <div className="rounded-3xl bg-white border border-dashed border-[#DDE4F0] p-10 text-center space-y-2">
            <p className="text-base font-extrabold text-[#0C1A3A]">No fleet vehicles registered yet</p>
            <p className="text-xs text-[#4B5B7C]">Submit the registration form above to add your first vehicle.</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {fleet.map((v) => (
              <div key={v.id} className="rounded-2xl bg-white border border-[#DDE4F0] overflow-hidden flex flex-col justify-between">
                <div>
                  <img
                    src={v.image || '/images/fleet/executive-coach.jpg'}
                    alt={`${v.brandName} (${v.plateNumber})`}
                    className="h-40 w-full object-cover"
                  />
                  <div className="p-5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-sm font-extrabold text-[#082052] bg-[#EBF2FF] px-2.5 py-0.5 rounded-lg">
                        {v.plateNumber}
                      </span>
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${v.status === 'Active' ? 'bg-emerald-50 text-[#0F7855]' : 'bg-amber-50 text-[#8A4E05]'}`}>
                        {v.status}
                      </span>
                    </div>
                    <h3 className="text-base font-extrabold text-[#0C1A3A]">{v.brandName}</h3>
                    <p className="text-xs text-[#4B5B7C]">
                      Terminal: <strong className="text-[#0C1A3A]">{v.terminal}</strong> ({v.state})
                    </p>
                    <p className="text-xs text-[#4B5B7C]">
                      Default Driver: <strong className="text-[#0C1A3A]">{v.driverName}</strong> · {v.driverPhone}
                    </p>
                    <p className="text-xs text-[#4B5B7C]">Capacity: {v.totalSeats} seats</p>
                  </div>
                </div>
                <div className="px-5 pb-5 pt-3 border-t border-[#DDE4F0] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => toggleVehicleStatus(v.id)}
                    className="text-xs font-bold text-[#4B5B7C] hover:text-[#0C1A3A] cursor-pointer"
                  >
                    {v.status === 'Active' ? 'Mark Maintenance' : 'Set Active'}
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate(`/schedules?fleetId=${v.id}`)}
                    className="px-3.5 py-2 rounded-xl bg-[#082052] text-white text-xs font-bold hover:bg-[#014BAA] cursor-pointer"
                  >
                    Dispatch bus →
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </ProviderShell>
  );
}

export function ProviderSchedulesPage() {
  const { fleet, schedules, dispatchBus, updateSchedule, showToast } = useProvider();
  const [searchParams] = useSearchParams();
  const preselectedFleetId = searchParams.get('fleetId') || '';

  const [selectedFleetId, setSelectedFleetId] = useState(
    () => preselectedFleetId || fleet[0]?.id || ''
  );

  const activeVehicle =
    fleet.find((f) => f.id === selectedFleetId) || fleet[0] || null;

  // Track driver edits separately per fleet vehicle selection so switching vehicles resets default driver
  const [driverDrafts, setDriverDrafts] = useState({});
  const currentDriverName =
    driverDrafts[activeVehicle?.id]?.driverName ?? activeVehicle?.driverName ?? '';
  const currentDriverPhone =
    driverDrafts[activeVehicle?.id]?.driverPhone ?? activeVehicle?.driverPhone ?? '';

  const [origin, setOrigin] = useState('Lagos');
  const [destination, setDestination] = useState('Ibadan');
  const [date, setDate] = useState('2026-06-15');
  const [departureTime, setDepartureTime] = useState('07:00 AM');
  const [terminalBay, setTerminalBay] = useState('Bay 1');
  const [fare, setFare] = useState(7500);
  const [error, setError] = useState('');

  // Relief driver reassignment modal/inline state for already-dispatched buses
  const [editingScheduleId, setEditingScheduleId] = useState('');
  const [editDriverName, setEditDriverName] = useState('');
  const [editDriverPhone, setEditDriverPhone] = useState('');

  const handleDispatch = async (e) => {
    e.preventDefault();
    if (!activeVehicle) return;
    setError('');
    try {
      await dispatchBus({
        fleetId: activeVehicle.id,
        driverName: currentDriverName,
        driverPhone: currentDriverPhone,
        origin,
        destination,
        date,
        departureTime,
        terminalBay,
        fare,
      });
    } catch (err) {
      setError(err.message || 'Dispatch failed');
    }
  };

  return (
    <ProviderShell title="Dispatch Bus & Schedules">
      <div className="space-y-6">
        {fleet.length === 0 ? (
          <div className="rounded-3xl bg-white border border-[#DDE4F0] p-10 text-center space-y-3">
            <Bus className="w-10 h-10 text-[#014BAA] mx-auto" />
            <h2 className="text-lg font-extrabold text-[#0C1A3A]">Register a fleet vehicle before dispatching</h2>
            <p className="text-xs text-[#4B5B7C] max-w-md mx-auto">
              A bus must be registered in Fleet first so its vehicle plate number, brand, terminal, and state lock cleanly during dispatch.
            </p>
            <Link
              to="/fleet"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#014BAA] text-white text-xs font-bold"
            >
              Register Fleet Vehicle →
            </Link>
          </div>
        ) : (
          <form onSubmit={handleDispatch} className="rounded-3xl bg-white border border-[#DDE4F0] p-6 sm:p-7 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-extrabold text-[#0C1A3A]">Dispatch Registered Bus</h2>
                <p className="text-xs text-[#4B5B7C]">
                  Select a registered vehicle. Its plate number is locked from fleet records; only driver name &amp; phone are editable for assignment.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-3 py-1 text-[11px] font-bold text-[#8A4E05]">
                <Lock className="w-3.5 h-3.5" /> Plate Locked on Dispatch
              </span>
            </div>

            {error && (
              <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-[#B3261E]">
                {error}
              </div>
            )}

            {/* Fleet Selection + Locked Vehicle Plate */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 p-4 rounded-2xl bg-[#F5F7FB] border border-[#DDE4F0]">
              <div className="sm:col-span-2">
                <label htmlFor="disp-vehicle" className="block text-xs font-bold text-[#0C1A3A] mb-1">
                  Select Registered Vehicle
                </label>
                <select
                  id="disp-vehicle"
                  value={activeVehicle?.id || ''}
                  onChange={(e) => setSelectedFleetId(e.target.value)}
                  className="w-full rounded-xl border border-[#DDE4F0] bg-white px-3.5 py-2.5 text-sm font-semibold"
                >
                  {fleet.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.plateNumber} — {v.brandName} ({v.terminal}, {v.state})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="disp-plate-locked" className="block text-xs font-bold text-[#0C1A3A] mb-1">
                  Vehicle Plate Number (Locked)
                </label>
                <div className="relative">
                  <input
                    id="disp-plate-locked"
                    type="text"
                    readOnly
                    disabled
                    value={activeVehicle?.plateNumber || ''}
                    aria-label="Locked vehicle plate number"
                    className="w-full rounded-xl border border-[#DDE4F0] bg-slate-200/75 text-[#082052] font-mono font-extrabold px-3.5 py-2.5 pr-9 text-sm cursor-not-allowed"
                  />
                  <Lock className="w-4 h-4 text-[#4B5B7C] absolute right-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                </div>
              </div>

              <div>
                <span className="block text-xs font-bold text-[#4B5B7C] mb-1">Terminal &amp; Brand (Fixed)</span>
                <div className="rounded-xl border border-[#DDE4F0] bg-white/70 px-3 py-2 text-xs text-[#4B5B7C]">
                  <strong className="text-[#0C1A3A] block truncate">{activeVehicle?.brandName}</strong>
                  <span>{activeVehicle?.terminal}, {activeVehicle?.state}</span>
                </div>
              </div>
            </div>

            {/* Editable Driver Fields (ONLY driver identity fields change on vehicle) */}
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="disp-drv-name" className="block text-xs font-bold text-[#0C1A3A] mb-1">
                  Driver&apos;s Name (Editable) *
                </label>
                <input
                  id="disp-drv-name"
                  type="text"
                  required
                  value={currentDriverName}
                  onChange={(e) =>
                    setDriverDrafts((prev) => ({
                      ...prev,
                      [activeVehicle.id]: {
                        driverName: e.target.value,
                        driverPhone: currentDriverPhone,
                      },
                    }))
                  }
                  className="w-full rounded-xl border border-[#014BAA]/40 bg-white px-3.5 py-2.5 text-sm font-semibold"
                />
              </div>

              <div>
                <label htmlFor="disp-drv-phone" className="block text-xs font-bold text-[#0C1A3A] mb-1">
                  Driver&apos;s Phone Number (Editable) *
                </label>
                <input
                  id="disp-drv-phone"
                  type="tel"
                  required
                  value={currentDriverPhone}
                  onChange={(e) =>
                    setDriverDrafts((prev) => ({
                      ...prev,
                      [activeVehicle.id]: {
                        driverName: currentDriverName,
                        driverPhone: e.target.value,
                      },
                    }))
                  }
                  className="w-full rounded-xl border border-[#014BAA]/40 bg-white px-3.5 py-2.5 text-sm font-semibold"
                />
              </div>
            </div>

            {/* Route & Timing */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div>
                <label htmlFor="disp-orig" className="block text-xs font-bold mb-1">Origin City</label>
                <select id="disp-orig" value={origin} onChange={(e) => setOrigin(e.target.value)} className="w-full rounded-xl border border-[#DDE4F0] px-3 py-2 text-xs bg-white font-semibold">
                  {NIGERIAN_CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="disp-dest" className="block text-xs font-bold mb-1">Destination</label>
                <select id="disp-dest" value={destination} onChange={(e) => setDestination(e.target.value)} className="w-full rounded-xl border border-[#DDE4F0] px-3 py-2 text-xs bg-white font-semibold">
                  {NIGERIAN_CITIES.filter((c) => c !== origin).map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="disp-date" className="block text-xs font-bold mb-1">Departure Date</label>
                <input id="disp-date" type="date" required value={date} onChange={(e) => setDate(e.target.value)} className="w-full rounded-xl border border-[#DDE4F0] px-3 py-2 text-xs font-semibold" />
              </div>
              <div>
                <label htmlFor="disp-time" className="block text-xs font-bold mb-1">Departure Time</label>
                <input id="disp-time" type="text" required value={departureTime} onChange={(e) => setDepartureTime(e.target.value)} className="w-full rounded-xl border border-[#DDE4F0] px-3 py-2 text-xs font-semibold" />
              </div>
              <div>
                <label htmlFor="disp-fare" className="block text-xs font-bold mb-1">Seat Fare (₦)</label>
                <input id="disp-fare" type="number" required min="1000" step="500" value={fare} onChange={(e) => setFare(e.target.value)} className="w-full rounded-xl border border-[#DDE4F0] px-3 py-2 text-xs font-semibold" />
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div className="w-40">
                <label htmlFor="disp-bay" className="block text-xs font-bold mb-1">Loading Bay</label>
                <input id="disp-bay" type="text" value={terminalBay} onChange={(e) => setTerminalBay(e.target.value)} className="w-full rounded-xl border border-[#DDE4F0] px-3 py-2 text-xs" />
              </div>
              <button
                type="submit"
                className="px-6 py-3 rounded-xl bg-[#014BAA] text-white text-sm font-bold hover:bg-[#0029FF] cursor-pointer"
              >
                Confirm &amp; Dispatch Bus
              </button>
            </div>
          </form>
        )}

        {/* Active Dispatches List (with Driver-only Reassignment & Locked Plate) */}
        <div className="grid md:grid-cols-2 gap-4">
          {schedules.map((s) => {
            const isEditingDriver = editingScheduleId === s.id;
            return (
              <div key={s.id} className="rounded-2xl bg-white border border-[#DDE4F0] p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-extrabold text-[#082052] bg-[#EBF2FF] px-2.5 py-1 rounded-lg inline-flex items-center gap-1">
                    <Lock className="w-3 h-3" /> {s.plateNumber}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-[#0F7855] text-[11px] font-bold">
                    {s.status}
                  </span>
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-[#0C1A3A]">{s.route}</h3>
                  <p className="text-xs text-[#4B5B7C]">
                    {s.brandName} · {s.date} at {s.departureTime} · {s.terminalBay} · ₦{Number(s.fare).toLocaleString()}
                  </p>
                </div>

                {isEditingDriver ? (
                  <div className="rounded-xl bg-[#F5F7FB] border border-[#DDE4F0] p-3 space-y-2">
                    <p className="text-[11px] font-bold text-[#082052]">
                      Update Driver Only (Plate {s.plateNumber} remains locked)
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={editDriverName}
                        onChange={(e) => setEditDriverName(e.target.value)}
                        placeholder="Driver Name"
                        className="rounded-lg border border-[#DDE4F0] bg-white px-2.5 py-1.5 text-xs"
                      />
                      <input
                        type="tel"
                        value={editDriverPhone}
                        onChange={(e) => setEditDriverPhone(e.target.value)}
                        placeholder="Driver Phone"
                        className="rounded-lg border border-[#DDE4F0] bg-white px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingScheduleId('')}
                        className="px-3 py-1 rounded-lg border border-[#DDE4F0] text-xs font-bold cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await updateSchedule(s.id, {
                            driverName: editDriverName,
                            driverPhone: editDriverPhone,
                          });
                          setEditingScheduleId('');
                          showToast(`Updated driver for locked plate ${s.plateNumber}`);
                        }}
                        className="px-3 py-1 rounded-lg bg-[#014BAA] text-white text-xs font-bold cursor-pointer"
                      >
                        Save Driver
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#DDE4F0] text-xs">
                    <span className="inline-flex items-center gap-1.5 text-[#0C1A3A] font-semibold">
                      <UserCheck className="w-3.5 h-3.5 text-[#014BAA]" />
                      {s.driverName} ({s.driverPhone})
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingScheduleId(s.id);
                          setEditDriverName(s.driverName);
                          setEditDriverPhone(s.driverPhone);
                        }}
                        className="px-3 py-1.5 rounded-lg border border-[#DDE4F0] font-bold text-[#014BAA] hover:bg-[#EBF2FF] cursor-pointer"
                      >
                        Edit Driver
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const next = s.status === 'Boarding' ? 'Departed' : 'Boarding';
                          await updateSchedule(s.id, { status: next });
                          showToast(`${s.plateNumber} marked ${next}`);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#082052] text-white font-bold cursor-pointer"
                      >
                        {s.status === 'Boarding' ? 'Depart' : 'Reopen Boarding'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </ProviderShell>
  );
}

export function ProviderAvailabilityPage() {
  const { schedules, updateSchedule, showToast } = useProvider();
  return (
    <ProviderShell title="Seat Availability & Inventory">
      {schedules.length === 0 ? (
        <div className="rounded-3xl bg-white border border-[#DDE4F0] p-10 text-center text-sm text-[#4B5B7C]">
          Dispatch a bus first to manage live seat availability.
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {schedules.map((s) => (
            <div key={s.id} className="rounded-2xl bg-white border border-[#DDE4F0] p-5 space-y-4">
              <div>
                <span className="font-mono text-xs font-extrabold text-[#014BAA]">{s.plateNumber}</span>
                <h2 className="text-base font-extrabold text-[#0C1A3A]">{s.route}</h2>
                <p className="text-xs text-[#4B5B7C]">
                  {s.departureTime} · {s.bookedSeats || 0} of {s.totalSeats} seats occupied
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={async () => {
                    if ((s.bookedSeats || 0) > 0) {
                      await updateSchedule(s.id, { bookedSeats: s.bookedSeats - 1 });
                      showToast('Released 1 seat to traveler inventory');
                    }
                  }}
                  className="px-3.5 py-2 rounded-xl border border-[#DDE4F0] text-xs font-bold cursor-pointer"
                >
                  - Release seat
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if ((s.bookedSeats || 0) < s.totalSeats) {
                      await updateSchedule(s.id, { bookedSeats: (s.bookedSeats || 0) + 1 });
                      showToast('Blocked 1 seat for terminal counter');
                    }
                  }}
                  className="px-3.5 py-2 rounded-xl bg-[#014BAA] text-white text-xs font-bold cursor-pointer"
                >
                  + Hold counter seat
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </ProviderShell>
  );
}

export function ProviderPricingPage() {
  const { schedules, updateSchedule, showToast } = useProvider();
  return (
    <ProviderShell title="Dynamic Corridor Fares">
      <div className="rounded-3xl bg-white border border-[#DDE4F0] p-6 space-y-4">
        <p className="text-xs text-[#4B5B7C]">Fare updates sync immediately to Travelers searching for coaches.</p>
        {schedules.length === 0 ? (
          <p className="text-sm text-[#4B5B7C]">No dispatched buses to price yet.</p>
        ) : (
          <div className="divide-y divide-[#DDE4F0]">
            {schedules.map((s) => (
              <div key={s.id} className="py-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-extrabold text-[#0C1A3A]">{s.route}</h3>
                  <p className="text-xs text-[#4B5B7C]">{s.plateNumber} · {s.departureTime}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-extrabold text-[#082052]">₦{Number(s.fare).toLocaleString()}</span>
                  <button
                    type="button"
                    onClick={async () => {
                      await updateSchedule(s.id, { fare: Number(s.fare) + 500 });
                      showToast('Increased fare +₦500');
                    }}
                    className="px-3 py-1.5 rounded-lg border border-[#DDE4F0] text-xs font-bold cursor-pointer"
                  >
                    +₦500
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await updateSchedule(s.id, { fare: Math.max(1500, Number(s.fare) - 500) });
                      showToast('Reduced fare -₦500');
                    }}
                    className="px-3 py-1.5 rounded-lg border border-[#DDE4F0] text-xs font-bold cursor-pointer"
                  >
                    -₦500
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </ProviderShell>
  );
}

export function ProviderBookingsPage() {
  const { bookings, boardPassenger } = useProvider();
  const [query, setQuery] = useState('');
  const filtered = bookings.filter(
    (b) =>
      b.ticketCode?.toLowerCase().includes(query.toLowerCase()) ||
      b.passengerName?.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <ProviderShell title="Bookings & Ticket Boarding">
      <div className="space-y-5">
        <div className="relative max-w-sm">
          <Search className="w-4 h-4 text-[#4B5B7C] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            placeholder="Verify ticket code or passenger name..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full rounded-xl border border-[#DDE4F0] bg-white pl-10 pr-4 py-2.5 text-sm"
          />
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-3xl bg-white border border-[#DDE4F0] p-10 text-center text-sm text-[#4B5B7C]">
            No passenger bookings yet. When a Traveler books one of your dispatched coaches, their ticket appears here live.
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((b) => (
              <div key={b.id} className="rounded-2xl bg-white border border-[#DDE4F0] p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-extrabold text-[#014BAA]">{b.ticketCode}</span>
                    <span className="px-2 py-0.5 rounded-full bg-[#F5F7FB] border border-[#DDE4F0] text-[11px] font-bold">
                      {b.status}
                    </span>
                  </div>
                  <p className="text-base font-extrabold text-[#0C1A3A] mt-1">
                    {b.passengerName} · Seat {b.seat} · Plate {b.plateNumber}
                  </p>
                  <p className="text-xs text-[#4B5B7C]">
                    {b.route} · {b.passengerPhone} · {b.receiptNumber ? `${b.receiptNumber} (${b.paymentSummary})` : `₦${Number(b.fare).toLocaleString()}`}
                  </p>
                </div>
                {b.status === 'Confirmed' && (
                  <button
                    type="button"
                    onClick={() => boardPassenger(b.id)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0F7855] text-white text-xs font-bold cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Verify &amp; Board
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </ProviderShell>
  );
}

export function ProviderCancellationsPage() {
  const { bookings, refundBooking } = useProvider();
  const cancelled = bookings.filter((b) => b.status === 'Cancelled' || b.status === 'Refunded');
  return (
    <ProviderShell title="Cancellations & Refunds">
      {cancelled.length === 0 ? (
        <div className="rounded-3xl bg-white border border-[#DDE4F0] p-10 text-center text-sm text-[#4B5B7C]">
          No cancelled bookings recorded.
        </div>
      ) : (
        <div className="space-y-3">
          {cancelled.map((b) => (
            <div key={b.id} className="rounded-2xl bg-white border border-[#DDE4F0] p-5 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-extrabold text-[#0C1A3A]">{b.ticketCode} · {b.passengerName}</p>
                <p className="text-xs text-[#4B5B7C]">{b.route} · ₦{Number(b.fare).toLocaleString()}</p>
              </div>
              {b.status === 'Cancelled' ? (
                <button
                  type="button"
                  onClick={() => refundBooking(b.id)}
                  className="px-4 py-2 rounded-xl bg-[#082052] text-white text-xs font-bold cursor-pointer"
                >
                  Approve refund
                </button>
              ) : (
                <span className="text-xs font-bold text-[#0F7855]">Refund settled</span>
              )}
            </div>
          ))}
        </div>
      )}
    </ProviderShell>
  );
}

export function ProviderSettlementsPage() {
  const { settlements } = useProvider();
  return (
    <ProviderShell title="Settlements & Payouts">
      {settlements.length === 0 ? (
        <div className="rounded-3xl bg-white border border-[#DDE4F0] p-10 text-center text-sm text-[#4B5B7C]">
          Settlement balances update live as travelers purchase tickets on your dispatched coaches.
        </div>
      ) : (
        <div className="space-y-4">
          {settlements.map((s) => (
            <div key={s.id} className="rounded-2xl bg-white border border-[#DDE4F0] p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-sm font-extrabold text-[#0C1A3A]">{s.period}</p>
                <p className="text-xs text-[#4B5B7C]">Gross ₦{s.gross.toLocaleString()} · Platform fee ₦{s.commission.toLocaleString()} · {s.bank}</p>
              </div>
              <div className="text-right">
                <p className="text-lg font-extrabold text-[#0F7855]">₦{s.net.toLocaleString()}</p>
                <span className="text-[11px] font-bold text-[#014BAA]">{s.status}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </ProviderShell>
  );
}

export function ProviderPerformancePage() {
  const { schedules, bookings } = useProvider();
  return (
    <ProviderShell title="Corridor Performance">
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-white border border-[#DDE4F0] p-6 space-y-2">
          <p className="text-xs font-bold text-[#4B5B7C]">Total Dispatches</p>
          <p className="text-3xl font-extrabold text-[#082052]">{schedules.length}</p>
        </div>
        <div className="rounded-2xl bg-white border border-[#DDE4F0] p-6 space-y-2">
          <p className="text-xs font-bold text-[#4B5B7C]">Confirmed Boardings</p>
          <p className="text-3xl font-extrabold text-[#0F7855]">
            {bookings.filter((b) => b.status === 'Boarded').length}
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-[#DDE4F0] p-6 space-y-2">
          <p className="text-xs font-bold text-[#4B5B7C]">Active Bookings</p>
          <p className="text-3xl font-extrabold text-[#014BAA]">{bookings.length}</p>
        </div>
      </div>
    </ProviderShell>
  );
}

export function ProviderSupportPage() {
  const { showToast } = useProvider();
  const [msg, setMsg] = useState('');
  return (
    <ProviderShell title="Operator Support Desk">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          showToast('Dispatch ticket logged with TravelSense Partner Ops');
          setMsg('');
        }}
        className="max-w-xl rounded-3xl bg-white border border-[#DDE4F0] p-6 space-y-4"
      >
        <h2 className="text-lg font-extrabold text-[#0C1A3A]">Contact Partner Operations</h2>
        <textarea
          required
          rows={4}
          placeholder="Describe terminal manifest sync, bay assignment, or payout inquiry..."
          value={msg}
          onChange={(e) => setMsg(e.target.value)}
          className="w-full rounded-xl border border-[#DDE4F0] p-3.5 text-sm"
        />
        <button type="submit" className="px-5 py-2.5 rounded-xl bg-[#014BAA] text-white text-xs font-bold cursor-pointer">
          Send priority ticket
        </button>
      </form>
    </ProviderShell>
  );
}

export function ProviderAuthPage({ mode = 'login' }) {
  const { login, registerOperator } = useProvider();
  const navigate = useNavigate();

  const [companyName, setCompanyName] = useState('');
  const [managerName, setManagerName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [hub, setHub] = useState('');
  const [state, setState] = useState('Lagos');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'register') {
        await registerOperator({ companyName, managerName, email, phone, hub, state, password });
      } else {
        await login(email, password);
      }
      navigate('/');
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
              {mode === 'register' ? 'Register Bus Operator' : 'Provider Console Login'}
            </h1>
            <p className="text-xs text-[#4B5B7C]">Synced live with TravelSense Admin &amp; Travelers</p>
          </div>
        </div>

        {error && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-[#B3261E] flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === 'register' && (
            <>
              <div>
                <label htmlFor="pv-co" className="block text-xs font-bold mb-1">Operator / Company Name *</label>
                <input id="pv-co" type="text" required placeholder="e.g. Peace Mass Transit" value={companyName} onChange={(e) => setCompanyName(e.target.value)} className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2 text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label htmlFor="pv-mgr" className="block text-xs font-bold mb-1">Manager Name *</label>
                  <input id="pv-mgr" type="text" required placeholder="Babatunde Bakare" value={managerName} onChange={(e) => setManagerName(e.target.value)} className="w-full rounded-xl border border-[#DDE4F0] px-3 py-2 text-sm" />
                </div>
                <div>
                  <label htmlFor="pv-ph" className="block text-xs font-bold mb-1">Phone *</label>
                  <input id="pv-ph" type="tel" required placeholder="+234 80..." value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full rounded-xl border border-[#DDE4F0] px-3 py-2 text-sm" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label htmlFor="pv-hub" className="block text-xs font-bold mb-1">Main Bus Terminal *</label>
                  <input id="pv-hub" type="text" required placeholder="Jibowu Terminal" value={hub} onChange={(e) => setHub(e.target.value)} className="w-full rounded-xl border border-[#DDE4F0] px-3 py-2 text-sm" />
                </div>
                <div>
                  <label htmlFor="pv-state" className="block text-xs font-bold mb-1">State *</label>
                  <select id="pv-state" value={state} onChange={(e) => setState(e.target.value)} className="w-full rounded-xl border border-[#DDE4F0] px-3 py-2 text-sm bg-white">
                    {NIGERIAN_STATES.map((st) => <option key={st} value={st}>{st}</option>)}
                  </select>
                </div>
              </div>
            </>
          )}

          <div>
            <label htmlFor="prov-email" className="block text-xs font-bold mb-1">Operator email *</label>
            <input
              id="prov-email"
              type="email"
              required
              placeholder="dispatch@operator.ng"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label htmlFor="prov-pw" className="block text-xs font-bold mb-1">Password (6+ chars) *</label>
            <input
              id="prov-pw"
              type="password"
              required
              minLength={6}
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
              ? 'Please wait...'
              : mode === 'register'
              ? 'Register Operator & Enter'
              : 'Sign in to Dispatch'}
          </button>
        </form>

        <div className="pt-3 border-t border-[#DDE4F0] flex items-center justify-between text-xs text-[#4B5B7C]">
          <span className="inline-flex items-center gap-1 text-[#0F7855] font-semibold">
            <ShieldCheck className="w-4 h-4" /> Real Auth Active
          </span>
          <Link to={mode === 'register' ? '/login' : '/register'} className="font-bold text-[#014BAA] hover:underline">
            {mode === 'register' ? 'Existing operator? Sign in' : 'Enroll new operator'}
          </Link>
        </div>
      </div>
    </div>
  );
}
