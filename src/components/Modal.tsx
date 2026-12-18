import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

interface Props {
  title: string;
  onClose: () => void;
  children: ReactNode;
  /** Take the whole screen (for long lists). */
  fullHeight?: boolean;
}

/** Bottom sheet: easy to reach with one hand. */
export default function Modal({ title, onClose, children, fullHeight }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center" role="presentation">
      <div className="absolute inset-0 bg-black/70" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`pb-safe relative flex w-full max-w-xl flex-col rounded-t-3xl bg-neutral-900 shadow-2xl ${
          fullHeight ? 'h-[92dvh]' : 'max-h-[92dvh]'
        }`}
      >
        <div className="flex items-center justify-between gap-2 px-4 pt-3 pb-2">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="flex size-11 items-center justify-center rounded-full text-2xl text-neutral-400 active:bg-surface-2"
            aria-label="Cerrar"
          >
            ×
          </button>
        </div>
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pb-4 [&>*]:shrink-0">
          {children}
        </div>
      </div>
    </div>,
    document.body,
  );
}
