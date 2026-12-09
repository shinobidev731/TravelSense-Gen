import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  X,
  ArrowRight,
  ArrowLeft,
  Clock,
  CloudRain,
  ShieldAlert,
  Wallet,
  Calendar,
  MapPin,
  CheckCircle2,
  GitCompare,
  Bus,
  Car,
  Plus,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { NIGERIAN_CITIES, getCorridorProfile } from '../data/mockData';
import { CorridorMap } from './CorridorMap';
import { Modal } from './Modal';
import { StatusBadge } from './FreshnessBadge';
import { PaymentCheckpoint } from './PaymentCheckpoint';

export function PlanTripDrawer() {
  const {
    user,
    schedules,
    planDrawerState,
    closePlanDrawer,
    addTrip,
    createBooking,
    showToast,
  } = useApp();

  if (!planDrawerState.open) return null;

  return (
    <PlanTripDrawerInner
      key={`${planDrawerState.prefillOrigin}-${planDrawerState.prefillDestination}`}
      user={user}
      schedules={schedules}
      prefillOrigin={planDrawerState.prefillOrigin}
      prefillDestination={planDrawerState.prefillDestination}
      closePlanDrawer={closePlanDrawer}
      addTrip={addTrip}
      createBooking={createBooking}
      showToast={showToast}
    />
  );
}

