import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

/**
 * Accessible native <dialog> Modal adhering to Modern Web Guidance:
 * - Uses top-layer showModal() rather than synthetic overlays
 * - Supports Escape, close button, and click-outside dismissal (closedby="any" + pointer fallback)
 * - Prevents background scroll chaining via CSS overscroll-behavior: contain
 */
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  maxWidth = 'max-w-lg',
  closeOnBackdrop = true,
}) {
  const dialogRef = useRef(null);
  const pressedOutsideRef = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      onClose?.();
    };

    const isOutside = (e) => {
      const rect = dialog.getBoundingClientRect();
      return (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      );
    };

    const handlePointerDown = (e) => {
      if (!closeOnBackdrop) return;
      pressedOutsideRef.current = isOutside(e);
    };

    const handlePointerUp = (e) => {
      if (!closeOnBackdrop) return;
      if (pressedOutsideRef.current && isOutside(e)) {
        dialog.close();
      }
      pressedOutsideRef.current = false;
    };

    dialog.addEventListener('close', handleClose);
    dialog.addEventListener('pointerdown', handlePointerDown);
    dialog.addEventListener('pointerup', handlePointerUp);
    return () => {
      dialog.removeEventListener('close', handleClose);
      dialog.removeEventListener('pointerdown', handlePointerDown);
      dialog.removeEventListener('pointerup', handlePointerUp);
    };
  }, [onClose, closeOnBackdrop]);

  if (!open) return null;

  const titleId = `modal-title-${(title || 'dialog').toLowerCase().replace(/\W+/g, '-')}`;

  return (
    <dialog
      ref={dialogRef}
      closedby={closeOnBackdrop ? 'any' : 'closerequest'}
      aria-labelledby={titleId}
      className="w-full"
    >
      <div
        className={`w-full ${maxWidth} mx-auto rounded-2xl bg-white border border-[#DDE4F0] shadow-2xl overflow-hidden text-[#0C1A3A]`}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[#DDE4F0]">
          <div>
            <h1 id={titleId} className="text-lg font-bold text-[#0C1A3A]">
              {title}
            </h1>
            {description && (
              <p className="text-xs text-[#4B5B7C] mt-1">{description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close dialog"
            className="p-1.5 rounded-lg text-[#4B5B7C] hover:bg-[#F5F7FB] hover:text-[#0C1A3A] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 max-h-[65dvh] overflow-y-auto">{children}</div>

        {footer && (
          <div className="px-6 py-4 bg-[#F5F7FB] border-t border-[#DDE4F0] flex items-center justify-end gap-2.5">
            {footer}
          </div>
        )}
      </div>
    </dialog>
  );
}
