import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bus,
  XCircle,
  Clock,
  CreditCard,
  ShieldCheck,
  CheckCircle2,
  Receipt,
  Ticket,
} from 'lucide-react';
import { TravelerShell } from '../components/TravelerShell';
import { useApp } from '../context/AppContext';
import { Modal } from '../components/Modal';
import { PaymentCheckpoint, TicketReceiptViewer } from '../components/PaymentCheckpoint';

export function BookingPage() {
  const { id } = useParams();
  const location = useLocation();
  const { trips, bookings, schedules, user, createBooking, cancelBooking, showToast } = useApp();

  const trip = trips.find((t) => t.id === id) || trips[0];
  const existingBooking = bookings.find(
    (b) =>
      (b.id === location.state?.bookingId || b.tripId === trip?.id) &&
      b.status === 'Confirmed'
  );

  const matchingSchedules = trip
    ? schedules.filter(
        (s) =>
          s.origin?.toLowerCase() === trip.origin?.toLowerCase() &&
          s.destination?.toLowerCase() === trip.destination?.toLowerCase()
      )
    : schedules;
  const availableSchedules = matchingSchedules.length > 0 ? matchingSchedules : schedules;

  const [step, setStep] = useState(existingBooking ? 3 : 0);
  const [selectedScheduleId, setSelectedScheduleId] = useState(
    () => availableSchedules[0]?.id || ''
  );
  const [selectedSeat, setSelectedSeat] = useState('');
  const [passengerName, setPassengerName] = useState(user.name || '');
  const [passengerPhone, setPassengerPhone] = useState(user.phone || '');
  const [issuedBooking, setIssuedBooking] = useState(existingBooking || null);
  const [paymentSuccessOpen, setPaymentSuccessOpen] = useState(() =>
    Boolean(location.state?.justPaid)
  );
  const [viewerTab, setViewerTab] = useState('ticket');
  const [cancelOpen, setCancelOpen] = useState(false);

  const selectedSch =
    availableSchedules.find((s) => s.id === selectedScheduleId) ||
    availableSchedules[0] ||
    null;

  const activeBooking = existingBooking || issuedBooking;
  const serviceFee = 350;

  const seatLabels = selectedSch
    ? Array.from({ length: selectedSch.totalSeats || 14 }, (_, idx) => {
        const row = Math.floor(idx / 2) + 1;
        const col = idx % 2 === 0 ? 'A' : 'B';
        return `${row}${col}`;
      })
    : [];

  const handleConfirmPayment = async (paymentPayload) => {
    if (!selectedSch) return;
    const chosenSeat =
      selectedSeat ||
      seatLabels.find((s) => !(selectedSch.occupiedSeats || []).includes(s)) ||
      '1A';

    const created = await createBooking({
      tripId: trip?.id,
      scheduleId: selectedSch.id,
      seat: chosenSeat,
      passengerName: passengerName || user.name,
      passengerPhone: passengerPhone || user.phone,
      ...paymentPayload,
    });
    setIssuedBooking(created);
    setPaymentSuccessOpen(true);
  };

  return (
    <TravelerShell pageTitle="Book Dispatched Bus">
      <div className="space-y-6">
        <Link
          to={trip ? `/trips/${trip.id}` : '/trips'}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#4B5B7C] hover:text-[#0C1A3A]"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Back to trip overview
        </Link>

        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-5">
            {step < 3 && (
              <div className="grid grid-cols-3 gap-2">
                {['1. Dispatched Coach', '2. Passenger & Seat', '3. Card / Bank Payment'].map((lbl, idx) => (
                  <div
                    key={lbl}
                    className={`rounded-xl border px-3 py-2.5 text-xs font-bold ${
                      step === idx
                        ? 'bg-[#082052] text-white border-[#082052]'
                        : step > idx
                        ? 'bg-emerald-50 text-[#0F7855] border-emerald-200'
                        : 'bg-white text-[#4B5B7C] border-[#DDE4F0]'
                    }`}
                  >
                    {lbl}
                  </div>
                ))}
              </div>
            )}

            {step === 0 && (
              <div className="space-y-3">
                {availableSchedules.length === 0 ? (
                  <div className="rounded-3xl bg-white border border-[#DDE4F0] p-10 text-center space-y-3">
                    <Bus className="w-10 h-10 text-[#014BAA] mx-auto" />
                    <h2 className="text-lg font-extrabold text-[#0C1A3A]">
                      No dispatched buses available yet
                    </h2>
                    <p className="text-sm text-[#4B5B7C] max-w-md mx-auto">
                      Register an operator &amp; fleet vehicle on the Provider Portal (localhost:5174) and dispatch a bus to see live schedules here.
                    </p>
                  </div>
                ) : (
                  availableSchedules.map((sch) => {
                    const chosen = sch.id === (selectedSch?.id || '');
                    const remaining = Math.max(0, (sch.totalSeats || 14) - (sch.bookedSeats || 0));
                    return (
                      <div
                        key={sch.id}
                        onClick={() => setSelectedScheduleId(sch.id)}
                        className={`rounded-2xl border p-5 transition-all cursor-pointer ${
                          chosen
                            ? 'bg-white border-[#014BAA] ring-2 ring-[#014BAA]/15'
                            : 'bg-white border-[#DDE4F0] hover:bg-[#F5F7FB]'
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="flex items-start gap-3">
                            <div className="w-11 h-11 rounded-xl bg-[#082052] text-white font-extrabold text-xs flex items-center justify-center shrink-0">
                              {sch.operatorCode || 'BUS'}
                            </div>
                            <div>
                              <h2 className="text-base font-extrabold text-[#0C1A3A]">
                                {sch.operatorName} — {sch.route}
                              </h2>
                              <p className="text-xs text-[#4B5B7C] mt-0.5">
                                Vehicle: <strong>{sch.brandName}</strong> ({sch.plateNumber}) · Driver: {sch.driverName}
                              </p>
                              <div className="flex flex-wrap items-center gap-3 mt-2 text-xs">
                                <span className="inline-flex items-center gap-1 font-bold text-[#014BAA]">
                                  <Clock className="w-3.5 h-3.5" />
                                  {sch.date} · {sch.departureTime}
                                </span>
                                <span className="font-semibold text-[#0F7855]">
                                  {remaining} seats open
                                </span>
                              </div>
                            </div>
                          </div>
                          <div className="text-right">
                            <span className="text-xl font-extrabold text-[#082052]">
                              ₦{Number(sch.fare).toLocaleString()}
                            </span>
                            <span className="block text-[11px] text-[#4B5B7C]">per seat</span>
                          </div>
                        </div>

                        {chosen && remaining > 0 && (
                          <div className="mt-4 pt-4 border-t border-[#DDE4F0] flex justify-end">
                            <button
                              type="button"
                              onClick={() => setStep(1)}
                              className="px-5 py-2.5 rounded-xl bg-[#014BAA] text-white text-xs font-bold hover:bg-[#0029FF] cursor-pointer"
                            >
                              Continue to Seat Selection →
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {step === 1 && selectedSch && (
              <div className="rounded-3xl bg-white border border-[#DDE4F0] p-6 space-y-5">
                <h2 className="text-lg font-extrabold text-[#0C1A3A]">Passenger Details &amp; Coach Seat</h2>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="bk-pax" className="block text-xs font-bold mb-1">Full name on manifest</label>
                    <input
                      id="bk-pax"
                      type="text"
                      value={passengerName}
                      onChange={(e) => setPassengerName(e.target.value)}
                      className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="bk-phone" className="block text-xs font-bold mb-1">Mobile phone</label>
                    <input
                      id="bk-phone"
                      type="tel"
                      value={passengerPhone}
                      onChange={(e) => setPassengerPhone(e.target.value)}
                      className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2.5 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <p className="text-xs font-bold text-[#0C1A3A] mb-2">
                    Select Coach Seat ({selectedSch.brandName} · {selectedSch.plateNumber})
                  </p>
                  <div className="max-w-xs mx-auto bg-[#F5F7FB] border border-[#DDE4F0] rounded-2xl p-4">
                    <div className="grid grid-cols-2 gap-3">
                      {seatLabels.map((seat) => {
                        const taken = (selectedSch.occupiedSeats || []).includes(seat);
                        const chosen = selectedSeat === seat;
                        return (
                          <button
                            key={seat}
                            type="button"
                            disabled={taken}
                            onClick={() => setSelectedSeat(seat)}
                            className={`py-2.5 rounded-xl text-xs font-bold border transition-colors ${
                              taken
                                ? 'bg-slate-200 border-slate-300 text-slate-400 cursor-not-allowed'
                                : chosen
                                ? 'bg-[#014BAA] text-white border-[#014BAA] cursor-pointer'
                                : 'bg-white border-[#DDE4F0] text-[#0C1A3A] hover:border-[#014BAA] cursor-pointer'
                            }`}
                          >
                            Seat {seat} {taken ? '(Taken)' : ''}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="flex justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => setStep(0)}
                    className="px-4 py-2.5 rounded-xl border border-[#DDE4F0] text-xs font-bold cursor-pointer"
                  >
                    ← Change bus
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="px-5 py-2.5 rounded-xl bg-[#014BAA] text-white text-xs font-bold cursor-pointer"
                  >
                    Continue to Payment →
                  </button>
                </div>
              </div>
            )}

            {step === 2 && selectedSch && (
              <div className="rounded-3xl bg-white border border-[#DDE4F0] p-6 space-y-5">
                <div className="flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-[#014BAA]" aria-hidden="true" />
                  <h2 className="text-lg font-extrabold text-[#0C1A3A]">Payment Checkpoint</h2>
                </div>

                <PaymentCheckpoint
                  amount={Number(selectedSch.fare) + serviceFee}
                  defaultHolder={passengerName || user.name}
                  submitLabel="Complete Payment & Generate SVG Ticket"
                  onBack={() => setStep(1)}
                  onPay={handleConfirmPayment}
                  showToast={showToast}
                />
              </div>
            )}

            {step === 3 && activeBooking && !paymentSuccessOpen && (
              <div className="rounded-3xl bg-white border border-[#DDE4F0] p-6 space-y-6 shadow-sm">
                <TicketReceiptViewer
                  booking={activeBooking}
                  activeTab={viewerTab}
                  onTabChange={setViewerTab}
                  showToast={showToast}
                />

                <div className="pt-4 border-t border-[#DDE4F0] flex flex-wrap items-center justify-between gap-3 text-xs">
                  <span className="text-[#4B5B7C]">
                    Paid via <strong>{activeBooking.paymentSummary || activeBooking.paymentMethod}</strong> · Receipt <strong>{activeBooking.receiptNumber}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setCancelOpen(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-red-200 bg-red-50 text-[#B3261E] font-bold cursor-pointer"
                  >
                    <XCircle className="w-4 h-4" aria-hidden="true" />
                    Cancel booking
                  </button>
                </div>
              </div>
            )}
          </div>

          <aside className="lg:col-span-4 rounded-3xl bg-white border border-[#DDE4F0] p-6 space-y-4 lg:sticky lg:top-24">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#082052]">
              <Bus className="w-4 h-4 text-[#014BAA]" aria-hidden="true" />
              Dispatched Coach Summary
            </div>
            {selectedSch || activeBooking ? (
              <>
                <div className="space-y-2.5 text-sm border-b border-[#DDE4F0] pb-4">
                  <div className="flex justify-between gap-2">
                    <span className="text-[#4B5B7C]">Route</span>
                    <span className="font-bold text-[#0C1A3A] text-right">{activeBooking?.route || selectedSch.route}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#4B5B7C]">Plate No.</span>
                    <span className="font-bold text-[#082052]">{activeBooking?.plateNumber || selectedSch.plateNumber}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#4B5B7C]">Driver</span>
                    <span className="font-bold text-[#0C1A3A]">{activeBooking?.driverName || selectedSch.driverName}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#4B5B7C]">Seat</span>
                    <span className="font-bold text-[#014BAA]">
                      {activeBooking?.seat || selectedSeat || 'Auto-select'}
                    </span>
                  </div>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#4B5B7C]">Coach fare</span>
                    <span className="font-bold">₦{Number(activeBooking?.fare || selectedSch.fare).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#4B5B7C]">Manifest protection fee</span>
                    <span className="font-bold">₦{serviceFee.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-base font-extrabold text-[#082052] pt-2 border-t border-[#DDE4F0]">
                    <span>Total</span>
                    <span>₦{(Number(activeBooking?.fare || selectedSch.fare) + serviceFee).toLocaleString()}</span>
                  </div>
                </div>
              </>
            ) : (
              <p className="text-xs text-[#4B5B7C] flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#014BAA] shrink-0" />
                Waiting for an operator dispatch schedule.
              </p>
            )}
          </aside>
        </div>
      </div>

      {/* Payment Successful Popup Screen (shown immediately after payment before viewing ticket/receipt) */}
      <Modal
        open={paymentSuccessOpen && Boolean(activeBooking)}
        onClose={() => {
          setPaymentSuccessOpen(false);
          setStep(3);
        }}
        title="Payment Successful!"
        description="Your coach reservation is confirmed and synced with the terminal operator."
        closeOnBackdrop={false}
        footer={
          <div className="w-full grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                setViewerTab('receipt');
                setPaymentSuccessOpen(false);
                setStep(3);
              }}
              className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl border border-[#DDE4F0] bg-white text-[#082052] text-xs font-extrabold hover:bg-[#F5F7FB] cursor-pointer"
            >
              <Receipt className="w-4 h-4 text-[#0F7855]" aria-hidden="true" />
              View Payment Receipt
            </button>
            <button
              type="button"
              autoFocus
              onClick={() => {
                setViewerTab('ticket');
                setPaymentSuccessOpen(false);
                setStep(3);
              }}
              className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#014BAA] text-white text-xs font-extrabold hover:bg-[#0029FF] cursor-pointer"
            >
              <Ticket className="w-4 h-4" aria-hidden="true" />
              View E-Ticket
            </button>
          </div>
        }
      >
        {activeBooking && (
          <div className="text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-emerald-50 border-2 border-emerald-200 text-[#0F7855] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-9 h-9" aria-hidden="true" />
            </div>
            <div>
              <p className="text-2xl font-extrabold text-[#082052]">
                ₦{Number(activeBooking.total).toLocaleString()}
              </p>
              <p className="text-xs text-[#4B5B7C] mt-1">
                Paid via <strong>{activeBooking.paymentSummary || activeBooking.paymentMethod}</strong>
              </p>
            </div>
            <div className="rounded-2xl bg-[#F5F7FB] border border-[#DDE4F0] p-4 grid grid-cols-2 gap-3 text-left text-xs">
              <div>
                <span className="text-[#4B5B7C] block">E-Ticket Code</span>
                <strong className="font-mono text-sm text-[#014BAA]">{activeBooking.ticketCode}</strong>
              </div>
              <div>
                <span className="text-[#4B5B7C] block">Receipt Ref</span>
                <strong className="font-mono text-sm text-[#0F7855]">{activeBooking.receiptNumber}</strong>
              </div>
              <div>
                <span className="text-[#4B5B7C] block">Vehicle Plate</span>
                <strong className="font-mono text-[#082052]">{activeBooking.plateNumber}</strong>
              </div>
              <div>
                <span className="text-[#4B5B7C] block">Seat</span>
                <strong className="text-[#0C1A3A]">{activeBooking.seat}</strong>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        title="Cancel this coach booking?"
        description="Seat will immediately be freed for other travelers and updated in Provider Portal."
        footer={
          <>
            <button
              type="button"
              autoFocus
              onClick={() => setCancelOpen(false)}
              className="px-4 py-2 rounded-xl border border-[#DDE4F0] text-sm font-bold cursor-pointer"
            >
              Keep ticket
            </button>
            <button
              type="button"
              onClick={async () => {
                if (activeBooking) await cancelBooking(activeBooking.id);
                setIssuedBooking(null);
                setCancelOpen(false);
                setStep(0);
              }}
              className="px-4 py-2 rounded-xl bg-[#B3261E] text-white text-sm font-bold cursor-pointer"
            >
              Confirm cancel
            </button>
          </>
        }
      >
        <p className="text-sm text-[#4B5B7C]">
          Refunds settle back to your original payment method.
        </p>
      </Modal>
    </TravelerShell>
  );
}
