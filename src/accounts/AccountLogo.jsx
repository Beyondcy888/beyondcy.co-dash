// An account as a small round tile: its logo on dark glass (the logos are made for a dark background),
// or its first letter when there is no logo yet.
import { brandStyle } from '../config/brandStyle.js';

const BASE = import.meta.env.BASE_URL;

export function AccountLogo({ id, name, size = 34 }) {
  const { logo, color, ratio } = brandStyle(id);
  // wide or tall, a logo's corners stay inside the circle
  const width = Math.round((size * 0.82 * ratio) / Math.hypot(1, ratio));
  return (
    <span className="acc-logo" style={{ '--size': `${size}px`, '--logo': `${width}px`, '--brand': color }} aria-hidden="true">
      {logo ? <img src={`${BASE}${logo}`} alt="" decoding="async" draggable={false} /> : <span>{(name ?? '?').charAt(0)}</span>}
    </span>
  );
}

/** The first three of all accounts, one over the other */
export function AccountStack({ accounts, size = 34 }) {
  return (
    <span className="acc-stack" aria-hidden="true">
      {accounts.slice(0, 3).map((a) => (
        <AccountLogo key={a.id} id={a.id} name={a.name} size={size} />
      ))}
    </span>
  );
}
