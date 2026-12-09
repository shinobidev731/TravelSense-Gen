import { useMemo, useState } from 'react';
import {
  CreditCard,
  Building2,
  Copy,
  AlertCircle,
  Printer,
  ImageDown,
} from 'lucide-react';
import {
  buildCombinedTicketAndReceiptSvg,
  buildReceiptSvgString,
  buildTicketSvgString,
  downloadSvgAsPng,
  printTicketAndReceiptPdf,
} from '../utils/ticketSvg';

export function PaymentCheckpoint({
  amount,
  defaultHolder = '',
  submitLabel = 'Confirm Payment & Generate Ticket',
  onBack,
  onPay,
  showToast,
}) {
  const [method, setMethod] = useState('Card');

  // Card inputs
  const [cardHolder, setCardHolder] = useState(defaultHolder);
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');

  // Bank transfer inputs
  const [senderName, setSenderName] = useState(defaultHolder);
  const [transferConfirmed, setTransferConfirmed] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const bankDetails = useMemo(
    () => ({
      bankName: 'Providus Bank PLC',
      accountNumber: '9920148372',
      accountName: 'TravelSense Mobility Escrow Nig. Ltd',
      reference: `TS-TRF-${String(amount || 7500).slice(0, 4)}91`,
    }),
    [amount]
  );

  const handleCardNumberChange = (val) => {
    const digits = val.replace(/\D/g, '').slice(0, 16);
    const grouped = digits.replace(/(.{4})/g, '$1 ').trim();
    setCardNumber(grouped);
  };

  const handleExpiryChange = (val) => {
    const digits = val.replace(/\D/g, '').slice(0, 4);
    if (digits.length >= 3) {
      setCardExpiry(`${digits.slice(0, 2)}/${digits.slice(2)}`);
    } else {
      setCardExpiry(digits);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (method === 'Card') {
      const digits = cardNumber.replace(/\s+/g, '');
      if (!cardHolder.trim() || digits.length < 12 || cardExpiry.length < 4 || cardCvv.length < 3) {
        setError('Please enter complete cardholder name, valid card number, expiry (MM/YY), and CVV.');
        return;
      }
      setSubmitting(true);
      try {
        await onPay({
          paymentMethod: 'Card',
          paymentSummary: `Card •••• ${digits.slice(-4)}`,
          payerName: cardHolder.trim(),
        });
      } finally {
        setSubmitting(false);
      }
    } else {
      if (!senderName.trim()) {
        setError('Enter the sender account name used for the bank transfer.');
        return;
      }
      if (!transferConfirmed) {
        setError('Tick the confirmation box once you have transferred the exact amount.');
        return;
      }
      setSubmitting(true);
      try {
        await onPay({
          paymentMethod: 'Bank Transfer',
          paymentSummary: `${bankDetails.bankName} · Acct ${bankDetails.accountNumber} · Ref ${bankDetails.reference}`,
          payerName: senderName.trim(),
        });
      } finally {
        setSubmitting(false);
      }
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => {
            setMethod('Card');
            setError('');
          }}
          className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
            method === 'Card'
              ? 'border-[#014BAA] bg-[#EBF2FF] text-[#082052] ring-2 ring-[#014BAA]/15'
              : 'border-[#DDE4F0] bg-white text-[#4B5B7C]'
          }`}
        >
          <CreditCard className="w-5 h-5 shrink-0 text-[#014BAA]" aria-hidden="true" />
          <div>
            <span className="text-xs font-extrabold block">Debit / Credit Card</span>
            <span className="text-[11px] opacity-80">Verve, Mastercard, Visa</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setMethod('Bank Transfer');
            setError('');
          }}
          className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
            method === 'Bank Transfer'
              ? 'border-[#014BAA] bg-[#EBF2FF] text-[#082052] ring-2 ring-[#014BAA]/15'
              : 'border-[#DDE4F0] bg-white text-[#4B5B7C]'
          }`}
        >
          <Building2 className="w-5 h-5 shrink-0 text-[#0F7855]" aria-hidden="true" />
          <div>
            <span className="text-xs font-extrabold block">Bank Transfer</span>
            <span className="text-[11px] opacity-80">Instant NIP account details</span>
          </div>
        </button>
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-[#B3261E] flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {error}
        </div>
      )}

      {method === 'Card' ? (
        <div className="rounded-2xl border border-[#DDE4F0] bg-[#F5F7FB] p-4 space-y-3">
          <div>
            <label htmlFor="pay-holder" className="block text-xs font-bold text-[#0C1A3A] mb-1">
              Cardholder Name *
            </label>
            <input
              id="pay-holder"
              type="text"
              required
              autoComplete="cc-name"
              placeholder="e.g. Chioma Eze"
              value={cardHolder}
              onChange={(e) => setCardHolder(e.target.value)}
              className="w-full rounded-xl border border-[#DDE4F0] bg-white px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label htmlFor="pay-cc-num" className="block text-xs font-bold text-[#0C1A3A] mb-1">
              Card Number *
            </label>
            <input
              id="pay-cc-num"
              type="text"
              inputMode="numeric"
              required
              autoComplete="cc-number"
              placeholder="5399 8310 2201 4821"
              value={cardNumber}
              onChange={(e) => handleCardNumberChange(e.target.value)}
              className="w-full rounded-xl border border-[#DDE4F0] bg-white px-3.5 py-2.5 text-sm font-mono"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="pay-exp" className="block text-xs font-bold text-[#0C1A3A] mb-1">
                Expiry Date (MM/YY) *
              </label>
              <input
                id="pay-exp"
                type="text"
                inputMode="numeric"
                required
                autoComplete="cc-exp"
                placeholder="09/28"
                value={cardExpiry}
                onChange={(e) => handleExpiryChange(e.target.value)}
                className="w-full rounded-xl border border-[#DDE4F0] bg-white px-3.5 py-2.5 text-sm font-mono"
              />
            </div>
            <div>
              <label htmlFor="pay-cvv" className="block text-xs font-bold text-[#0C1A3A] mb-1">
                CVV *
              </label>
              <input
                id="pay-cvv"
                type="password"
                inputMode="numeric"
                maxLength={4}
                required
                autoComplete="cc-csc"
                placeholder="123"
                value={cardCvv}
                onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                className="w-full rounded-xl border border-[#DDE4F0] bg-white px-3.5 py-2.5 text-sm font-mono"
              />
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-[#014BAA]/25 bg-[#F5F7FB] p-4 space-y-4">
          <div className="rounded-xl bg-white border border-[#DDE4F0] p-4 space-y-2.5 text-xs">
            <p className="font-extrabold uppercase tracking-wider text-[#014BAA]">
              Dedicated Nigerian Escrow Transfer Account
            </p>
            <div className="flex justify-between gap-2 py-1 border-b border-[#DDE4F0]">
              <span className="text-[#4B5B7C]">Bank Name</span>
              <strong className="text-[#0C1A3A]">{bankDetails.bankName}</strong>
            </div>
            <div className="flex justify-between items-center gap-2 py-1 border-b border-[#DDE4F0]">
              <span className="text-[#4B5B7C]">Account Number</span>
              <div className="flex items-center gap-2">
                <strong className="font-mono text-base text-[#082052]">
                  {bankDetails.accountNumber}
                </strong>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(bankDetails.accountNumber);
                    showToast?.(`Copied account number ${bankDetails.accountNumber}`);
                  }}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#EBF2FF] text-[#014BAA] font-bold cursor-pointer"
                >
                  <Copy className="w-3 h-3" /> Copy
                </button>
              </div>
            </div>
            <div className="flex justify-between gap-2 py-1 border-b border-[#DDE4F0]">
              <span className="text-[#4B5B7C]">Account Name</span>
              <strong className="text-[#0C1A3A] text-right">{bankDetails.accountName}</strong>
            </div>
            <div className="flex justify-between gap-2 py-1 border-b border-[#DDE4F0]">
              <span className="text-[#4B5B7C]">Exact Amount to Transfer</span>
              <strong className="text-sm font-extrabold text-[#0F7855]">
                ₦{Number(amount).toLocaleString()}
              </strong>
            </div>
            <div className="flex justify-between gap-2 pt-1">
              <span className="text-[#4B5B7C]">Transfer Reference</span>
              <strong className="font-mono text-[#014BAA]">{bankDetails.reference}</strong>
            </div>
          </div>

          <div>
            <label htmlFor="pay-sender" className="block text-xs font-bold text-[#0C1A3A] mb-1">
              Sender Account Name *
            </label>
            <input
              id="pay-sender"
              type="text"
              required
              placeholder="Name on your sending bank account"
              value={senderName}
              onChange={(e) => setSenderName(e.target.value)}
              className="w-full rounded-xl border border-[#DDE4F0] bg-white px-3.5 py-2.5 text-sm"
            />
          </div>

          <label className="flex items-center gap-2.5 text-xs font-bold text-[#0C1A3A] cursor-pointer">
            <input
              type="checkbox"
              checked={transferConfirmed}
              onChange={(e) => setTransferConfirmed(e.target.checked)}
              className="w-4 h-4 rounded border-[#DDE4F0] accent-[#0F7855]"
            />
            I have transferred ₦{Number(amount).toLocaleString()} to {bankDetails.accountNumber}
          </label>
        </div>
      )}

      <div className="flex items-center justify-between gap-3 pt-1">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            className="px-4 py-2.5 rounded-xl border border-[#DDE4F0] bg-white text-xs font-bold cursor-pointer"
          >
            ← Back
          </button>
        ) : (
          <div />
        )}
        <button
          type="submit"
          disabled={submitting}
          className="px-6 py-3 rounded-xl bg-[#0F7855] text-white text-sm font-bold hover:bg-emerald-700 cursor-pointer disabled:opacity-60"
        >
          {submitting ? 'Processing Payment...' : `${submitLabel} (₦${Number(amount).toLocaleString()})`}
        </button>
      </div>
    </form>
  );
}

