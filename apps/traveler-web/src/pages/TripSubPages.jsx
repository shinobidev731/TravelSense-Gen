import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CloudSun,
  Droplets,
  Wind,
  ShieldAlert,
  AlertTriangle,
  CheckSquare,
  Square,
  Copy,
  MessageSquare,
  Wallet,
} from 'lucide-react';
import { TravelerShell } from '../components/TravelerShell';
import { useApp } from '../context/AppContext';
import { NIGERIAN_CITIES, getCorridorProfile } from '../data/mockData';
import { StatusBadge } from '../components/FreshnessBadge';
import { Modal } from '../components/Modal';

export function TripEditPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { trips, updateTrip, showToast } = useApp();
  const trip = trips.find((t) => t.id === id);

  const [title, setTitle] = useState(trip?.title || '');
  const [date, setDate] = useState(trip?.date || '');
  const [departureTime, setDepartureTime] = useState(trip?.departureTime || '06:30 AM');
  const [origin, setOrigin] = useState(trip?.origin || 'Lagos');
  const [destination, setDestination] = useState(trip?.destination || 'Ibadan');
  const [notes, setNotes] = useState(trip?.notes || '');

  if (!trip) return null;

  const handleSave = (e) => {
    e.preventDefault();
    updateTrip(trip.id, { title, date, departureTime, origin, destination, notes });
    showToast('Trip details updated');
    navigate(`/trips/${trip.id}`);
  };

  return (
    <TravelerShell pageTitle={`Edit · ${trip.title}`}>
      <div className="max-w-2xl space-y-6">
        <Link
          to={`/trips/${trip.id}`}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#4B5B7C] hover:text-[#0C1A3A]"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Back to trip overview
        </Link>

        <form
          onSubmit={handleSave}
          className="rounded-3xl bg-white border border-[#DDE4F0] p-6 sm:p-8 space-y-4"
        >
          <h2 className="text-xl font-extrabold text-[#0C1A3A]">Edit trip details</h2>
          <div>
            <label htmlFor="ed-title" className="block text-xs font-bold mb-1">Trip title</label>
            <input
              id="ed-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2.5 text-sm"
            />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="ed-orig" className="block text-xs font-bold mb-1">Origin</label>
              <select
                id="ed-orig"
                value={origin}
                onChange={(e) => setOrigin(e.target.value)}
                className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2.5 text-sm bg-white"
              >
                {NIGERIAN_CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="ed-dest" className="block text-xs font-bold mb-1">Destination</label>
              <select
                id="ed-dest"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2.5 text-sm bg-white"
              >
                {NIGERIAN_CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="ed-date" className="block text-xs font-bold mb-1">Departure date</label>
              <input
                id="ed-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="ed-time" className="block text-xs font-bold mb-1">Departure time</label>
              <input
                id="ed-time"
                type="text"
                value={departureTime}
                onChange={(e) => setDepartureTime(e.target.value)}
                className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>
          <div>
            <label htmlFor="ed-notes" className="block text-xs font-bold mb-1">Trip notes</label>
            <textarea
              id="ed-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2.5 text-sm"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Link
              to={`/trips/${trip.id}`}
              className="px-4 py-2.5 rounded-xl border border-[#DDE4F0] text-sm font-bold text-[#4B5B7C]"
            >
              Cancel
            </Link>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-[#014BAA] text-white text-sm font-bold cursor-pointer"
            >
              Save changes
            </button>
          </div>
        </form>
      </div>
    </TravelerShell>
  );
}

export function TripWeatherPage() {
  const { id } = useParams();
  const { trips } = useApp();
  const trip = trips.find((t) => t.id === id);
  if (!trip) return null;
  const corridor = getCorridorProfile(trip.origin, trip.destination);

  return (
    <TravelerShell pageTitle={`Weather · ${trip.title}`}>
      <div className="space-y-6">
        <Link
          to={`/trips/${trip.id}`}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#4B5B7C] hover:text-[#0C1A3A]"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Back to trip overview
        </Link>

        <div className="rounded-3xl bg-[#082052] text-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-blue-200">
              Corridor Weather Window
            </p>
            <h2 className="text-2xl font-extrabold mt-1">{trip.origin} → {trip.destination}</h2>
            <p className="text-sm text-blue-100 mt-1">{corridor.weatherSummary}</p>
          </div>
          <div className="flex items-center gap-4 bg-white/10 rounded-2xl px-5 py-3">
            <CloudSun className="w-8 h-8 text-amber-300" aria-hidden="true" />
            <div>
              <span className="text-2xl font-extrabold block">29°C</span>
              <span className="text-xs text-blue-200">Optimal morning departure</span>
            </div>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {corridor.waypoints.map((wp) => (
            <div key={wp.id} className="rounded-2xl bg-white border border-[#DDE4F0] p-5 space-y-2">
              <p className="text-xs font-bold text-[#4B5B7C]">{wp.km} km mark</p>
              <h3 className="text-base font-extrabold text-[#0C1A3A]">{wp.name}</h3>
              <p className="text-sm font-bold text-[#014BAA]">{wp.weather}</p>
              <div className="flex items-center gap-3 text-xs text-[#4B5B7C] pt-1">
                <span className="inline-flex items-center gap-1">
                  <Droplets className="w-3.5 h-3.5 text-[#014BAA]" aria-hidden="true" /> 35% rain
                </span>
                <span className="inline-flex items-center gap-1">
                  <Wind className="w-3.5 h-3.5 text-[#0F7855]" aria-hidden="true" /> 14 km/h
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </TravelerShell>
  );
}

export function TripSafetyPage() {
  const { id } = useParams();
  const { trips, alerts, addSafetyReport } = useApp();
  const trip = trips.find((t) => t.id === id);
  const [reportOpen, setReportOpen] = useState(false);
  const [issueType, setIssueType] = useState('Roadwork / Lane Closure');
  const [issueDesc, setIssueDesc] = useState('');

  if (!trip) return null;
  const corridor = getCorridorProfile(trip.origin, trip.destination);

  const handleReportSubmit = (e) => {
    e.preventDefault();
    addSafetyReport({
      corridor: `${trip.origin} → ${trip.destination}`,
      type: issueType,
      description: issueDesc || 'Reported corridor congestion and slow lane merge.',
    });
    setIssueDesc('');
    setReportOpen(false);
  };

  return (
    <TravelerShell pageTitle={`Safety · ${trip.title}`}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to={`/trips/${trip.id}`}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#4B5B7C] hover:text-[#0C1A3A]"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Back to trip overview
          </Link>
          <button
            type="button"
            onClick={() => setReportOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#B3261E] text-white text-xs font-bold hover:bg-red-700 cursor-pointer"
          >
            <AlertTriangle className="w-4 h-4" aria-hidden="true" />
            Report an issue
          </button>
        </div>

        <div className="rounded-2xl bg-amber-50 border border-amber-200 p-5 flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-[#8A4E05] shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-extrabold text-[#0C1A3A]">Corridor Safety Summary</h2>
              <StatusBadge status={corridor.safetyLevel} />
            </div>
            <p className="text-sm text-[#4B5B7C] mt-1">{corridor.safetyHeadline}</p>
          </div>
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#4B5B7C]">
            Active Corridor Bulletins
          </h3>
          {alerts.filter((a) => a.category === 'Safety').map((a) => (
            <div key={a.id} className="rounded-2xl bg-white border border-[#DDE4F0] p-4 space-y-1">
              <div className="flex items-center justify-between">
                <StatusBadge status={a.severity} />
                <span className="text-xs text-[#4B5B7C]">{a.timeAgo}</span>
              </div>
              <h4 className="text-sm font-bold text-[#0C1A3A]">{a.title}</h4>
              <p className="text-xs text-[#4B5B7C]">{a.body}</p>
            </div>
          ))}
        </div>
      </div>

      <Modal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        title="Report Corridor Road or Safety Issue"
        description={`Community advisories help travelers along ${trip.origin} → ${trip.destination}.`}
      >
        <form onSubmit={handleReportSubmit} className="space-y-4">
          <div>
            <label htmlFor="rep-type" className="block text-xs font-bold mb-1">Issue category</label>
            <select
              id="rep-type"
              value={issueType}
              onChange={(e) => setIssueType(e.target.value)}
              className="w-full rounded-xl border border-[#DDE4F0] px-3 py-2.5 text-sm bg-white"
            >
              <option>Roadwork / Lane Closure</option>
              <option>Flooded Section / Heavy Rain</option>
              <option>Broken Down Truck Bottleneck</option>
              <option>Checkpoint Queue Delay</option>
            </select>
          </div>
          <div>
            <label htmlFor="rep-desc" className="block text-xs font-bold mb-1">Location & details</label>
            <textarea
              id="rep-desc"
              required
              rows={3}
              placeholder="e.g. Right lane blocked 3km after Shagamu junction..."
              value={issueDesc}
              onChange={(e) => setIssueDesc(e.target.value)}
              className="w-full rounded-xl border border-[#DDE4F0] px-3 py-2.5 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setReportOpen(false)}
              className="px-4 py-2 rounded-xl border border-[#DDE4F0] text-xs font-bold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#014BAA] text-white text-xs font-bold cursor-pointer"
            >
              Publish report
            </button>
          </div>
        </form>
      </Modal>
    </TravelerShell>
  );
}

export function TripBudgetPage() {
  const { id } = useParams();
  const { trips, updateTrip, showToast } = useApp();
  const trip = trips.find((t) => t.id === id);
  const [budget, setBudget] = useState(
    trip?.budget || { limit: 35000, transport: 7100, foodAndStops: 4500, accommodation: 16000, buffer: 3000 }
  );

  if (!trip) return null;

  const total =
    Number(budget.transport) +
    Number(budget.foodAndStops) +
    Number(budget.accommodation) +
    Number(budget.buffer);

  const handleSave = (e) => {
    e.preventDefault();
    updateTrip(trip.id, { budget });
    showToast('Trip budget split saved');
  };

  return (
    <TravelerShell pageTitle={`Budget · ${trip.title}`}>
      <div className="max-w-2xl space-y-6">
        <Link
          to={`/trips/${trip.id}`}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#4B5B7C] hover:text-[#0C1A3A]"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Back to trip overview
        </Link>

        <form onSubmit={handleSave} className="rounded-3xl bg-white border border-[#DDE4F0] p-6 sm:p-8 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-extrabold text-[#0C1A3A]">Nigerian Naira (₦) Cost Split</h2>
              <p className="text-xs text-[#4B5B7C]">Plan transport, stops, lodging, and emergency buffer.</p>
            </div>
            <Wallet className="w-7 h-7 text-[#014BAA]" aria-hidden="true" />
          </div>

          <div className="rounded-2xl bg-[#F5F7FB] border border-[#DDE4F0] p-4 flex items-center justify-between">
            <span className="text-xs font-bold text-[#4B5B7C]">Estimated Total vs Cap</span>
            <span className={`text-base font-extrabold ${total > budget.limit ? 'text-[#B3261E]' : 'text-[#0F7855]'}`}>
              ₦{total.toLocaleString()} / ₦{Number(budget.limit).toLocaleString()}
            </span>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            {[
              { key: 'limit', label: 'Budget Cap (₦)' },
              { key: 'transport', label: 'Coach / Fuel (₦)' },
              { key: 'foodAndStops', label: 'Meals & Rest Stops (₦)' },
              { key: 'accommodation', label: 'Hotel / Lodging (₦)' },
              { key: 'buffer', label: 'Contingency Buffer (₦)' },
            ].map((field) => (
              <div key={field.key}>
                <label htmlFor={`bg-${field.key}`} className="block text-xs font-bold mb-1">
                  {field.label}
                </label>
                <input
                  id={`bg-${field.key}`}
                  type="number"
                  min="0"
                  step="500"
                  value={budget[field.key]}
                  onChange={(e) =>
                    setBudget((prev) => ({ ...prev, [field.key]: Number(e.target.value) || 0 }))
                  }
                  className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2.5 text-sm font-semibold"
                />
              </div>
            ))}
          </div>

          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-[#014BAA] text-white text-sm font-bold hover:bg-[#0029FF] cursor-pointer"
          >
            Save budget allocation
          </button>
        </form>
      </div>
    </TravelerShell>
  );
}

export function TripItineraryPage() {
  const { id } = useParams();
  const { trips, updateTrip, showToast } = useApp();
  const trip = trips.find((t) => t.id === id);
  const [newTask, setNewTask] = useState('');

  if (!trip) return null;

  const toggleItem = (chkId) => {
    const nextList = trip.checklist.map((c) =>
      c.id === chkId ? { ...c, done: !c.done } : c
    );
    const doneCount = nextList.filter((c) => c.done).length;
    const readiness = Math.round((doneCount / Math.max(1, nextList.length)) * 100);
    updateTrip(trip.id, { checklist: nextList, readiness });
  };

  const addTask = (e) => {
    e.preventDefault();
    if (!newTask.trim()) return;
    const nextId = `chk-${trip.checklist.length + 1}-${newTask.trim().length}`;
    const nextList = [...trip.checklist, { id: nextId, label: newTask.trim(), done: false }];
    const doneCount = nextList.filter((c) => c.done).length;
    updateTrip(trip.id, {
      checklist: nextList,
      readiness: Math.round((doneCount / nextList.length) * 100),
    });
    setNewTask('');
    showToast('Added readiness item');
  };

  return (
    <TravelerShell pageTitle={`Itinerary · ${trip.title}`}>
      <div className="max-w-2xl space-y-6">
        <Link
          to={`/trips/${trip.id}`}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#4B5B7C] hover:text-[#0C1A3A]"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Back to trip overview
        </Link>

        <div className="rounded-3xl bg-white border border-[#DDE4F0] p-6 sm:p-8 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-extrabold text-[#0C1A3A]">Pre-Departure Checklist</h2>
            <span className="text-xs font-extrabold text-[#014BAA] bg-[#EBF2FF] px-3 py-1 rounded-full">
              {trip.readiness}% complete
            </span>
          </div>

          <div className="space-y-2.5">
            {trip.checklist.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleItem(item.id)}
                className={`w-full flex items-center gap-3 p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                  item.done
                    ? 'bg-emerald-50/60 border-emerald-200 text-[#0F7855]'
                    : 'bg-[#F5F7FB] border-[#DDE4F0] text-[#0C1A3A]'
                }`}
              >
                {item.done ? (
                  <CheckSquare className="w-5 h-5 text-[#0F7855] shrink-0" />
                ) : (
                  <Square className="w-5 h-5 text-[#4B5B7C] shrink-0" />
                )}
                <span className={`text-sm font-semibold ${item.done ? 'line-through opacity-80' : ''}`}>
                  {item.label}
                </span>
              </button>
            ))}
          </div>

          <form onSubmit={addTask} className="flex gap-2 pt-2">
            <input
              type="text"
              placeholder="Add packing item or document check..."
              value={newTask}
              onChange={(e) => setNewTask(e.target.value)}
              className="flex-1 rounded-xl border border-[#DDE4F0] px-3.5 py-2.5 text-sm"
            />
            <button
              type="submit"
              className="px-4 py-2.5 rounded-xl bg-[#082052] text-white text-xs font-bold cursor-pointer"
            >
              Add item
            </button>
          </form>
        </div>
      </div>
    </TravelerShell>
  );
}

export function TripSharePage() {
  const { id } = useParams();
  const { trips, user, showToast } = useApp();
  const trip = trips.find((t) => t.id === id);
  if (!trip) return null;

  const shareUrl = `${window.location.origin}/trips/${trip.id}`;

  const copyLink = () => {
    navigator.clipboard?.writeText(shareUrl);
    showToast('Live itinerary link copied to clipboard');
  };

  return (
    <TravelerShell pageTitle={`Share · ${trip.title}`}>
      <div className="max-w-xl space-y-6">
        <Link
          to={`/trips/${trip.id}`}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#4B5B7C] hover:text-[#0C1A3A]"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Back to trip overview
        </Link>

        <div className="rounded-3xl bg-white border border-[#DDE4F0] p-6 sm:p-8 space-y-5">
          <h2 className="text-xl font-extrabold text-[#0C1A3A]">Share Live Corridor Status</h2>
          <p className="text-sm text-[#4B5B7C]">
            Send your departure timing, coach hub, and arrival window to trusted family or colleagues.
          </p>

          <div className="p-3 rounded-xl bg-[#F5F7FB] border border-[#DDE4F0] flex items-center justify-between gap-2">
            <span className="text-xs font-mono text-[#0C1A3A] truncate">{shareUrl}</span>
            <button
              type="button"
              onClick={copyLink}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#014BAA] text-white text-xs font-bold shrink-0 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              Copy link
            </button>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#4B5B7C]">
              Notify Emergency Contacts Directly
            </p>
            {(user.emergencyContacts || []).map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between p-3.5 rounded-xl border border-[#DDE4F0]"
              >
                <div>
                  <p className="text-sm font-bold text-[#0C1A3A]">{c.name}</p>
                  <p className="text-xs text-[#4B5B7C]">{c.relation} · {c.phone}</p>
                </div>
                <button
                  type="button"
                  onClick={() => showToast(`Shared ${trip.title} briefing with ${c.name}`)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EBF2FF] text-[#014BAA] text-xs font-bold cursor-pointer"
                >
                  <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                  Send update
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </TravelerShell>
  );
}
