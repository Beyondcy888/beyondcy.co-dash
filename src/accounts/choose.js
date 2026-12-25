// Which account and which period are on screen (update v10, file 04 §1 and §2). Pure functions.
// Only the accounts in the answer of dash_accounts() exist for this person.
import { periodFromUrl, presetRange } from '../lib/period.js';
import { addDays, monthEnd } from '../lib/time.js';

/** "All accounts" in the address and in the memory of this browser; in requests it is null. */
export const ALL = 'all';

/**
 * What to show: what the address asks for, else the last choice of this browser, else all when there are two or
 * more, else the only one. Something this person doesn't have is skipped without a word.
 */
export function chooseAccount({ asked, stored, ids }) {
  const has = (value) => (value === ALL ? ids.length > 1 : ids.includes(value));
  const value = [asked, stored, ALL, ids[0]].find(has);
  return value === ALL || value === undefined ? null : value;
}

const isDay = (value) => /^20\d{2}-\d{2}-\d{2}$/.test(value ?? '') && addDays(value, 0) === value; // 31 February isn't

/**
 * The period in the address. `planned`: the report of the Content Calendar may also be about a month that still
 * has to come; on the pages there is nothing to see there.
 */
export function choosePeriod({ params, today, planned = false }) {
  const [from, to] = [params.get('from'), params.get('to')];
  if (planned && isDay(from) && isDay(to) && from <= to && to > monthEnd(today.slice(0, 7))) return { id: 'custom', from, to };
  const period = periodFromUrl(params, today);
  return isDay(period.from) && isDay(period.to) ? period : presetRange('last', today);
}

// anyone can have an address there, so an account is never linked to the domain itself (as in the Backoffice)
const FREE_MAIL = new Set([
  'gmail.com', 'googlemail.com', 'yahoo.com', 'yahoo.co.id', 'ymail.com', 'rocketmail.com', 'outlook.com', 'outlook.co.id', 'hotmail.com', 'live.com', 'msn.com',
  'icloud.com', 'me.com', 'mac.com', 'aol.com', 'proton.me', 'protonmail.com', 'gmx.com', 'mail.com', 'zoho.com', 'yandex.com',
]);

/** What Beyondcy has to connect for somebody: 'beefix.co', or the whole address at a free mail service. */
export function mailToConnect(email) {
  const address = String(email ?? '').trim().toLowerCase();
  const domain = address.split('@')[1];
  if (!domain) return 'your email address';
  return FREE_MAIL.has(domain) ? address : domain;
}
