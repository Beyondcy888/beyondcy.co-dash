// The words and small sums of the printed report (update v10, file 05). Pure functions.
import { periodName } from '../lib/labels.js';
import { showNum } from '../lib/period.js';

/** The title of the page is the name of the file: 'Beyondcy Report - Beefix - November 2026', '… - 5-12 Nov 2026' */
export const reportTitle = (name, period) => `Beyondcy Report - ${name} - ${periodName(period).replace(/ – /g, '-')}`;

/** A text inside a style sheet (the account and the period in the margin of the paper): nothing in it can end the string. */
export const cssString = (text) => `"${String(text).replace(/[^\p{L}\p{N} .,·–-]/gu, (c) => `\\${c.codePointAt(0).toString(16)} `)}"`;

const oneDigit = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 });
/** A number that fits on a small column: '9.075', '35,6K', '159K', '1,2 Mio'. The table beside it has the whole number. */
export function shortNum(n) {
  if (n == null || Math.abs(n) < 1e4) return showNum(n);
  if (Math.abs(n) >= 999500) return `${oneDigit.format(n / 1e6)} Mio`;
  return `${Math.abs(n) >= 1e5 ? Math.round(n / 1e3) : oneDigit.format(n / 1e3)}K`;
}

/** 'A – B' takes two lines when one is too narrow for it */
export const labelLines = (label, room) => (label.length > room && label.includes(' – ') ? [`${label.split(' – ')[0]} –`, label.split(' – ')[1]] : [label]);

/** 14 columns with room for 13 become two rows of 7, not 13 and a lonely one */
export function evenRows(list, most) {
  const rows = Math.max(1, Math.ceil(list.length / most));
  const size = Math.ceil(list.length / rows);
  return Array.from({ length: rows }, (_, i) => list.slice(i * size, (i + 1) * size)).filter((row) => row.length);
}

/**
 * One list for several audiences: [{ label, percents: [all, instagram, tiktok] }], in the order of the first one.
 * Every answer holds its own ten biggest, so a label can be missing in one of them: then it isn't known there.
 */
export function sideBySide(lists) {
  const labels = [...new Set(lists.flatMap((list) => list.map((r) => r.label)))];
  return labels.map((label) => ({ label, percents: lists.map((list) => list.find((r) => r.label === label)?.percent ?? null) }));
}
