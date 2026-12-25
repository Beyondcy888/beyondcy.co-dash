import { useId } from 'react';

/** A small "i" with a sentence, for the mouse, the keyboard and a finger. */
export function Hint({ label, children }) {
  const id = useId();
  return (
    <span className="dash-hint">
      <button type="button" aria-label={label} aria-describedby={id}>
        i
      </button>
      <span id={id} role="tooltip">
        {children}
      </span>
    </span>
  );
}
