// The dashboard's period (update v10, file 04): presets, the custom range, labels and comparisons. Pure functions.
// A preset always covers whole months, so targets apply and the database compares a running month with the same
// days of the month before (dash_period in 15_update_v10.sql).
import { daysInMonth, shiftMonth } from './time.js';

const SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const first = (month) => `${month}-01`;
const last = (month) => `${month}-${String(daysInMonth(month)).padStart(2, '0')}`;
const DAY = /^20\d{2}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

export const PRESETS = [
  { id: 'this', label: 'This month' },
  { id: 'last', label: 'Last month' },
  { id: 'q', label: 'Last 3 months' },
  { id: 'ytd', label: 'Year to date' },
  { id: 'custom', label: 'Custom range' },
];

/** { id, from, to } for a preset; `today` is the WIB date. "Last 3 months" = the three finished months. */
export function presetRange(id, today) {
  const month = today.slice(0, 7);
  if (id === 'this') return { id, from: first(month), to: last(month) };
  if (id === 'q') return { id, from: first(shiftMonth(month, -3)), to: last(shiftMonth(month, -1)) };
  if (id === 'ytd') return { id, from: `${month.slice(0, 4)}-01-01`, to: last(month) };
  return { id: 'last', from: first(shiftMonth(month, -1)), to: last(shiftMonth(month, -1)) };
}

/** Reads ?p=last or ?from=2026-11-01&to=2026-11-15; anything odd falls back to "Last month". */
export function periodFromUrl(params, today) {
  const from = params.get('from');
  const to = params.get('to');
  if (DAY.test(from ?? '') && DAY.test(to ?? '') && from <= to && to <= last(today.slice(0, 7)) && from >= '2020-01-01') return { id: 'custom', from, to };
  const id = params.get('p');
  return presetRange(PRESETS.some((p) => p.id === id && id !== 'custom') ? id : 'last', today);
}
export const periodToUrl = (p) => (p.id === 'custom' ? { from: p.from, to: p.to } : { p: p.id });

const part = (d) => ({ y: d.slice(0, 4), m: SHORT[Number(d.slice(5, 7)) - 1], d: String(Number(d.slice(8, 10))) });

/** '1 - 31 Oct 2026', '1 Aug - 31 Oct 2026', '28 Dec 2025 - 3 Jan 2026', '5 Nov 2026' (with an en dash). */
export function rangeLabel(from, to) {
  const a = part(from);
  const b = part(to);
  if (from === to) return `${a.d} ${a.m} ${a.y}`;
  if (a.y !== b.y) return `${a.d} ${a.m} ${a.y} \u2013 ${b.d} ${b.m} ${b.y}`;
  if (a.m !== b.m) return `${a.d} ${a.m} \u2013 ${b.d} ${b.m} ${b.y}`;
  return `${a.d} \u2013 ${b.d} ${a.m} ${a.y}`;
}
export const dayLabel = (d) => rangeLabel(d, d);

/** What "Showing ..." says: a running month ends today. */
export function shownLabel(p, today) {
  return rangeLabel(p.from, p.from <= today && p.to > today ? today : p.to);
}

// ------------------------------------------------------------------ numbers (Indonesian notation, as format.js)
const nf = (digits) => new Intl.NumberFormat('id-ID', { maximumFractionDigits: digits });

/** null -> '\u2013'; 89200 -> '89.200' */
export const showNum = (n) => (n == null ? '\u2013' : nf(0).format(n));
/** 7.62 -> '7,62%'; null -> '\u2013' */
export const showPct = (n, digits = 2) => (n == null ? '\u2013' : `${nf(digits).format(n)}%`);

/** Money in two parts, as the cards show it: 30200000 -> { value: 'Rp30,2', unit: 'Mio' }; 2250 -> { value: 'Rp2.250', unit: '' } */
export function moneyParts(n) {
  if (n == null) return { value: '\u2013', unit: '' };
  if (Math.abs(n) >= 1e9) return { value: `Rp${nf(2).format(n / 1e9)}`, unit: 'Bn' };
  if (Math.abs(n) >= 1e6) return { value: `Rp${nf(1).format(n / 1e6)}`, unit: 'Mio' };
  return { value: `Rp${nf(0).format(n)}`, unit: '' };
}
export const showMoney = (n) => Object.values(moneyParts(n)).filter(Boolean).join(' ');

/**
 * The change against the previous period: { text: '\u2191 26,7%', tone: 'good' | 'bad' | 'neutral' } or null (nothing to compare).
 * `goodWhen`: 'up' (views, leads), 'down' (cost per lead) or 'none' (spend).
 */
export function change(now, prev, goodWhen = 'up') {
  if (now == null || prev == null || prev === 0) return null;
  const pct = ((now - prev) / Math.abs(prev)) * 100;
  if (Math.abs(pct) < 0.05) return { text: '0%', tone: 'neutral' };
  const up = pct > 0;
  const tone = goodWhen === 'none' ? 'neutral' : (goodWhen === 'up') === up ? 'good' : 'bad';
  return { text: `${up ? '\u2191' : '\u2193'} ${nf(Math.abs(pct) >= 1000 ? 0 : 1).format(Math.abs(pct))}%`, tone };
}

/** The bar and the text under a card: { width: 0..100, text: '59%' } or null without a target. */
export function towards(now, target) {
  if (now == null || !(target > 0)) return null;
  const pct = (now / target) * 100;
  return { width: Math.min(100, Math.max(0, pct)), text: `${Math.round(pct)}%` };
}
