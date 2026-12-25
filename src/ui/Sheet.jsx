// A bottom sheet for phones: over the whole page, closed by the scrim, the grip's ✕ or Escape.
import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { IconX } from './icons.jsx';

export function Sheet({ label, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const back = document.activeElement;
    if (!ref.current?.contains(back)) ref.current?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      if (back && typeof back.focus === 'function') back.focus();
    };
  }, [onClose]);
  return createPortal(
    <div className="cal-sheet-wrap">
      <div className="cal-sheet-scrim" onClick={onClose} aria-hidden="true" />
      <div ref={ref} className="cal-sheet" role="dialog" aria-modal="true" aria-label={label} tabIndex={-1}>
        <div className="cal-sheet-bar">
          <span className="cal-sheet-grip" aria-hidden="true" />
          <button type="button" className="cal-round cal-sheet-x" onClick={onClose} aria-label="Close">
            <IconX />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}
