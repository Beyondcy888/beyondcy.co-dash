// "null is not known, 0 is a real zero" (update v10, file 04 §4), also for the new followers. When no day of a period
// has them, the database takes the difference between the follower totals at its end and before it. Without any day of
// results in the period those two are one and the same total, and the 0 that comes out says nothing.

const unknown = (x) => ({ ...x, new_followers: null, ...('growth' in x ? { growth: null } : {}) });
/** Nothing of these numbers comes from a day in the period */
const noDays = (x) => x.new_followers === 0 && x.profile_visits == null && x.link_clicks == null;
const uncounted = (chart) => !(chart ?? []).some((c) => c.new_followers != null);
/** The newest follower total is older than the period */
const oldTotal = (x, from) => x.followers_on == null || x.followers_on < from;

const settle = (now) => (now && noDays(now) ? unknown(now) : now);
const settleTable = (table, from) => Object.fromEntries(Object.entries(table).map(([key, x]) => [key, noDays(x) && oldTotal(x, from) ? unknown(x) : x]));

const TIDY = {
  overview: (d) => ({
    ...d,
    now: uncounted(d.chart) ? settle(d.now) : d.now,
    prev: settle(d.prev),
    by_account: d.by_account && d.by_account.map((a) => ({ ...a, now: settle(a.now) })),
  }),
  trend: (list) => (list ?? []).map((m) => ({ ...m, now: settle(m.now) })),
  content: (d) => ({ ...d, now: settleTable(d.now, d.period.from), prev: settleTable(d.prev, d.period.prev_from) }),
  audience: (d) => ({ ...d, now: d.now.new_followers === 0 && oldTotal(d.now, d.period.from) && uncounted(d.chart) ? unknown(d.now) : d.now }),
};

/** The answer of one of the calls, ready to show */
export const tidy = (name, data) => (data && TIDY[name] ? TIDY[name](data) : data);
