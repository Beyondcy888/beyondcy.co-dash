// The words around the dashboard's numbers (update v10, file 04): what a period is called, "Updated …",
// big numbers in two parts. Pure functions; period.js holds the presets and the number formats.
import { presetRange, rangeLabel, showNum } from './period.js';
import { daysInMonth, monthLabel, shiftMonth, TZ } from './time.js';

const twoDigits = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 });
const monthOf = (day) => day.slice(0, 7);
const lastDay = (month) => `${month}-${String(daysInMonth(month)).padStart(2, '0')}`;

/** What a period is called in a sentence: 'November 2026' for one whole month, else '5 – 12 Nov 2026'. */
export function periodName({ from, to }) {
  const month = monthOf(from);
  return from === `${month}-01` && to === lastDay(month) ? monthLabel(month) : rangeLabel(from, to);
}

/** The period that shows one whole month; a preset when there is one, so the address stays short. */
export function monthPeriod(month, today) {
  const preset = ['this', 'last'].map((id) => presetRange(id, today)).find((p) => monthOf(p.from) === month);
  return preset ?? { id: 'custom', from: `${month}-01`, to: lastDay(month) };
}

/** The month to offer when a period is empty: the newest one with numbers, unless the period already covers it. */
export function otherMonth(dataTo, { from, to }) {
  if (!dataTo || (dataTo >= from && dataTo <= to)) return null;
  return monthOf(dataTo);
}

/** 'September – October 2026', 'December 2025 – January 2026', 'October 2026'; days like '2026-10-01' */
export function monthSpan(first, last) {
  const [a, b] = [first ?? last, last ?? first].map(monthOf);
  if (a === b) return monthLabel(a);
  return `${a.slice(0, 4) === b.slice(0, 4) ? monthLabel(a).split(' ')[0] : monthLabel(a)} – ${monthLabel(b)}`;
}

const stamp = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const stampParts = (value) => Object.fromEntries(stamp.formatToParts(new Date(value)).map((p) => [p.type, p.value.replace('Sept', 'Sep')]));

/** '22 Dec 2026, 14:05 WIB' for a moment (an ISO text or milliseconds) */
export function stampLabel(value) {
  const p = stampParts(value);
  return `${p.day} ${p.month} ${p.year}, ${p.hour}:${p.minute} WIB`;
}

/** '22 Dec' this year, '22 Dec 2025' for an older one */
export function stampDay(value, today) {
  const p = stampParts(value);
  return p.year === today.slice(0, 4) ? `${p.day} ${p.month}` : `${p.day} ${p.month} ${p.year}`;
}

/** Out of `updated` of an answer: the newest upload of these parts, and the newest day they have numbers for. */
export function newest(updated, parts) {
  const rows = parts.map((part) => updated?.[part]).filter(Boolean);
  const at = rows.map((r) => r.at).filter(Boolean).sort((a, b) => Date.parse(b) - Date.parse(a));
  const days = rows.map((r) => r.data_to).filter(Boolean).sort();
  return { at: at[0] ?? null, dataTo: days.at(-1) ?? null };
}

/** A count for a big card: 1840000 -> { value: '1,84', unit: 'Mio' }; 89200 -> { value: '89.200', unit: '' } */
export function numParts(n) {
  if (n != null && Math.abs(n) >= 1e9) return { value: twoDigits.format(n / 1e9), unit: 'Bn' };
  if (n != null && Math.abs(n) >= 1e6) return { value: twoDigits.format(n / 1e6), unit: 'Mio' };
  return { value: showNum(n), unit: '' };
}

/** New followers can be fewer than none: '+274', '−12', '0', '–' */
export const showSigned = (n) => (n > 0 ? `+${showNum(n)}` : n < 0 ? `\u2212${showNum(-n)}` : showNum(n));

/** '1 post', '20 posts' */
export const count = (n, one, many = `${one}s`) => `${showNum(n)} ${n === 1 ? one : many}`;

// ------------------------------------------------------------------ the period picker
const withoutYear = (label) => label.replace(/ \d{4}(?= –|$)/g, '');
const shortMonth = (day) => rangeLabel(day, day).split(' ')[1];

/** What stands beside a preset, worked out from today: '1 – 26 Dec', 'Nov 2026', 'Sep – Nov', 'Jan – Dec' */
export function presetHint(id, today) {
  const { from, to } = presetRange(id, today);
  if (id === 'this') return shortRange(from, today);
  return monthOf(from) === monthOf(to) ? `${shortMonth(from)} ${from.slice(0, 4)}` : `${shortMonth(from)} – ${shortMonth(to)}`;
}
/** '1 – 7 Dec', '28 Dec – 3 Jan' */
export const shortRange = (from, to) => withoutYear(rangeLabel(from, to));

// ------------------------------------------------------------------ small column charts
/** The weeks or months of a chart, ready to draw. A week that hasn't started, or that nobody has numbers for, has no value. */
export function columns(chart, valueOf) {
  const values = chart.map((c) => (c.future ? null : valueOf(c) ?? null));
  const max = Math.max(0, ...values.filter((v) => v != null));
  const years = new Set(chart.map((c) => c.from.slice(0, 4))).size > 1;
  return chart.map((c, i) => ({
    key: c.from,
    label: c.unit === 'month' ? `${shortMonth(c.from)}${years ? ` ${c.from.slice(2, 4)}` : ''}` : shortRange(c.from, c.to),
    future: Boolean(c.future),
    value: values[i],
    share: values[i] > 0 ? values[i] / max : 0, // of the highest column, 0 … 1
    peak: values[i] > 0 && values[i] === max,
  }));
}
export const hasValues = (cols) => cols.some((c) => c.value != null);

/** How many views are in the total but not in the chart: a chart needs numbers per day, and some accounts only have their posts. */
export function perPostOnly(chart, total) {
  const drawn = (chart ?? []).reduce((sum, c) => sum + (c.views ?? 0), 0);
  return drawn > 0 && total > drawn ? total - drawn : 0;
}
