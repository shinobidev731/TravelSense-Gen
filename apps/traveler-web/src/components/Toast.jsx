import { CheckCircle2, Info, AlertTriangle } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function Toast() {
  const { toast } = useApp();

  if (!toast) {
    return <div className="visually-hidden" aria-live="polite" />;
  }

  const styles =
    toast.tone === 'error'
      ? 'bg-[#B3261E] text-white'
      : toast.tone === 'info'
      ? 'bg-[#082052] text-white'
      : 'bg-[#0F7855] text-white';

  const Icon =
    toast.tone === 'error'
      ? AlertTriangle
      : toast.tone === 'info'
      ? Info
      : CheckCircle2;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-50 animate-page-enter"
    >
      <div
        className={`flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg text-sm font-medium ${styles}`}
      >
        <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>{toast.message}</span>
      </div>
    </div>
  );
}
