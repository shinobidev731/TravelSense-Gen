import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  MapPin,
  Flag,
  AlertTriangle,
  Star,
  Navigation,
} from 'lucide-react';
import { TravelerShell } from '../components/TravelerShell';
import { useApp } from '../context/AppContext';
import { useLiveCorridor } from '../hooks/useLiveCorridor';
import { CorridorMap } from '../components/CorridorMap';
import { Modal } from '../components/Modal';

export function ActiveTripPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { trips, addCheckIn, endTrip } = useApp();
  const [arriveOpen, setArriveOpen] = useState(false);

  const trip = trips.find((t) => t.id === id);
  const { corridor } = useLiveCorridor(trip?.origin, trip?.destination);
  if (!trip) return null;

  const progress = trip.liveProgress || 28;

  return (
    <TravelerShell pageTitle={`Live · ${trip.title}`}>
      <div className="space-y-6">
        <div className="rounded-3xl bg-[#082052] text-white p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-emerald-400/20 text-emerald-300 px-3 py-1 text-xs font-bold">
              <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
              Active Corridor Tracking · {progress}% complete
            </span>
            <h2 className="text-2xl font-extrabold mt-2">{trip.title}</h2>
            <p className="text-sm text-blue-100">{trip.routeName}</p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                addCheckIn(
                  trip.id,
                  corridor.waypoints[1]?.name || 'Midway Rest Plaza',
                  'Safe traveler check-in ping'
                )
              }
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-[#082052] text-xs font-extrabold hover:bg-blue-50 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4 text-[#0F7855]" aria-hidden="true" />
              Check in safe
            </button>
            <button
              type="button"
              onClick={() => setArriveOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 text-[#082052] text-xs font-extrabold hover:bg-emerald-400 cursor-pointer"
            >
              <Flag className="w-4 h-4" aria-hidden="true" />
              End trip · I&apos;ve arrived
            </button>
          </div>
        </div>

        {/* Interactive Progress + Map */}
        <div className="rounded-2xl bg-white border border-[#DDE4F0] p-4 space-y-2">
          <div className="flex justify-between text-xs font-bold">
            <span className="text-[#4B5B7C]">Journey progress</span>
            <span className="text-[#014BAA]">{progress}% to {trip.destination}</span>
          </div>
          <div className="h-2.5 rounded-full bg-[#F5F7FB] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#0F7855] transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <CorridorMap corridor={corridor} liveProgress={progress} />

        {/* Live Hazard + Check-ins */}
        <div className="grid md:grid-cols-2 gap-6">
          <div className="rounded-2xl bg-amber-50 border border-amber-200 p-5 space-y-2">
            <div className="flex items-center gap-2 text-sm font-extrabold text-[#8A4E05]">
              <AlertTriangle className="w-4 h-4" aria-hidden="true" />
              Upcoming Corridor Advisory
            </div>
            <p className="text-xs text-[#0C1A3A] leading-relaxed">{corridor.safetyHeadline}</p>
            <Link
              to={`/trips/${trip.id}/safety`}
              className="inline-block text-xs font-bold text-[#014BAA] hover:underline pt-1"
            >
              Report a new hazard →
            </Link>
          </div>

          <div className="rounded-2xl bg-white border border-[#DDE4F0] p-5 space-y-3">
            <h3 className="text-sm font-extrabold text-[#0C1A3A]">Check-in Timeline</h3>
            {(trip.checkIns || []).length === 0 ? (
              <p className="text-xs text-[#4B5B7C]">
                Tap &ldquo;Check in safe&rdquo; at rest stops to share timestamps with your emergency contacts.
              </p>
            ) : (
              <div className="space-y-2">
                {trip.checkIns.map((ci) => (
                  <div
                    key={ci.id}
                    className="flex items-start justify-between gap-2 p-2.5 rounded-xl bg-[#F5F7FB] text-xs"
                  >
                    <div className="flex items-start gap-2">
                      <MapPin className="w-3.5 h-3.5 text-[#0F7855] mt-0.5 shrink-0" aria-hidden="true" />
                      <div>
                        <p className="font-bold text-[#0C1A3A]">{ci.location}</p>
                        <p className="text-[#4B5B7C]">{ci.note}</p>
                      </div>
                    </div>
                    <span className="font-bold text-[#014BAA] shrink-0">{ci.time}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <Modal
        open={arriveOpen}
        onClose={() => setArriveOpen(false)}
        title="Confirm safe arrival?"
        description={`Mark ${trip.title} completed and log your corridor feedback.`}
        footer={
          <>
            <button
              type="button"
              autoFocus
              onClick={() => setArriveOpen(false)}
              className="px-4 py-2 rounded-xl border border-[#DDE4F0] text-sm font-bold cursor-pointer"
            >
              Still travelling
            </button>
            <button
              type="button"
              onClick={() => {
                setArriveOpen(false);
                endTrip(trip.id);
                navigate(`/review/${trip.id}`);
              }}
              className="px-4 py-2 rounded-xl bg-[#0F7855] text-white text-sm font-bold cursor-pointer"
            >
              Yes, I&apos;ve arrived
            </button>
          </>
        }
      >
        <p className="text-sm text-[#4B5B7C]">
          We&apos;ll notify your shared emergency contacts that you reached {trip.destination}.
        </p>
      </Modal>
    </TravelerShell>
  );
}

const ASPECT_TAGS = [
  'Accurate ETAs',
  'Helpful weather ping',
  'Smooth boarding',
  'Clean coach / terminal',
  'Road alert was accurate',
];

export function ReviewPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { trips, addReview } = useApp();
  const trip = trips.find((t) => t.id === id);

  const [rating, setRating] = useState(5);
  const [selectedTags, setSelectedTags] = useState(['Accurate ETAs', 'Road alert was accurate']);
  const [comment, setComment] = useState('');

  if (!trip) return null;

  const toggleTag = (tag) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    addReview(trip.id, {
      rating,
      tags: selectedTags,
      comment: comment || 'Smooth corridor experience.',
    });
    navigate(`/trips/${trip.id}`);
  };

  return (
    <TravelerShell pageTitle="Rate Corridor Trip">
      <div className="max-w-xl mx-auto rounded-3xl bg-white border border-[#DDE4F0] p-7 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 text-[#0F7855] px-3 py-1 text-xs font-bold">
            Trip Completed
          </span>
          <h2 className="text-2xl font-extrabold text-[#0C1A3A]">
            How was your {trip.origin} → {trip.destination} journey?
          </h2>
          <p className="text-sm text-[#4B5B7C]">
            Your feedback improves ETA forecasts and operator safety scores across Nigeria.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="flex justify-center gap-2">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setRating(n)}
                aria-label={`${n} stars`}
                className="p-2 rounded-xl hover:bg-[#F5F7FB] cursor-pointer"
              >
                <Star
                  className={`w-8 h-8 ${
                    n <= rating ? 'text-amber-400 fill-amber-400' : 'text-slate-300'
                  }`}
                />
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-2 justify-center">
            {ASPECT_TAGS.map((tag) => {
              const active = selectedTags.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleTag(tag)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold border cursor-pointer ${
                    active
                      ? 'bg-[#082052] text-white border-[#082052]'
                      : 'bg-[#F5F7FB] text-[#4B5B7C] border-[#DDE4F0]'
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>

          <div>
            <label htmlFor="rev-comment" className="block text-xs font-bold mb-1">
              Optional corridor notes
            </label>
            <textarea
              id="rev-comment"
              rows={3}
              placeholder="Share road conditions or operator experience..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2.5 text-sm"
            />
          </div>

          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-[#014BAA] text-white text-sm font-bold hover:bg-[#0029FF] cursor-pointer"
          >
            Submit feedback
          </button>
        </form>
      </div>
    </TravelerShell>
  );
}
