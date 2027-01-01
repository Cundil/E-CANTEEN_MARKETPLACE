'use client';

import { CheckCircle2, X } from 'lucide-react';

export function WaToast({
  title,
  message,
  onClose,
}: {
  title: string;
  message: string;
  onClose: () => void;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-4 top-4 z-50 mx-auto max-w-md rounded-2xl border border-[#86EFAC] bg-[#DCFCE7] p-4 text-[#15803D] shadow-floating"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#15803D]" strokeWidth={2} />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <p className="text-sm font-bold text-[#14532D]">{title}</p>
              <span className="rounded-full bg-white/80 px-2 py-0.5 text-[11px] font-semibold text-[#15803D]">
                Baru Saja
              </span>
            </div>
            <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-[#166534]">
              {message}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup notifikasi"
          className="rounded-full p-1 text-[#15803D] hover:bg-white/60"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
