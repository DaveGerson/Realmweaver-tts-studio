import React, { useLayoutEffect, useRef } from 'react';

interface StudioDialogProps {
  labelledBy: string;
  children: React.ReactNode;
  onClose: () => void;
  compact?: boolean;
}

// Native modal dialogs make the rest of the studio inert and restore the
// trigger on close. Wrap Tab at the edges so it stays in the dialog too.
export function StudioDialog({ labelledBy, children, onClose, compact }: StudioDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  function wrapTab(event: React.KeyboardEvent<HTMLDialogElement>) {
    if (event.key !== 'Tab') return;
    const stops = Array.from(event.currentTarget.querySelectorAll<HTMLElement>(
      'button, a[href], input, textarea, select, [tabindex]'
    )).filter(el => el.tabIndex >= 0 && !el.matches(':disabled') && el.getClientRects().length);
    const first = stops[0];
    const last = stops.at(-1);
    if (first && last && document.activeElement === (event.shiftKey ? first : last)) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    }
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      onCancel={event => { event.preventDefault(); onClose(); }}
      onKeyDown={wrapTab}
      className={`m-auto w-[calc(100%-2rem)] bg-transparent text-slate-100 backdrop:bg-black/75 backdrop:backdrop-blur-sm ${compact ? 'max-w-lg' : 'max-w-2xl'}`}
    >
      {children}
    </dialog>
  );
}