function PlanTripDrawerInner({
  user,
  schedules,
  prefillOrigin,
  prefillDestination,
  closePlanDrawer,
  addTrip,
  createBooking,
  showToast,
}) {
  const navigate = useNavigate();

  const [step, setStep] = useState(0);
  const [origin, setOrigin] = useState(prefillOrigin || 'Lagos');
  const [destination, setDestination] = useState(prefillDestination || 'Ibadan');
  const [date, setDate] = useState('2026-06-12');
  const [endDate, setEndDate] = useState('2026-06-14');
  const [mode, setMode] = useState('Intercity Coach');
  const [travelers, setTravelers] = useState(1);
  const [selectedRouteId, setSelectedRouteId] = useState('rt-main');
  const [departureTime, setDepartureTime] = useState('06:30 AM');
  const [budgetLimit, setBudgetLimit] = useState(40000);
  const [compareOpen, setCompareOpen] = useState(false);

  // Bus Payment Step 5 state
  const matchingSchedules = schedules.filter(
    (s) =>
      s.origin?.toLowerCase() === origin.toLowerCase() &&
      s.destination?.toLowerCase() === destination.toLowerCase()
  );
  const availableSchedules = matchingSchedules.length > 0 ? matchingSchedules : schedules;
  const [selectedScheduleId, setSelectedScheduleId] = useState(
    () => availableSchedules[0]?.id || ''
  );
  const selectedSchedule =
    availableSchedules.find((s) => s.id === selectedScheduleId) ||
    availableSchedules[0] ||
    null;

  const seatLabels = selectedSchedule
    ? Array.from({ length: selectedSchedule.totalSeats || 14 }, (_, idx) => {
        const row = Math.floor(idx / 2) + 1;
        const col = idx % 2 === 0 ? 'A' : 'B';
        return `${row}${col}`;
      })
    : [];
  const [selectedSeat, setSelectedSeat] = useState('');

  // Private Car Itinerary Step 5 state
  const [carItems, setCarItems] = useState([
    { id: 'car-1', label: 'Fuel top-up, tyre pressure & spare kit check', done: false },
    { id: 'car-2', label: 'Midway rest & refreshment stop at corridor plaza', done: false },
    { id: 'car-3', label: 'Share live departure link with emergency contact', done: false },
  ]);
  const [newCarStop, setNewCarStop] = useState('');

  const STEPS = [
    'Destination',
    'Route',
    'Conditions',
    'Schedule',
    mode === 'Private Car' ? 'Itinerary' : 'Payment',
  ];

  const corridor = getCorridorProfile(origin, destination);
  const chosenRoute =
    corridor.routes.find((r) => r.id === selectedRouteId) || corridor.routes[0];

  const handleSavePrivateOrDraft = async (status) => {
    const created = await addTrip({
      origin,
      destination,
      date,
      endDate,
      departureTime,
      mode,
      routeId: chosenRoute.id,
      routeName: chosenRoute.name,
      travelers,
      status,
      checklist: mode === 'Private Car' ? carItems : undefined,
      budget: {
        limit: Number(budgetLimit) || 40000,
        transport:
          mode === 'Private Car'
            ? 12000
            : corridor.fareRange.min * travelers,
        foodAndStops: 4500 * travelers,
        accommodation: 16000,
        buffer: 3000,
      },
    });
    closePlanDrawer();
    if (created) navigate(`/trips/${created.id}`);
  };

  const handleBusPaymentAndSave = async (paymentPayload) => {
    if (!selectedSchedule) return;
    const created = await addTrip({
      origin,
      destination,
      date: selectedSchedule.date || date,
      endDate,
      departureTime: selectedSchedule.departureTime || departureTime,
      mode: 'Intercity Coach',
      routeId: chosenRoute.id,
      routeName: chosenRoute.name,
      travelers,
      status: 'Planned',
      budget: {
        limit: Number(budgetLimit) || 40000,
        transport: Number(selectedSchedule.fare) * travelers,
        foodAndStops: 4500 * travelers,
        accommodation: 16000,
        buffer: 3000,
      },
    });

    const chosenSeat =
      selectedSeat ||
      seatLabels.find((s) => !(selectedSchedule.occupiedSeats || []).includes(s)) ||
      '1A';

    const createdBooking = await createBooking({
      tripId: created.id,
      scheduleId: selectedSchedule.id,
      seat: chosenSeat,
      passengerName: user.name,
      passengerPhone: user.phone,
      ...paymentPayload,
    });

    closePlanDrawer();
    navigate(`/booking/${created.id}`, {
      state: { justPaid: true, bookingId: createdBooking?.id },
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#082052]/40 backdrop-blur-[2px]"
      role="region"
      aria-label="Plan a trip wizard"
    >
      <div className="w-full max-w-xl bg-white h-full shadow-2xl border-l border-[#DDE4F0] flex flex-col animate-drawer-enter">
        {/* Drawer Header */}
        <div className="px-6 py-4 bg-[#082052] text-white flex items-center justify-between gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-wider font-semibold text-blue-200">
              Step {step + 1} of {STEPS.length} · {STEPS[step]} ({mode === 'Private Car' ? 'Private Car' : 'Bus'})
            </p>
            <h2 className="text-lg font-extrabold">Plan corridor journey</h2>
          </div>
          <button
            type="button"
            onClick={closePlanDrawer}
            aria-label="Close trip planner"
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Stepper Bar */}
        <div className="px-6 pt-3 pb-2 bg-[#F5F7FB] border-b border-[#DDE4F0]">
          <div className="grid grid-cols-5 gap-2">
            {STEPS.map((label, idx) => (
              <button
                key={label}
                type="button"
                onClick={() => idx <= step && setStep(idx)}
                className={`text-left cursor-pointer ${idx <= step ? '' : 'opacity-50'}`}
              >
                <div
                  className={`h-1.5 rounded-full mb-1.5 transition-colors ${
                    idx <= step ? 'bg-[#014BAA]' : 'bg-[#DDE4F0]'
                  }`}
                />
                <span className="text-[10px] font-bold text-[#0C1A3A] block truncate">
                  {label}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Step Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {step === 0 && (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-[#0C1A3A]">Where are you heading?</h3>
                <p className="text-xs text-[#4B5B7C] mt-0.5">
                  Step 5 switches automatically: Bus users check out with a ticket &amp; receipt; Private Car owners get a driving itinerary.
                </p>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="plan-origin" className="block text-xs font-bold text-[#0C1A3A] mb-1.5">
                    Origin City
                  </label>
                  <select
                    id="plan-origin"
                    value={origin}
                    onChange={(e) => setOrigin(e.target.value)}
                    className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2.5 text-sm bg-white"
                  >
                    {NIGERIAN_CITIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="plan-dest" className="block text-xs font-bold text-[#0C1A3A] mb-1.5">
                    Destination City
                  </label>
                  <select
                    id="plan-dest"
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2.5 text-sm bg-white"
                  >
                    {NIGERIAN_CITIES.filter((c) => c !== origin).map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="plan-date" className="block text-xs font-bold text-[#0C1A3A] mb-1.5">
                    Departure Date
                  </label>
                  <input
                    id="plan-date"
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="plan-enddate" className="block text-xs font-bold text-[#0C1A3A] mb-1.5">
                    Return Date
                  </label>
                  <input
                    id="plan-enddate"
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <span className="block text-xs font-bold text-[#0C1A3A] mb-1.5">
                    Transport Mode
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: 'Intercity Coach', label: 'Bus / Coach', icon: Bus },
                      { id: 'Private Car', label: 'Private Car', icon: Car },
                    ].map((m) => {
                      const MIcon = m.icon;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setMode(m.id)}
                          className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                            mode === m.id
                              ? 'bg-[#082052] text-white border-[#082052]'
                              : 'bg-white text-[#4B5B7C] border-[#DDE4F0] hover:bg-[#F5F7FB]'
                          }`}
                        >
                          <MIcon className="w-3.5 h-3.5" aria-hidden="true" />
                          {m.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div>
                  <label htmlFor="plan-pax" className="block text-xs font-bold text-[#0C1A3A] mb-1.5">
                    Travelers
                  </label>
                  <input
                    id="plan-pax"
                    type="number"
                    min="1"
                    max="10"
                    value={travelers}
                    onChange={(e) => setTravelers(Number(e.target.value) || 1)}
                    className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-[#0C1A3A]">Select highway route</h3>
                  <p className="text-xs text-[#4B5B7C]">
                    Compare corridor ETA, resurfacing status, and toll stops.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCompareOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#DDE4F0] bg-[#F5F7FB] text-xs font-bold text-[#014BAA] hover:bg-[#EBF2FF] cursor-pointer"
                >
                  <GitCompare className="w-3.5 h-3.5" aria-hidden="true" />
                  Compare route details
                </button>
              </div>

              <div className="space-y-3">
                {corridor.routes.map((rt) => {
                  const selected = rt.id === chosenRoute.id;
                  return (
                    <button
                      key={rt.id}
                      type="button"
                      onClick={() => setSelectedRouteId(rt.id)}
                      className={`w-full text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                        selected
                          ? 'border-[#014BAA] bg-[#EBF2FF]/50 ring-2 ring-[#014BAA]/15'
                          : 'border-[#DDE4F0] bg-white hover:bg-[#F5F7FB]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-[#0C1A3A]">{rt.name}</p>
                          <p className="text-xs text-[#4B5B7C] mt-1">{rt.summary}</p>
                        </div>
                        {rt.recommended && (
                          <span className="shrink-0 px-2.5 py-0.5 rounded-full bg-emerald-50 text-[#0F7855] border border-emerald-200 text-[11px] font-bold">
                            Recommended
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-4 mt-3 text-xs font-semibold text-[#0C1A3A]">
                        <span>{rt.duration}</span>
                        <span>{rt.distance}</span>
                        <span>Delay risk: {rt.delayRisk}</span>
                        <span>Road: {rt.roadQuality}</span>
                      </div>
                    </button>
                  );
                })}
              </div>

              <CorridorMap corridor={corridor} compact />
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-[#0C1A3A]">
                  Weather & Corridor Conditions
                </h3>
                <p className="text-xs text-[#4B5B7C]">
                  Real-time corridor weather window and safety timing guidance.
                </p>
              </div>

              <div className="rounded-2xl border border-[#DDE4F0] p-4 bg-[#F5F7FB] space-y-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-100 text-[#014BAA] flex items-center justify-center shrink-0">
                    <CloudRain className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#0C1A3A]">Corridor Weather</p>
                    <p className="text-xs text-[#4B5B7C] mt-0.5">{corridor.weatherSummary}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3 pt-3 border-t border-[#DDE4F0]">
                  <div className="w-10 h-10 rounded-xl bg-amber-100 text-[#8A4E05] flex items-center justify-center shrink-0">
                    <ShieldAlert className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold text-[#0C1A3A]">Safety & Roadworks</p>
                      <StatusBadge status={corridor.safetyLevel} />
                    </div>
                    <p className="text-xs text-[#4B5B7C] mt-0.5">{corridor.safetyHeadline}</p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-[#014BAA]/25 bg-[#EBF2FF]/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#014BAA]">
                    Departure Adjustment
                  </p>
                  <p className="text-sm font-bold text-[#0C1A3A] mt-0.5">
                    Current departure: {departureTime}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setDepartureTime((prev) =>
                      prev === corridor.recommendedDeparture
                        ? corridor.delayedDeparture
                        : corridor.recommendedDeparture
                    )
                  }
                  className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#082052] text-white text-xs font-bold hover:bg-[#014BAA] cursor-pointer"
                >
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  {departureTime === corridor.recommendedDeparture
                    ? 'Leave 1 hour later'
                    : 'Use optimal 06:30 AM'}
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-[#0C1A3A]">
                  Timing & Milestone Schedule
                </h3>
                <p className="text-xs text-[#4B5B7C]">
                  Generated corridor timeline based on {departureTime} departure.
                </p>
              </div>

              <div className="space-y-3">
                {[
                  {
                    time: departureTime,
                    label:
                      mode === 'Private Car'
                        ? `${origin} Private Departure Check`
                        : `${origin} Hub Boarding & Manifest Check`,
                    tag: 'Departure',
                  },
                  {
                    time: '+1h 05m',
                    label: 'Midway Safety Corridor Check & Fuel Plaza',
                    tag: 'Checkpoint',
                  },
                  {
                    time: chosenRoute.duration,
                    label: `Expected Daylight Arrival in ${destination}`,
                    tag: 'Arrival',
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center gap-4 p-4 rounded-2xl border border-[#DDE4F0] bg-white"
                  >
                    <div className="w-20 shrink-0 text-xs font-extrabold text-[#014BAA]">
                      {item.time}
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-bold text-[#0C1A3A]">{item.label}</p>
                      <span className="text-[11px] font-semibold text-[#4B5B7C]">{item.tag}</span>
                    </div>
                    <Calendar className="w-4 h-4 text-[#4B5B7C]" aria-hidden="true" />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STEP 5 FOR PRIVATE CAR OWNERS -> ITINERARY */}
          {step === 4 && mode === 'Private Car' && (
            <div className="space-y-5">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EBF2FF] px-3 py-1 text-[11px] font-bold text-[#014BAA]">
                  <Car className="w-3.5 h-3.5" /> Private Car Itinerary
                </span>
                <h3 className="text-base font-bold text-[#0C1A3A] mt-2">
                  Build Your Driving Itinerary & Fuel Plan
                </h3>
                <p className="text-xs text-[#4B5B7C]">
                  Manage vehicle readiness stops, corridor checkpoints, and personal driving budget.
                </p>
              </div>

              <div className="space-y-2">
                {carItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 p-3.5 rounded-xl bg-[#F5F7FB] border border-[#DDE4F0] text-xs font-semibold"
                  >
                    <span className="flex items-center gap-2 text-[#0C1A3A]">
                      <CheckCircle2 className="w-4 h-4 text-[#014BAA] shrink-0" />
                      {item.label}
                    </span>
                    <button
                      type="button"
                      onClick={() => setCarItems((prev) => prev.filter((x) => x.id !== item.id))}
                      className="text-[#B3261E] hover:underline cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Add pit stop or check (e.g. Fuel at Sagamu NNPC)..."
                  value={newCarStop}
                  onChange={(e) => setNewCarStop(e.target.value)}
                  className="flex-1 rounded-xl border border-[#DDE4F0] px-3.5 py-2 text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newCarStop.trim()) return;
                    setCarItems((prev) => [
                      ...prev,
                      { id: `car-${prev.length + 1}-${newCarStop.length}`, label: newCarStop.trim(), done: false },
                    ]);
                    setNewCarStop('');
                  }}
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[#082052] text-white text-xs font-bold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              </div>

              <div className="rounded-2xl border border-[#DDE4F0] p-4 bg-[#F5F7FB] space-y-2">
                <label htmlFor="plan-car-budget" className="block text-xs font-bold text-[#0C1A3A]">
                  Fuel, Tolls &amp; Corridor Cap (₦)
                </label>
                <div className="flex items-center gap-2">
                  <Wallet className="w-4 h-4 text-[#014BAA]" />
                  <input
                    id="plan-car-budget"
                    type="number"
                    min="5000"
                    step="1000"
                    value={budgetLimit}
                    onChange={(e) => setBudgetLimit(e.target.value)}
                    className="w-full rounded-xl border border-[#DDE4F0] bg-white px-3 py-2 text-sm font-bold"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 5 FOR BUS USERS -> PAYMENT CHECKPOINT */}
          {step === 4 && mode === 'Intercity Coach' && (
            <div className="space-y-5">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-[11px] font-bold text-[#0F7855]">
                  <Bus className="w-3.5 h-3.5" /> Bus Payment Checkpoint
                </span>
                <h3 className="text-base font-bold text-[#0C1A3A] mt-2">
                  Select Dispatched Coach &amp; Complete Payment
                </h3>
                <p className="text-xs text-[#4B5B7C]">
                  Paying generates your printable/downloadable SVG Boarding Ticket and Payment Receipt immediately.
                </p>
              </div>

              {!selectedSchedule ? (
                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 space-y-3">
                  <p className="text-sm font-bold text-[#0C1A3A]">
                    No dispatched coaches available right now
                  </p>
                  <p className="text-xs text-[#4B5B7C]">
                    Save this trip to your workspace now, or dispatch a registered vehicle in the Provider Portal (localhost:5174) to pay immediately.
                  </p>
                  <button
                    type="button"
                    onClick={() => handleSavePrivateOrDraft('Planned')}
                    className="px-4 py-2.5 rounded-xl bg-[#082052] text-white text-xs font-bold cursor-pointer"
                  >
                    Save trip &amp; book later
                  </button>
                </div>
              ) : (
                <>
                  <div className="space-y-2">
                    <label htmlFor="plan-sch" className="block text-xs font-bold text-[#0C1A3A]">
                      Dispatched Coach
                    </label>
                    <select
                      id="plan-sch"
                      value={selectedSchedule.id}
                      onChange={(e) => setSelectedScheduleId(e.target.value)}
                      className="w-full rounded-xl border border-[#DDE4F0] bg-white px-3.5 py-2.5 text-xs font-bold"
                    >
                      {availableSchedules.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.operatorName} · {s.plateNumber} · {s.route} · ₦{Number(s.fare).toLocaleString()}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <p className="text-xs font-bold text-[#0C1A3A] mb-1.5">
                      Pick Available Seat (Plate: <span className="font-mono">{selectedSchedule.plateNumber}</span>)
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {seatLabels.map((seat) => {
                        const taken = (selectedSchedule.occupiedSeats || []).includes(seat);
                        const chosen = (selectedSeat || seatLabels.find((s) => !(selectedSchedule.occupiedSeats || []).includes(s))) === seat;
                        return (
                          <button
                            key={seat}
                            type="button"
                            disabled={taken}
                            onClick={() => setSelectedSeat(seat)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                              taken
                                ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                                : chosen
                                ? 'bg-[#014BAA] text-white border-[#014BAA] cursor-pointer'
                                : 'bg-white border-[#DDE4F0] text-[#0C1A3A] cursor-pointer'
                            }`}
                          >
                            {seat}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <PaymentCheckpoint
                    amount={Number(selectedSchedule.fare) + 350}
                    defaultHolder={user.name}
                    submitLabel="Pay & Save Trip"
                    onPay={handleBusPaymentAndSave}
                    showToast={showToast}
                  />
                </>
              )}
            </div>
          )}
        </div>

        {/* Drawer Footer */}
        <div className="px-6 py-4 bg-[#F5F7FB] border-t border-[#DDE4F0] flex items-center justify-between gap-3">
          {step > 0 ? (
            <button
              type="button"
              onClick={() => setStep((s) => s - 1)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#DDE4F0] bg-white text-sm font-bold text-[#0C1A3A] hover:bg-slate-50 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              Back
            </button>
          ) : (
            <button
              type="button"
              onClick={closePlanDrawer}
              className="px-4 py-2.5 rounded-xl border border-[#DDE4F0] bg-white text-sm font-bold text-[#4B5B7C] hover:text-[#0C1A3A] cursor-pointer"
            >
              Cancel
            </button>
          )}

          {step < STEPS.length - 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => s + 1)}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#014BAA] text-white text-sm font-bold hover:bg-[#0029FF] transition-colors cursor-pointer"
            >
              Continue
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleSavePrivateOrDraft('Draft')}
                className="px-4 py-2.5 rounded-xl border border-[#DDE4F0] bg-white text-sm font-bold text-[#0C1A3A] hover:bg-slate-100 cursor-pointer"
              >
                Save as draft
              </button>
              {mode === 'Private Car' && (
                <button
                  type="button"
                  onClick={() => handleSavePrivateOrDraft('Planned')}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#082052] text-white text-sm font-bold hover:bg-[#014BAA] cursor-pointer"
                >
                  <MapPin className="w-4 h-4" aria-hidden="true" />
                  Save Car Itinerary
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Route Comparison Modal */}
      <Modal
        open={compareOpen}
        onClose={() => setCompareOpen(false)}
        title="Compare Route Details"
        description={`${origin} to ${destination} corridor tradeoffs`}
        footer={
          <button
            type="button"
            autoFocus
            onClick={() => setCompareOpen(false)}
            className="px-4 py-2 rounded-xl bg-[#082052] text-white text-sm font-bold cursor-pointer"
          >
            Done comparing
          </button>
        }
      >
        <div className="space-y-3">
          {corridor.routes.map((rt) => (
            <div
              key={rt.id}
              className="p-4 rounded-xl border border-[#DDE4F0] bg-[#F5F7FB] space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-[#0C1A3A]">{rt.name}</h4>
                <span className="text-xs font-bold text-[#014BAA]">{rt.duration}</span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-xs">
                <div>
                  <span className="text-[#4B5B7C] block">Distance</span>
                  <span className="font-bold">{rt.distance}</span>
                </div>
                <div>
                  <span className="text-[#4B5B7C] block">Road surface</span>
                  <span className="font-bold">{rt.roadQuality}</span>
                </div>
                <div>
                  <span className="text-[#4B5B7C] block">Tolls est.</span>
                  <span className="font-bold">₦{rt.tollFee.toLocaleString()}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </Modal>
    </div>
  );
}
