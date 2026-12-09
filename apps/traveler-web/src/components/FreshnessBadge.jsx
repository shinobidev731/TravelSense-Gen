import { RefreshCw } from 'lucide-react';

export function FreshnessBadge({ label = 'Updated 10 min ago' }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-semibold text-[#0F7855]">
      <RefreshCw className="w-3 h-3" aria-hidden="true" />
      {label}
    </span>
  );
}

const STATUS_MAP = {
  Planned: 'bg-[#EBF2FF] text-[#014BAA] border-[#C7DAFF]',
  'In progress': 'bg-emerald-50 text-[#0F7855] border-emerald-200',
  Completed: 'bg-slate-100 text-[#4B5B7C] border-slate-200',
  Draft: 'bg-amber-50 text-[#8A4E05] border-amber-200',
  Confirmed: 'bg-emerald-50 text-[#0F7855] border-emerald-200',
  Cancelled: 'bg-red-50 text-[#B3261E] border-red-200',
  Clear: 'bg-emerald-50 text-[#0F7855] border-emerald-200',
  Caution: 'bg-amber-50 text-[#8A4E05] border-amber-200',
  Critical: 'bg-red-50 text-[#B3261E] border-red-200',
  Info: 'bg-[#EBF2FF] text-[#014BAA] border-[#C7DAFF]',
};

export function StatusBadge({ status }) {
  const cls = STATUS_MAP[status] || STATUS_MAP.Info;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cls}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current" aria-hidden="true" />
      {status}
    </span>
  );
}