export function TicketReceiptViewer({
  booking,
  showToast,
  activeTab,
  onTabChange,
}) {
  const [internalTab, setInternalTab] = useState('ticket');
  const tab = activeTab ?? internalTab;
  const setTab = (next) => {
    setInternalTab(next);
    onTabChange?.(next);
  };
  const ticketSvg = useMemo(() => buildTicketSvgString(booking), [booking]);
  const receiptSvg = useMemo(() => buildReceiptSvgString(booking), [booking]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl bg-[#F5F7FB] p-1 border border-[#DDE4F0]">
          <button
            type="button"
            onClick={() => setTab('ticket')}
            className={`px-4 py-2 rounded-lg text-xs font-extrabold cursor-pointer ${
              tab === 'ticket' ? 'bg-[#082052] text-white' : 'text-[#4B5B7C]'
            }`}
          >
            Boarding Ticket ({booking.ticketCode})
          </button>
          <button
            type="button"
            onClick={() => setTab('receipt')}
            className={`px-4 py-2 rounded-lg text-xs font-extrabold cursor-pointer ${
              tab === 'receipt' ? 'bg-[#0F7855] text-white' : 'text-[#4B5B7C]'
            }`}
          >
            Payment Receipt ({booking.receiptNumber})
          </button>
        </div>
      </div>

      {/* Rendered Document */}
      <div
        className="rounded-2xl border border-[#DDE4F0] bg-[#F5F7FB] p-3 overflow-x-auto"
        dangerouslySetInnerHTML={{ __html: tab === 'ticket' ? ticketSvg : receiptSvg }}
      />

      {/* Export Toolbar: Save as Image + Save as PDF (both include Ticket + Receipt) */}
      <div className="grid sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => {
            const combined = buildCombinedTicketAndReceiptSvg(booking);
            downloadSvgAsPng(
              combined,
              `TravelSense-Ticket-Receipt-${booking.ticketCode}.png`,
              880,
              1010
            );
            showToast?.('Saved Ticket & Payment Receipt image (PNG)');
          }}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#014BAA] text-white text-xs font-extrabold hover:bg-[#0029FF] cursor-pointer"
        >
          <ImageDown className="w-4 h-4" />
          Save as Image
        </button>

        <button
          type="button"
          onClick={() => printTicketAndReceiptPdf(booking)}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#082052] text-white text-xs font-extrabold hover:bg-[#103275] cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          Save as PDF
        </button>
      </div>
    </div>
  );
}
