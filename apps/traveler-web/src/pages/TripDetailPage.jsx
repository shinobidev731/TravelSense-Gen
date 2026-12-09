import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Play,
  Pencil,
  Share2,
  Trash2,
  CloudSun,
  ShieldAlert,
  Wallet,
  ListChecks,
  Ticket,
  Bell,
  CheckCircle2,
  Copy,
  FileCode2,
  MessageSquare,
} from 'lucide-react';
import { TravelerShell } from '../components/TravelerShell';
import { useApp } from '../context/AppContext';
import { useLiveCorridor } from '../hooks/useLiveCorridor';
import { CorridorMap } from '../components/CorridorMap';
import { StatusBadge } from '../components/FreshnessBadge';
import { Modal } from '../components/Modal';
import {
  buildTripCardSvgString,
  downloadSvgFile,
  shareTripDocument,
} from '../utils/ticketSvg';

export function TripDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, trips, bookings, startTrip, updateTrip, deleteTrip, showToast } = useApp();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  const trip = trips.find((t) => t.id === id);
  const { corridor } = useLiveCorridor(trip?.origin, trip?.destination);

  if (!trip) {
    return (
      <TravelerShell pageTitle="Trip Not Found">
        <div className="rounded-3xl bg-white border border-[#DDE4F0] p-10 text-center space-y-4">
          <h2 className="text-xl font-extrabold text-[#0C1A3A]">Trip no longer exists</h2>
          <Link
            to="/trips"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#014BAA] text-white text-sm font-bold"
          >
            Back to Trips
          </Link>
        </div>
      </TravelerShell>
    );
  }

  const linkedBooking = bookings.find(
    (b) => b.id === trip.bookingId && b.status === 'Confirmed'
  );

  const totalSpent =
    (trip.budget?.transport || 0) +
    (trip.budget?.foodAndStops || 0) +
    (trip.budget?.accommodation || 0);

  return (
    <TravelerShell pageTitle={trip.title}>
      <div className="space-y-6">
        {/* Back + Action Toolbar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <Link
            to="/trips"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#4B5B7C] hover:text-[#0C1A3A]"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            All trips
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            {trip.status !== 'Completed' && (
              <button
                type="button"
                onClick={() => {
                  startTrip(trip.id);
                  navigate(`/active/${trip.id}`);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0F7855] text-white text-xs font-bold hover:bg-emerald-700 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                {trip.status === 'In progress' ? 'Open Active Tracking' : 'Start trip'}
              </button>
            )}
            <Link
              to={`/trips/${trip.id}/edit`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[#DDE4F0] bg-white text-xs font-bold text-[#0C1A3A] hover:bg-[#F5F7FB]"
            >
              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
              Edit
            </Link>
            <button
              type="button"
              onClick={() => setShareOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[#DDE4F0] bg-white text-xs font-bold text-[#0C1A3A] hover:bg-[#F5F7FB] cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
              Share
            </button>
            <button
              type="button"
              onClick={() => setDeleteOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-red-200 bg-red-50 text-xs font-bold text-[#B3261E] hover:bg-red-100 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              Delete
            </button>
          </div>
        </div>

        {/* Summary Hero */}
        <div className="rounded-3xl bg-[#082052] text-white p-6 sm:p-7 grid md:grid-cols-3 gap-6 items-center">
          <div className="md:col-span-2 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={trip.status} />
              <span className="text-xs font-semibold text-blue-200">
                {trip.date} · Departure {trip.departureTime} · {trip.mode}
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold">{trip.title}</h2>
            <p className="text-sm text-blue-100">
              {trip.routeName} ({corridor.distanceKm} km · Est. {corridor.durationLabel})
            </p>
          </div>

          <div className="rounded-2xl bg-white/10 border border-white/15 p-4 space-y-2">
            <div className="flex justify-between text-xs font-bold">
              <span className="text-blue-200">Pre-trip Readiness</span>
              <span>{trip.readiness}%</span>
            </div>
            <div className="h-2 rounded-full bg-white/15 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-400"
                style={{ width: `${trip.readiness}%` }}
              />
            </div>
            <p className="text-[11px] text-blue-100/90">
              {trip.checklist.filter((c) => c.done).length} of {trip.checklist.length} readiness checks done
            </p>
          </div>
        </div>

        {/* Interactive Corridor Waypoint Map */}
        <CorridorMap corridor={corridor} liveProgress={trip.status === 'In progress' ? trip.liveProgress : null} />

        {/* 5 Intelligence Hub Cards */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Link
            to={`/trips/${trip.id}/weather`}
            className="rounded-2xl bg-white border border-[#DDE4F0] p-5 hover:border-[#014BAA] transition-colors space-y-2"
          >
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#014BAA] flex items-center justify-center">
              <CloudSun className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 className="text-sm font-extrabold text-[#0C1A3A]">Corridor Weather</h3>
            <p className="text-xs text-[#4B5B7C] line-clamp-2">{trip.weatherSummary}</p>
            <span className="text-xs font-bold text-[#014BAA] block pt-1">Open forecast →</span>
          </Link>

          <Link
            to={`/trips/${trip.id}/safety`}
            className="rounded-2xl bg-white border border-[#DDE4F0] p-5 hover:border-[#014BAA] transition-colors space-y-2"
          >
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-[#8A4E05] flex items-center justify-center">
              <ShieldAlert className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-[#0C1A3A]">Safety & Road</h3>
              <StatusBadge status={trip.safetyLevel} />
            </div>
            <p className="text-xs text-[#4B5B7C] line-clamp-2">{corridor.safetyHeadline}</p>
            <span className="text-xs font-bold text-[#014BAA] block pt-1">Advisories & Report →</span>
          </Link>

          <Link
            to={`/trips/${trip.id}/budget`}
            className="rounded-2xl bg-white border border-[#DDE4F0] p-5 hover:border-[#014BAA] transition-colors space-y-2"
          >
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-[#0F7855] flex items-center justify-center">
              <Wallet className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 className="text-sm font-extrabold text-[#0C1A3A]">Budget & Expenses</h3>
            <p className="text-xs text-[#4B5B7C]">
              ₦{totalSpent.toLocaleString()} est. of ₦{(trip.budget?.limit || 35000).toLocaleString()} cap
            </p>
            <span className="text-xs font-bold text-[#014BAA] block pt-1">Adjust split →</span>
          </Link>

          <Link
            to={`/trips/${trip.id}/itinerary`}
            className="rounded-2xl bg-white border border-[#DDE4F0] p-5 hover:border-[#014BAA] transition-colors space-y-2"
          >
            <div className="w-9 h-9 rounded-xl bg-indigo-50 text-[#082052] flex items-center justify-center">
              <ListChecks className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 className="text-sm font-extrabold text-[#0C1A3A]">Itinerary & Checklist</h3>
            <p className="text-xs text-[#4B5B7C]">
              {trip.checklist.filter((c) => c.done).length}/{trip.checklist.length} tasks ready
            </p>
            <span className="text-xs font-bold text-[#014BAA] block pt-1">View schedule →</span>
          </Link>
        </div>

        {/* Booking CTA + Evening Reminder Row */}
        <div className="grid md:grid-cols-2 gap-4">
          <div className="rounded-2xl bg-white border border-[#DDE4F0] p-5 flex items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#EBF2FF] text-[#014BAA] flex items-center justify-center shrink-0">
                <Ticket className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-[#0C1A3A]">
                  {linkedBooking
                    ? `E-Ticket Confirmed · ${linkedBooking.ticketCode}`
                    : 'Reserve verified coach seat'}
                </h3>
                <p className="text-xs text-[#4B5B7C] mt-0.5">
                  {linkedBooking
                    ? `${linkedBooking.operatorName} · Seat ${linkedBooking.seat} · ${linkedBooking.terminal}`
                    : 'Compare PMT, GIGM, and ABC terminals with instant QR boarding.'}
                </p>
              </div>
            </div>
            <Link
              to={`/booking/${trip.id}`}
              className="shrink-0 px-4 py-2.5 rounded-xl bg-[#014BAA] text-white text-xs font-bold hover:bg-[#0029FF]"
            >
              {linkedBooking ? 'View ticket' : 'Book seat'}
            </Link>
          </div>

          <div className="rounded-2xl bg-white border border-[#DDE4F0] p-5 flex items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-[#8A4E05] flex items-center justify-center shrink-0">
                <Bell className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-[#0C1A3A]">
                  Evening Readiness Reminder
                </h3>
                <p className="text-xs text-[#4B5B7C] mt-0.5">
                  Get a 08:00 PM weather & road check ping the night before departure.
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={trip.eveningReminder}
              onClick={() => {
                updateTrip(trip.id, { eveningReminder: !trip.eveningReminder });
                showToast(
                  !trip.eveningReminder
                    ? 'Evening corridor reminder enabled'
                    : 'Evening reminder paused',
                  'info'
                );
              }}
              className={`w-12 h-7 rounded-full p-1 transition-colors cursor-pointer shrink-0 ${
                trip.eveningReminder ? 'bg-[#0F7855]' : 'bg-slate-300'
              }`}
            >
              <span
                className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                  trip.eveningReminder ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>

        {trip.review && (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex items-center gap-3 text-xs text-[#0F7855] font-semibold">
            <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
            Reviewed {trip.review.rating}/5 stars — &ldquo;{trip.review.comment}&rdquo;
          </div>
        )}
      </div>

      {/* Share Trip Modal (mirrors Share Receipt / Ticket dialog instead of separate page) */}
      <Modal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        title="Share Trip Briefing"
        description={`Send ${trip.title} corridor details, save as SVG card, or alert trusted contacts.`}
        maxWidth="max-w-xl"
        footer={
          <button
            type="button"
            onClick={() => setShareOpen(false)}
            className="px-4 py-2 rounded-xl border border-[#DDE4F0] text-sm font-bold text-[#0C1A3A] cursor-pointer"
          >
            Done
          </button>
        }
      >
        <div className="space-y-4">
          <div
            className="rounded-2xl border border-[#DDE4F0] bg-[#F5F7FB] p-2.5 overflow-x-auto"
            dangerouslySetInnerHTML={{ __html: buildTripCardSvgString(trip) }}
          />

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const url = `${window.location.origin}/trips/${trip.id}`;
                navigator.clipboard?.writeText(url);
                showToast('Live trip link copied to clipboard');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#014BAA] text-white text-xs font-bold cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              Copy Link
            </button>
            <button
              type="button"
              onClick={() => {
                downloadSvgFile(buildTripCardSvgString(trip), `TravelSense-Trip-${trip.id}.svg`);
                showToast('Saved corridor trip card SVG');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#082052] text-white text-xs font-bold cursor-pointer"
            >
              <FileCode2 className="w-3.5 h-3.5" aria-hidden="true" />
              Save Card (SVG)
            </button>
            <button
              type="button"
              onClick={() =>
                shareTripDocument(trip, `${window.location.origin}/trips/${trip.id}`, showToast)
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#DDE4F0] bg-white text-[#0C1A3A] text-xs font-bold cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5 text-[#0F7855]" aria-hidden="true" />
              Share Briefing
            </button>
          </div>

          <div className="pt-3 border-t border-[#DDE4F0] space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#4B5B7C]">
              Notify Emergency Contacts ({user.emergencyContacts?.length || 0})
            </p>
            {(user.emergencyContacts || []).length === 0 ? (
              <p className="text-xs text-[#4B5B7C]">
                No emergency contacts saved yet.{' '}
                <Link
                  to="/profile/contacts"
                  onClick={() => setShareOpen(false)}
                  className="font-bold text-[#014BAA] hover:underline"
                >
                  Add trusted contacts →
                </Link>
              </p>
            ) : (
              <div className="space-y-2">
                {user.emergencyContacts.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between p-3 rounded-xl border border-[#DDE4F0] bg-[#F5F7FB]"
                  >
                    <div>
                      <p className="text-xs font-bold text-[#0C1A3A]">{c.name}</p>
                      <p className="text-[11px] text-[#4B5B7C]">{c.relation} · {c.phone}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => showToast(`Shared ${trip.title} briefing with ${c.name}`)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#EBF2FF] text-[#014BAA] text-xs font-bold cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5" /> Send update
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Delete this trip?"
        description="This removes the trip plan and checklist from your TravelSense workspace."
        footer={
          <>
            <button
              type="button"
              autoFocus
              onClick={() => setDeleteOpen(false)}
              className="px-4 py-2 rounded-xl border border-[#DDE4F0] text-sm font-bold text-[#0C1A3A] cursor-pointer"
            >
              Keep trip
            </button>
            <button
              type="button"
              onClick={() => {
                setDeleteOpen(false);
                deleteTrip(trip.id);
                navigate('/trips');
              }}
              className="px-4 py-2 rounded-xl bg-[#B3261E] text-white text-sm font-bold cursor-pointer"
            >
              Delete permanently
            </button>
          </>
        }
      >
        <p className="text-sm text-[#4B5B7C]">
          Are you sure you want to delete <strong className="text-[#0C1A3A]">{trip.title}</strong> ({trip.date})?
        </p>
      </Modal>
    </TravelerShell>
  );
}
