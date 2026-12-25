// Everything the report prints, read before it is laid out (update v10, file 05 §1): the same calls as the pages,
// so it can never show an account this person may not see.
import { useCallback, useEffect, useRef, useState } from 'react';
import { useAccounts } from '../accounts/AccountContext.js';
import { useApi } from '../data/ApiContext.js';
import { errorText, isNoAccess } from '../data/errors.js';
import { tidy } from '../data/tidy.js';
import { monthStart, shiftMonth } from '../lib/time.js';

const MOST = 500; // posts the database gives in one call
const TOGETHER = 6; // months of the calendar asked at the same time

async function ask(request, name) {
  const { data, error } = await request;
  if (error) throw error;
  return name ? tidy(name, data) : data;
}

/** Every post of the period, 500 at a time until all are there */
export async function allPosts(api, where) {
  const rows = [];
  for (;;) {
    const page = await ask(api.posts({ ...where, limit: MOST, offset: rows.length }));
    rows.push(...page.rows);
    if (!page.rows.length || rows.length >= page.total) return rows;
  }
}

/** The pieces of the period and the targets of its months: { items, targets, readAt }. Month by month, so no answer is cut off. */
export async function wholeCalendar(api, { account, from, to }) {
  const months = [];
  for (let m = from.slice(0, 7); m <= to.slice(0, 7); m = shiftMonth(m, 1)) months.push(m);
  const [items, targets] = [[], []];
  for (let i = 0; i < months.length; i += TOGETHER) {
    const answers = await Promise.all(
      months.slice(i, i + TOGETHER).flatMap((m) => [ask(api.listContent(monthStart(m), monthStart(shiftMonth(m, 1)))), ask(api.listTargets(monthStart(m)))]),
    );
    answers.forEach((rows, k) => (k % 2 ? targets : items).push(...(rows ?? [])));
  }
  const mine = (r) => account == null || r.brand_id === account;
  return {
    items: items.filter((r) => mine(r) && r.publish_date >= from && r.publish_date <= to).sort((a, b) => a.publish_date.localeCompare(b.publish_date)),
    targets: targets.filter(mine).sort((a, b) => a.month.localeCompare(b.month)),
    readAt: Date.now(),
  };
}

/** What is counted while the report is prepared: [{ key, name, load }] */
export const PARTS = [
  { key: 'overview', name: 'Overview', load: (api, w) => ask(api.overview(w), 'overview') },
  { key: 'trend', name: 'Progress over the last 6 months', load: (api, w) => ask(api.trend({ account: w.account, to: w.to, months: 6 }), 'trend') },
  { key: 'content', name: 'Platforms and best content', load: (api, w) => ask(api.content(w), 'content') },
  { key: 'audience', name: 'Audience', load: (api, w) => Promise.all([null, 'instagram', 'tiktok'].map((platform) => ask(api.audience({ ...w, platform }), 'audience'))) },
  { key: 'ads', name: 'Paid ads', load: (api, w) => ask(api.ads(w), 'ads') },
  { key: 'posts', name: 'Posts', load: allPosts },
  { key: 'calendar', name: 'Content calendar', load: wholeCalendar },
];

/** { data: { overview, trend, … } | null, done: 3, failed: [{ key, name, text }], retry() } */
export function useReport(account, from, to) {
  const api = useApi();
  const { noAccess } = useAccounts();
  const [read, setRead] = useState({});
  const [errors, setErrors] = useState({});
  const run = useRef(0);

  const load = useCallback(
    (parts) => {
      const mine = run.current;
      setErrors({});
      parts.forEach(async (part) => {
        try {
          const data = await part.load(api, { account, from, to });
          if (mine === run.current) setRead((r) => ({ ...r, [part.key]: data }));
        } catch (error) {
          // an account that isn't theirs any more: another one comes on screen, and this report is over
          if (isNoAccess(error)) await noAccess();
          if (mine === run.current) setErrors((e) => ({ ...e, [part.key]: errorText(error) }));
        }
      });
    },
    [api, account, from, to, noAccess],
  );
  useEffect(() => {
    load(PARTS);
    return () => {
      run.current += 1;
    };
  }, [load]);

  const done = PARTS.filter((p) => p.key in read).length;
  const failed = PARTS.filter((p) => p.key in errors);
  return {
    data: done === PARTS.length ? read : null,
    done,
    failed: failed.map((p) => ({ key: p.key, name: p.name, text: errors[p.key] })),
    retry: () => load(failed),
  };
}
