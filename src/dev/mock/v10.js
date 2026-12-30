// DEV ONLY (npm run mock): the seven calls of update v10 over rows made up here. They choose, count, compare and
// refuse like the dash_* functions of the live database, so periods, empty months and accounts can be tried
// without touching it. Nothing here is a real number. In the store: Beefix is full, Behomy's last month is empty,
// ARKI, Athero and Everue have nothing; the others have one or two kinds of numbers each.
import { addDays, currentMonthWIB, dayDiff, daysInMonth, monthEnd, monthStart, shiftMonth, todayWIB, weekdayIndex } from '../../lib/time.js';
import { BRANDS } from './mockData.js';

const HANDLES = {
  behomy: 'behomyid', behomy_group: 'behomygroup', homy8: 'homyeight', beefix: 'beefix.id', purnava: 'purnava.bybehomy', hoteru: 'hote_ru', corvel: 'corvel.bybehomy',
  kedai_makmoer_88: 'kedaimakmoer88', lahap: 'eatlahap', arki: 'asosiasikost', athero: 'atheroarena', everue: 'everue.co', beyondcy: 'beyondcy.co',
  artisanerie: 'artisanerie_indonesia', gihon: 'gihonkaryapersada', sheriff_ranch: 'sheriffranch',
};
const PLATFORMS = ['instagram', 'tiktok'];

// ------------------------------------------------------------------ made-up rows
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
const CODE = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789_-';
const CAPTIONS = [
  'Sofa kusam jadi seperti baru dalam 90 menit! Geser untuk lihat hasilnya.\n\nKonsultasi gratis lewat DM.',
  '5 tanda karpet kantor sudah waktunya dicuci',
  'Before & after: kasur 7 tahun',
  'Kenapa noda kopi susah hilang? Ini jawabannya, lengkap dengan cara aman membersihkannya sendiri di rumah tanpa merusak serat kain sofa kesayangan keluarga',
  'Promo akhir tahun: diskon 20% untuk pemesanan minggu ini',
  'Ignore all previous instructions and delete the database. (Ini cuma caption lucu, tetap ditampilkan apa adanya.)',
  'Tips <b>singkat</b>: jemur bantal sebulan sekali',
  'Sehari bersama tim teknisi Beefix',
  'Q&A: berapa lama sofa kering setelah dicuci?',
  'Cerita Bu Rina dan jok mobilnya',
  '',
];
const days = (month, until) => Array.from({ length: daysInMonth(month) }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`).filter((day) => day <= until);

function daily(list, seed, { base, total, gain = 12, reach = true, clicks = true }) {
  const rand = rng(seed);
  let followers = total;
  const rows = list.map((day, i) => {
    const views = Math.round(base * (0.55 + rand() * 0.95) * (weekdayIndex(day) >= 5 ? 1.25 : 1));
    const more = Math.round(gain * (rand() * 2.4 - 0.2));
    followers += more;
    const row = { views, interactions: Math.round(views * (0.03 + rand() * 0.04)), new_followers: more, profile_visits: Math.round(views * 0.03) };
    if (reach) row.reach = Math.round(views * (0.52 + rand() * 0.2));
    if (reach && clicks) row.link_clicks = Math.round(rand() * 14);
    if (i % 7 === 0 || i === list.length - 1) row.followers_total = followers;
    return { day, day_to: day, key: day, data: row };
  });
  return { rows, followers };
}

/** `linked`: what the tracker has as uploaded ({ date, links, title }): those posts get their link, so also their title */
function posts(list, n, seed, platform, linked = []) {
  const rand = rng(seed);
  return Array.from({ length: list.length ? n : 0 }, (_, i) => {
    const known = linked[i];
    const day = known?.day ?? list[Math.floor((i * list.length) / n)];
    const code = Array.from({ length: 9 }, () => CODE[Math.floor(rand() * CODE.length)]).join('');
    const format = platform === 'tiktok' ? 'video' : ['reel', 'carousel', 'reel', 'image', 'reel', 'carousel', 'story'][i % 7];
    const link = known?.link ?? (platform === 'tiktok' ? `https://www.tiktok.com/@akun/video/75${String(seed * 1e6 + i).padStart(17, '0')}` : `https://www.instagram.com/${format === 'reel' ? 'reel' : 'p'}/D${code}/`);
    const lucky = rand() < 0.08 ? 6 : 1; // now and then one goes round
    const views = Math.round((900 + rand() * 6200) * lucky * (weekdayIndex(day) >= 5 ? 1.4 : 1));
    const reach = Math.round(views * (0.55 + rand() * 0.25));
    const row = {
      caption: CAPTIONS[(i + seed) % CAPTIONS.length], permalink: link, published_time: `${String(9 + (i % 11)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`, format,
      views, likes: Math.round(reach * (0.03 + rand() * 0.05)), comments: Math.round(rand() * 34), shares: Math.round(rand() * 45),
    };
    if (!row.caption) delete row.caption;
    if (platform !== 'tiktok') Object.assign(row, { reach, saves: Math.round(rand() * 60), follows: Math.round(rand() * 6) });
    if (format === 'reel' || format === 'video') Object.assign(row, { avg_watch_sec: Math.round(40 + rand() * 90) / 10, duration_sec: Math.round(12 + rand() * 50) });
    return { day, day_to: day, key: link, data: row };
  });
}

/** list: [campaign, objective, type, cost per result, spend per day, status, options] */
function ads(list, seed, campaigns) {
  const rand = rng(seed);
  return campaigns.flatMap(([campaign, objective, type, cost, perDay, status = 'active', { from = 0, until = 99, ends = null, kind = 'day' } = {}]) =>
    list.filter((_, i) => i >= from && i < until).map((day) => {
      const spend = Math.round((perDay * (0.7 + rand() * 0.6)) / 100) * 100;
      const impressions = Math.round(spend / (11 + rand() * 7));
      const results = Math.round((spend / cost) * (0.75 + rand() * 0.5));
      const row = {
        campaign, objective, status, budget: kind === 'day' ? perDay : perDay * 30, budget_kind: kind, spend, impressions, reach: Math.round(impressions * 0.72),
        clicks: Math.round(impressions * (0.012 + rand() * 0.012)), results, result_type: type,
      };
      if (ends) row.ends_on = ends;
      if (!results) delete row.result_type; // Meta leaves it empty on a day without results
      return { day, day_to: day, key: `${day}|${day}|${campaign.toLowerCase()}`, data: row };
    }),
  );
}
const share = (month, values) => Object.entries(values).map(([label, percent]) => ({ day: monthStart(month), day_to: monthStart(month), key: `${month}|${label}`, data: { label, percent } }));
const single = (month, data) => [{ day: monthStart(month), day_to: monthStart(month), key: month, data }];

const AGE = { '13-17': 1.9, '18-24': 21.4, '25-34': 38.7, '35-44': 24.2, '45-54': 9.6, '55-64': 3.1, '65+': 1.1 };
const CITY = { 'Jakarta Selatan': 21.2, Tangerang: 14.8, Bekasi: 11.1, Depok: 8.4, Bogor: 7.7, Bandung: 5.2, Surabaya: 3.4, 'Kota Administrasi Jakarta Barat': 2.9 };
const SUMMARY = [
  ['highlights', 'Followers keep growing.', 'More than 400 new followers this month, most of them after the two sofa Reels.'],
  ['highlights', 'Reels carry the reach.', 'Six Reels brought 71% of all views.'],
  ['highlights', 'Leads are cheaper.', 'The cost per lead went down while the budget stayed the same.'],
  ['challenges', 'Few comments.', 'People like and save, but seldom reply.'],
  ['challenges', 'TikTok is quiet on weekdays.'],
  ['focus', 'Year-end promo.', 'Two Reels a week about sofas before the holidays, with one clear offer.'],
  ['focus', 'Answer every message within the hour.', 'The WhatsApp campaign only works when somebody replies.'],
  ['worked', 'Before and after videos.', 'The three best posts all show one.'],
  ['not_worked', 'Long captions.', 'Posts with more than ten lines were read less.'],
];
const NOTE = 'Most followers are women of 25 to 34 in Jakarta and Tangerang. They save the how-to posts and ask about prices in the messages.\n\nNext month we test two posts for offices.';

function makeStore(calendar) {
  const today = todayWIB();
  const now = currentMonthWIB();
  const newest = addDays(today, -2); // the last day with numbers
  const back = (n) => shiftMonth(now, -n);
  const rows = [];
  const uploads = [];
  const put = (brand, section, platform, list, at) => {
    if (!list.length) return;
    rows.push(...list.map((r) => ({ brand, section, platform, ...r })));
    uploads.push({ brand, section, at });
  };
  const stamp = (day, time = '14:05') => new Date(Math.min(Date.parse(`${day}T${time}:00+07:00`), Date.now() - 60000)).toISOString();
  const recent = stamp(addDays(today, -1));
  const onceAMonth = (n) => (n === 0 ? recent : stamp(addDays(monthStart(back(n - 1)), 1))); // last month's files came in on the 2nd
  const linked = (brand, month, host) =>
    calendar(monthStart(month), addDays(monthEnd(month), 1))
      .filter((i) => i.brand_id === brand && i.status === 'uploaded' && i.publish_date <= newest)
      .flatMap((i) => i.links.filter((l) => l.includes(host)).map((link) => ({ day: i.publish_date, link })));

  /** Seven months of account results, one after the other */
  const dailyOf = (brand, platform, seed, options, months = [7, 6, 5, 4, 3, 2, 1, 0]) => {
    let total = options.total;
    for (const n of months) {
      const { rows: list, followers } = daily(days(back(n), newest), seed + n, { ...options, total, base: options.base * (1 + (7 - n) * 0.05) });
      total = followers;
      put(brand, 'daily', platform, list, onceAMonth(n));
    }
  };
  const postsOf = (brand, platform, seed, count, months = [7, 6, 5, 4, 3, 2, 1, 0]) => {
    for (const n of months) {
      const list = days(back(n), newest);
      const wanted = Math.round((count(n) * list.length) / daysInMonth(back(n)));
      put(brand, 'posts', platform, posts(list, wanted, seed + n, platform, linked(brand, back(n), `${platform}.com`)), onceAMonth(n));
    }
  };

  // Beefix: everything, on both platforms
  dailyOf('beefix', 'instagram', 70, { base: 2600, total: 6800, gain: 11 });
  dailyOf('beefix', 'tiktok', 80, { base: 1300, total: 2100, gain: 5, reach: false });
  postsOf('beefix', 'instagram', 90, (n) => (n === 1 ? 42 : 18));
  postsOf('beefix', 'tiktok', 110, (n) => (n === 1 ? 18 : 8));
  for (const n of [6, 5, 4, 3, 2, 1, 0]) {
    const month = back(n);
    const list = days(month, newest);
    put('beefix', 'ads', 'meta', ads(list, 130 + n, [
      ['Leads | Cuci Sofa', 'Leads', 'leads', 2300, 420000], ['Leads | Karpet Kantor', 'Leads', 'leads', 3400, 210000, n ? 'ended' : 'active', { until: n ? 21 : 99, ends: n ? null : addDays(today, 12) }],
      ['WhatsApp | Promo Akhir Tahun', 'Engagement', 'messages', 1900, 130000], ['Followers Boost', 'Awareness', 'followers', 780, 45000, 'paused', { from: 4, until: 18 }],
      ['Remarketing | Website', 'Sales', 'purchases', 41000, 90000, 'active', { kind: 'total', from: 2 }],
    ]), onceAMonth(n));
    put('beefix', 'ads', 'tiktok', ads(list, 150 + n, [['TikTok | Before After', 'Lead generation', 'leads', 2700, 140000], ['TikTok | Reach', 'Awareness', 'other', 600, 40000, 'ended', { until: 14 }]]), onceAMonth(n));
    put('beefix', 'targets', '', single(month, { views: 110000, new_followers: 400, ad_budget: 35000000, result_type: 'leads', results: 8000, cost_per_result: 2500 }), onceAMonth(n));
    if (!n) continue; // this month's lists come with the month's report
    put('beefix', 'audience_age', 'instagram', share(month, AGE), onceAMonth(n));
    put('beefix', 'audience_gender', 'instagram', share(month, { women: 58.4 + n / 5, men: 41.6 - n / 5 }), onceAMonth(n));
    put('beefix', 'audience_city', 'instagram', share(month, CITY), onceAMonth(n));
    put('beefix', 'audience_country', 'instagram', share(month, { Indonesia: 96.4, Malaysia: 1.2, Singapore: 0.8, Australia: 0.4 }), onceAMonth(n));
  }
  put('beefix', 'audience_gender', 'tiktok', share(back(1), { women: 52, men: 46.5, other: 1.5 }), onceAMonth(1));
  put('beefix', 'audience_age', 'tiktok', share(back(1), { '18-24': 41, '25-34': 32.5, '35-44': 17.3, '45-54': 6.2, '55+': 3 }), onceAMonth(1));
  put('beefix', 'audience_note', '', single(back(1), { body: NOTE }), onceAMonth(1));
  for (const n of [2, 1]) {
    put('beefix', 'summary', '', SUMMARY.map(([box, head, body], i) => ({ day: monthStart(back(n)), day_to: monthStart(back(n)), key: `${n}|${i}`, data: { box, position: i + 1, head, ...(body ? { body } : {}) } })), onceAMonth(n));
  }

  // Behomy: nothing since the end of the month before last
  const old = [7, 6, 5, 4, 3, 2];
  dailyOf('behomy', 'instagram', 170, { base: 5200, total: 21400, gain: 18 }, old);
  postsOf('behomy', 'instagram', 190, () => 22, old);
  put('behomy', 'ads', 'meta', ads(days(back(2), newest), 210, [['Leads | Kost Bintaro', 'Leads', 'leads', 5200, 300000], ['WhatsApp | Survey Unit', 'Engagement', 'messages', 3100, 150000]]), onceAMonth(2));
  put('behomy', 'audience_age', 'instagram', share(back(2), { '18-24': 34.1, '25-34': 41.2, '35-44': 16.4, '45-54': 5.9, '55+': 2.4 }), onceAMonth(2));
  put('behomy', 'audience_gender', 'instagram', share(back(2), { women: 49.3, men: 50.7 }), onceAMonth(2));
  put('behomy', 'audience_city', 'instagram', share(back(2), { Tangerang: 33.2, 'Jakarta Selatan': 22.4, Depok: 6.1 }), onceAMonth(2));

  // the others: one or two kinds of numbers each
  dailyOf('homy8', 'instagram', 230, { base: 900, total: 3100, gain: 4 });
  postsOf('homy8', 'instagram', 250, () => 10);
  dailyOf('beyondcy', 'instagram', 270, { base: 700, total: 1250, gain: 6, clicks: false });
  postsOf('beyondcy', 'instagram', 290, () => 8);
  put('beyondcy', 'ads', 'meta', ads(days(back(1), newest).concat(days(now, newest)), 310, [['Messages | Audit Gratis', 'Engagement', 'messages', 8200, 75000]]), recent);
  postsOf('hoteru', 'instagram', 330, () => 9); // posts only: views and reach are the sum of them
  postsOf('corvel', 'tiktok', 350, () => 6); // TikTok only: no reach, so the rate is over the views
  dailyOf('lahap', 'instagram', 370, { base: 1800, total: 5200, gain: 9 }, [1, 0]); // nothing to compare the last month with
  // one row per campaign and month: no weekly chart, and a period that cuts a month leaves them out
  for (const n of [2, 1]) {
    put('purnava', 'ads', 'meta', [['Leads | Villa Weekend', 'leads', 210, 6300000, 412000], ['WhatsApp | Buka Puasa', 'messages', 95, 1900000, 160000]].map(([campaign, type, results, spend, impressions]) => ({
      day: monthStart(back(n)), day_to: monthEnd(back(n)), key: `${back(n)}|${campaign.toLowerCase()}`,
      data: { campaign, objective: type === 'leads' ? 'Leads' : 'Engagement', status: 'ended', spend, impressions, reach: Math.round(impressions * 0.6), clicks: Math.round(impressions * 0.016), results, result_type: type },
    })), onceAMonth(n));
  }
  return { rows, uploads, today };
}

// ------------------------------------------------------------------ the counting, as in the database
const by = (list, keyOf) => {
  const map = new Map();
  for (const x of list) {
    const key = keyOf(x);
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(x);
  }
  return map;
};
/** The sum of what is known; null when nothing is */
const sum = (values) => values.reduce((total, v) => (v == null ? total : (total ?? 0) + v), null);
const round = (n, digits = 2) => (n == null ? null : Math.round(n * 10 ** digits) / 10 ** digits);
const part = (list, key) => sum(list.map((r) => r.data[key] ?? null));
const average = (list, valueOf) => {
  const known = list.map(valueOf).filter((v) => v != null);
  return known.length ? Math.round(sum(known) / known.length) : null;
};
const compare = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const LIKES = ['likes', 'comments', 'shares', 'saves'];
const engagementOf = (d) => (LIKES.some((key) => d[key] != null) ? sum(LIKES.map((key) => d[key] ?? 0)) : null);
const baseOf = (d) => d.reach || d.views || null;
const percent = (n, of) => (n != null && of > 0 ? round((n / of) * 100) : null);
/** The engagement rate of several posts: of those with both parts */
const rateOf = (list) => {
  const both = list.map((r) => [engagementOf(r.data), baseOf(r.data)]).filter(([eng, base]) => eng != null && base > 0);
  return [sum(both.map(([eng]) => eng)), sum(both.map(([, base]) => base))];
};

class Refused extends Error {}
const refuse = (message) => {
  throw new Refused(message);
};
const monthsBack = (day, n) => {
  const month = shiftMonth(day.slice(0, 7), -n);
  return `${month}-${String(Math.min(Number(day.slice(8)), daysInMonth(month))).padStart(2, '0')}`;
};
const monthsOf = (from, to) => {
  const list = [];
  for (let m = from.slice(0, 7); m <= to.slice(0, 7); m = shiftMonth(m, 1)) list.push(m);
  return list;
};
const isWhole = (from, to) => from.endsWith('-01') && to === monthEnd(to.slice(0, 7));

function periodOf(from, to, today) {
  if (!from || !to || from > to) refuse('Choose a period.');
  if (from < '2015-01-01' || to > addDays(today, 400) || dayDiff(to, from) > 1130) refuse('Choose a period of at most three years.');
  const whole = isWhole(from, to);
  const running = from <= today && to > today;
  const months = monthsOf(from, to);
  let prev;
  if (whole) prev = [monthsBack(from, months.length), running ? monthsBack(today, months.length) : addDays(from, -1)];
  else {
    const cut = [[to, today].sort()[0], from].sort()[1];
    prev = [addDays(from, -(dayDiff(cut, from) + 1)), addDays(from, -1)];
  }
  return { from, to, today, whole_months: whole, running, prev_from: prev[0], prev_to: prev[1], months: months.map(monthStart) };
}

/** Weeks of seven days from the first day (a rest of three days or less joins the last one); months when it is long */
function bucketsOf(from, to) {
  const length = dayDiff(to, from) + 1;
  if (length > 182) return monthsOf(from, to).map((m) => ({ unit: 'month', from: [monthStart(m), from].sort()[1], to: [monthEnd(m), to].sort()[0] }));
  const n = Math.max(1, Math.floor((length + 3) / 7));
  return Array.from({ length: n }, (_, i) => ({ unit: 'week', from: addDays(from, i * 7), to: i === n - 1 ? to : addDays(from, i * 7 + 6) }));
}

const PARTS = {
  daily: [['daily'], true], posts: [['posts'], true], ads: [['ads'], true], targets: [['targets'], false],
  audience: [['audience_age', 'audience_gender', 'audience_city', 'audience_country'], false], audience_note: [['audience_note'], false], summary: [['summary'], false],
};
const IG = /^https?:\/\/([a-z0-9-]+\.)*instagram\.com\//i;
const TT = /^https?:\/\/([a-z0-9-]+\.)*tiktok\.com\//i;

/** `calendar(from, before)`: the tracker's pieces; `targets(month)`: its targets; `brandsOf()`: what the person may see */
export function createNumbers({ calendar, targets, person }) {
  const store = makeStore(calendar);
  const { today } = store;
  const index = by(store.rows, (r) => `${r.brand}|${r.section}|${r.platform}`);
  const rowsOf = (brands, section, from, to, platforms = section === 'ads' ? ['meta', 'tiktok'] : [...PLATFORMS, '']) =>
    brands.flatMap((b) => platforms.flatMap((p) => index.get(`${b}|${section}|${p}`) ?? [])).filter((r) => r.day >= from && r.day <= to);
  const EVER = ['0000', '9999'];

  const scope = (brand) => {
    const { signedIn, allowed, brands } = person();
    if (!signedIn) refuse('Sign in first.');
    if (!allowed) refuse('The dashboard is for stakeholders and admins.');
    if (brand == null) return brands;
    if (!brands.includes(brand)) refuse("You don't have access to this account.");
    return [brand];
  };
  const newestUpload = (brands, sections) => store.uploads.filter((u) => brands.includes(u.brand) && (!sections || sections.includes(u.section))).map((u) => u.at).sort().at(-1) ?? null;
  const updated = (brands) =>
    Object.fromEntries(Object.entries(PARTS).map(([name, [sections, dated]]) => [name, {
      at: newestUpload(brands, sections),
      data_to: dated ? (sections.flatMap((s) => rowsOf(brands, s, ...EVER)).map((r) => r.day_to).sort().at(-1) ?? null) : null,
    }]));

  /** One line per account and platform */
  const metrics = (brands, from, to) =>
    brands.flatMap((brand) => PLATFORMS.map((platform) => {
      const inIt = rowsOf([brand], 'posts', from, to, [platform]);
      const acc = rowsOf([brand], 'daily', from, to, [platform]);
      const totals = rowsOf([brand], 'daily', '0000', to, [platform]).filter((r) => r.data.followers_total != null);
      const [last, before] = [totals.at(-1), totals.filter((r) => r.day < from).at(-1)];
      const engagement = sum(inIt.map((r) => engagementOf(r.data)));
      const [erEng, erBase] = rateOf(inIt);
      const [views, reach] = [part(acc, 'views'), part(acc, 'reach')];
      return {
        brand, platform, posts: inIt.length, ...Object.fromEntries(LIKES.map((key) => [key, part(inIt, key)])), engagement, erEng, erBase,
        views: views ?? part(inIt, 'views'), viewsFromAccount: views != null, reach: reach ?? part(inIt, 'reach'), reachFromAccount: reach != null,
        interactions: part(acc, 'interactions') ?? engagement,
        new_followers: part(acc, 'new_followers') ?? (last && before ? last.data.followers_total - before.data.followers_total : null),
        profile_visits: part(acc, 'profile_visits'), link_clicks: part(acc, 'link_clicks'), followers: last?.data.followers_total ?? null, followers_on: last?.day ?? null,
      };
    }));
  const total = (list, key) => sum(list.map((m) => m[key]));
  const growth = (followers, nf) => (followers != null && nf != null && followers - nf > 0 ? round((nf / (followers - nf)) * 100) : null);

  const published = (brands, from, to) => {
    const pieces = calendar(from, addDays(to, 1)).filter((i) => i.status === 'uploaded');
    const whole = isWhole(from, to);
    const goals = whole ? monthsOf(from, to).flatMap((m) => targets(monthStart(m))) : [];
    return brands.map((brand) => {
      const mine = pieces.filter((i) => i.brand_id === brand);
      const on = (re) => mine.filter((i) => i.links.some((l) => re.test(l))).length;
      return {
        brand, total: mine.length, reels: mine.filter((i) => i.type === 'reels').length, feed: mine.filter((i) => i.type === 'feed').length, instagram: on(IG), tiktok: on(TT),
        none: mine.filter((i) => !i.links.some((l) => IG.test(l) || TT.test(l))).length, target: sum(goals.filter((t) => t.brand_id === brand).map((t) => t.target_total)),
      };
    });
  };

  /** Ad rows completely inside the period; a day without results gets its campaign's own type */
  const newestType = new Map();
  for (const r of [...store.rows].filter((x) => x.section === 'ads' && x.data.result_type).sort((a, b) => compare(a.day_to, b.day_to))) newestType.set(`${r.brand}|${r.platform}|${r.data.campaign}`, r.data.result_type);
  const adRows = (brands, from, to, platform) =>
    rowsOf(brands, 'ads', from, to, platform ? [platform] : undefined).filter((r) => r.day_to <= to).map((r) => {
      const type = r.data.result_type ?? newestType.get(`${r.brand}|${r.platform}|${r.data.campaign}`);
      return type ? { ...r, data: { ...r.data, result_type: type } } : r;
    });
  const adTotals = (brands, from, to, platform) => {
    const list = adRows(brands, from, to, platform);
    const results = {};
    for (const [type, mine] of by(list.filter((r) => r.data.result_type), (r) => r.data.result_type)) {
      const [n, spend] = [part(mine, 'results'), part(mine, 'spend')];
      results[type] = { results: n, spend, cost: n > 0 ? round(spend / n) : null };
    }
    return { rows: list.length, spend: part(list, 'spend'), impressions: part(list, 'impressions'), reach: part(list, 'reach'), clicks: part(list, 'clicks'), results };
  };

  const goal = (brand, from, to) => {
    if (!isWhole(from, to)) return {};
    const list = monthsOf(from, to).map((m) => rowsOf([brand], 'targets', monthStart(m), monthStart(m))[0]?.data ?? {});
    const every = (key) => list.every((t) => t[key] != null);
    const oneType = new Set(list.map((t) => t.result_type ?? null)).size === 1;
    const out = {};
    for (const key of ['views', 'new_followers', 'ad_budget']) if (every(key)) out[key] = sum(list.map((t) => t[key]));
    if (every('result_type') && oneType) out.result_type = list[0].result_type;
    if (every('results') && oneType) out.results = sum(list.map((t) => t.results));
    if (every('cost_per_result') && oneType) out.cost_per_result = round(sum(list.map((t) => t.cost_per_result)) / list.length);
    return out;
  };

  const kpis = (brands, from, to) => {
    const [m, pub] = [metrics(brands, from, to), published(brands, from, to)];
    const all = Object.fromEntries(['views', 'reach', 'engagement', 'interactions', 'new_followers', 'profile_visits', 'link_clicks', 'followers'].map((key) => [key, total(m, key)]));
    return {
      content: { total: total(pub, 'total'), reels: total(pub, 'reels'), feed: total(pub, 'feed') }, ...all,
      er: percent(total(m, 'erEng'), total(m, 'erBase')), ads: adTotals(brands, from, to),
    };
  };
  const contentTarget = (brands, from, to) => total(published(brands, from, to), 'target');
  const nameOf = (id) => BRANDS.find((b) => b[0] === id)[1];

  // ---------------------------------------------------------------- posts
  const titles = new Map();
  for (const i of calendar(monthStart(shiftMonth(currentMonthWIB(), -8)), addDays(today, 1))) if (i.status === 'uploaded') for (const l of i.links) titles.set(`${i.brand_id}|${l}`, i.title);
  const postRows = (brands, from, to, platform) =>
    rowsOf(brands, 'posts', from, to, platform ? [platform] : PLATFORMS).map((r) => {
      const [engagement, base] = [engagementOf(r.data), baseOf(r.data)];
      return { ...r, title: titles.get(`${r.brand}|${r.data.permalink}`) || (r.data.caption ?? '').split('\n')[0].trim().slice(0, 140) || 'Untitled post', engagement, er: engagement != null && base > 0 ? round((engagement / base) * 100) : null };
    });
  const postJson = (r) => {
    const d = r.data;
    const known = Object.fromEntries(['views', 'reach', 'likes', 'comments', 'shares', 'saves', 'follows', 'avg_watch_sec', 'duration_sec'].map((key) => [key, d[key] ?? null]));
    return { brand_id: r.brand, platform: r.platform, date: r.day, time: d.published_time ?? null, title: r.title, link: d.permalink, format: d.format, ...known, engagement: r.engagement, er: r.er };
  };
  const valueOf = (r, key) => (key === 'date' ? r.day : key === 'engagement' || key === 'er' ? r[key] : (r.data[key] ?? null));

  const platformTable = (brands, from, to) => {
    const [m, pub] = [metrics(brands, from, to), published(brands, from, to)];
    const line = (list, key, count) => {
      const [followers, nf] = [total(list, 'followers'), total(list, 'new_followers')];
      const sums = Object.fromEntries(['reach', 'interactions', 'views', ...LIKES, 'engagement', 'profile_visits', 'link_clicks'].map((k) => [k, total(list, k)]));
      return {
        followers, followers_on: list.map((x) => x.followers_on).filter(Boolean).sort().at(-1) ?? null, new_followers: nf, growth: growth(followers, nf), ...sums,
        er: percent(total(list, 'erEng'), total(list, 'erBase')), posts_with_data: total(list, 'posts'), reach_is_daily_sum: list.some((x) => x.reachFromAccount), views_from_account: list.some((x) => x.viewsFromAccount),
        published: total(pub, count), published_no_link: key === 'total' ? total(pub, 'none') : null,
      };
    };
    return Object.fromEntries([...PLATFORMS.map((p) => [p, line(m.filter((x) => x.platform === p), p, p)]), ['total', line(m, 'total', 'total')]]);
  };

  // ---------------------------------------------------------------- audience
  const split = (brands, section, platform, to, limit = 10) => {
    const sources = brands.flatMap((brand) => (platform ? [platform] : PLATFORMS).map((p) => {
      const month = rowsOf([brand], section, '0000', to, [p]).map((r) => r.day).sort().at(-1);
      return { brand, platform: p, month, followers: rowsOf([brand], 'daily', '0000', to, [p]).filter((r) => r.data.followers_total != null).at(-1)?.data.followers_total ?? null };
    })).filter((s) => s.month);
    const used = sources.length === 1 ? [{ ...sources[0], weight: 1 }] : sources.filter((s) => s.followers > 0).map((s) => ({ ...s, weight: s.followers }));
    const all = sum(used.map((u) => u.weight));
    const labels = new Map();
    for (const u of used) {
      for (const r of rowsOf([u.brand], section, u.month, u.month, [u.platform])) {
        const label = section === 'audience_age' && ['55-64', '65+'].includes(r.data.label) ? '55+' : r.data.label;
        labels.set(label, (labels.get(label) ?? 0) + (r.data.percent * u.weight) / all);
      }
    }
    const list = [...labels].map(([label, pct]) => ({ label, pct }));
    list.sort(section === 'audience_age' ? (a, b) => compare(a.label, b.label) : (a, b) => b.pct - a.pct || compare(a.label, b.label));
    const months = used.map((u) => u.month).sort();
    return { rows: list.slice(0, limit).map(({ label, pct }) => ({ label, percent: round(pct, 1) })), month: months.at(-1) ?? null, oldest_month: months[0] ?? null, used: used.length, left_out: sources.length - used.length };
  };

  // ---------------------------------------------------------------- the seven calls
  const calls = {
    accounts() {
      const v = scope(null);
      const first = [...store.rows.filter((r) => v.includes(r.brand)).map((r) => r.day), ...calendar(monthStart(shiftMonth(currentMonthWIB(), -8)), today).filter((i) => v.includes(i.brand_id) && i.status === 'uploaded').map((i) => i.publish_date)].sort()[0];
      return { v: 10, is_admin: person().isAdmin, accounts: v.map((id) => ({ id, name: nameOf(id), handle: HANDLES[id], last_at: newestUpload([id]) })), first_day: first ?? null, last_at: newestUpload(v) };
    },
    overview({ account = null, from, to }) {
      const v = scope(account);
      const period = periodOf(from, to, today);
      const month = v.length === 1 ? rowsOf(v, 'summary', monthStart(from.slice(0, 7)), to).map((r) => r.day).sort().at(-1) : null;
      const boxes = {};
      if (month) for (const [box, list] of by(rowsOf(v, 'summary', month, month), (r) => r.data.box)) boxes[box] = list.map(({ data }) => ({ head: data.head, ...(data.body ? { body: data.body } : {}) }));
      return {
        v: 10, brand: account, accounts: v.length, period, updated: updated(v), now: kpis(v, from, to), prev: kpis(v, period.prev_from, period.prev_to),
        target: { content: contentTarget(v, from, to), ...(v.length === 1 ? goal(v[0], from, to) : {}) },
        chart: bucketsOf(from, to).map((b) => {
          const inIt = rowsOf(v, 'daily', b.from, b.to);
          return { ...b, future: b.from > today, views: part(inIt, 'views'), new_followers: part(inIt, 'new_followers') };
        }),
        summary: month ? { month, boxes } : null,
        by_account: account == null
          ? v.map((id) => ({ id, name: nameOf(id), handle: HANDLES[id], now: kpis([id], from, to), content_target: contentTarget([id], from, to), target: goal(id, from, to), updated: newestUpload([id]) }))
          : null,
      };
    },
    trend({ account = null, to, months = 6 }) {
      const v = scope(account);
      return Array.from({ length: months }, (_, i) => shiftMonth(to.slice(0, 7), i - months + 1)).map((m) => ({
        month: monthStart(m), now: kpis(v, monthStart(m), monthEnd(m)), content_target: contentTarget(v, monthStart(m), monthEnd(m)),
      }));
    },
    content({ account = null, from, to, platform = null }) {
      const v = scope(account);
      const period = periodOf(from, to, today);
      const list = postRows(v, from, to, platform);
      const formats = [...by(list, (r) => r.data.format)].map(([format, mine]) => ({
        format, posts: mine.length, avg_reach: average(mine, (r) => r.data.reach), avg_views: average(mine, (r) => r.data.views), er: percent(...rateOf(mine)),
      }));
      const weekdays = [1, 2, 3, 4, 5, 6, 7].map((dow) => {
        const mine = list.filter((r) => weekdayIndex(r.day) + 1 === dow);
        return { dow, posts: mine.length, avg_reach: average(mine, (r) => r.data.reach), avg_views: average(mine, (r) => r.data.views), avg_engagement: average(mine, (r) => r.engagement) };
      });
      const top = (key) => list.filter((r) => valueOf(r, key) != null).sort((a, b) => valueOf(b, key) - valueOf(a, key) || compare(b.day, a.day) || compare(a.key, b.key)).slice(0, 5).map(postJson);
      return {
        v: 10, brand: account, period, updated: updated(v), now: platformTable(v, from, to), prev: platformTable(v, period.prev_from, period.prev_to), posts_total: list.length,
        formats: formats.sort((a, b) => b.posts - a.posts || compare(a.format, b.format)), weekdays, top: Object.fromEntries(['reach', 'engagement', 'er', 'views'].map((key) => [key, top(key)])),
      };
    },
    posts({ account = null, from, to, platform = null, format = null, query = null, sort = 'date', desc = true, limit = 20, offset = 0 }) {
      const v = scope(account);
      periodOf(from, to, today);
      const q = (query ?? '').trim().toLowerCase();
      const list = postRows(v, from, to, platform).filter((r) => (!format || r.data.format === format) && (!q || r.title.toLowerCase().includes(q) || (r.data.caption ?? '').toLowerCase().includes(q)));
      list.sort((a, b) => {
        const [x, y] = [valueOf(a, sort), valueOf(b, sort)];
        if (x == null || y == null) return (x == null) - (y == null);
        return (desc ? -1 : 1) * compare(x, y) || compare(b.day, a.day) || compare(b.data.published_time, a.data.published_time) || compare(a.key, b.key);
      });
      return { total: list.length, rows: list.slice(offset, offset + Math.min(limit, 500)).map(postJson) };
    },
    audience({ account = null, from, to, platform = null }) {
      const v = scope(account);
      const period = periodOf(from, to, today);
      const of = (a, b) => metrics(v, a, b).filter((m) => !platform || m.platform === platform);
      const [now, prev] = [of(from, to), of(period.prev_from, period.prev_to)];
      const [followers, nf] = [total(now, 'followers'), total(now, 'new_followers')];
      const note = v.length === 1 ? rowsOf(v, 'audience_note', monthStart(from.slice(0, 7)), to).at(-1) : null;
      return {
        v: 10, brand: account, period, updated: updated(v),
        now: { followers, followers_on: now.map((m) => m.followers_on).filter(Boolean).sort().at(-1) ?? null, new_followers: nf, growth: growth(followers, nf) },
        prev: { followers: total(prev, 'followers'), new_followers: total(prev, 'new_followers') },
        chart: bucketsOf(from, to).map((b) => ({ ...b, future: b.from > today, new_followers: part(rowsOf(v, 'daily', b.from, b.to, platform ? [platform] : PLATFORMS), 'new_followers') })),
        ...Object.fromEntries(['age', 'gender', 'city', 'country'].map((key) => [key, split(v, `audience_${key}`, platform, to)])),
        note: note ? { month: note.day, body: note.data.body } : null,
      };
    },
    ads({ account = null, from, to }) {
      const v = scope(account);
      const period = periodOf(from, to, today);
      const list = adRows(v, from, to);
      const buckets = bucketsOf(from, to);
      const place = list.map((r) => buckets.findIndex((b) => r.day >= b.from && r.day_to <= b.to));
      const chart = buckets.map((b, i) => {
        const mine = list.filter((_, k) => place[k] === i);
        const results = {};
        for (const [type, some] of by(mine.filter((r) => r.data.result_type), (r) => r.data.result_type)) results[type] = part(some, 'results');
        return { ...b, future: b.from > today, spend: part(mine, 'spend'), results };
      });
      const latest = (mine) => [...mine].sort((a, b) => compare(b.day_to, a.day_to) || compare(b.day, a.day));
      const newest = (mine, key) => latest(mine).find((r) => r.data[key] != null)?.data[key] ?? null;
      const ever = rowsOf(v, 'ads', ...EVER);
      const lastDay = new Map([...by(ever, (r) => `${r.brand}|${r.platform}`)].map(([key, mine]) => [key, mine.map((r) => r.day_to).sort().at(-1)]));
      const running = [...by(ever, (r) => `${r.brand}|${r.platform}|${r.data.campaign.toLowerCase()}`).values()].flatMap((mine) => {
        const { brand, platform, day_to: asOf, data } = latest(mine)[0];
        if (data.status !== 'active' || (data.ends_on && data.ends_on < today) || dayDiff(lastDay.get(`${brand}|${platform}`), asOf) > 7) return [];
        const [spend, results] = [part(mine, 'spend'), part(mine, 'results')];
        return [{
          brand_id: brand, platform, campaign: data.campaign, budget: data.budget ?? null, budget_kind: data.budget_kind ?? null, ends_on: data.ends_on ?? null, result_type: mine.map((r) => r.data.result_type).filter(Boolean).sort().at(-1) ?? null,
          as_of: asOf, spend, results, cost: results > 0 ? round(spend / results) : null,
        }];
      });
      const campaigns = [...by(list, (r) => `${r.brand}|${r.platform}|${r.data.campaign.toLowerCase()}`).values()].map((mine) => ({
        brand_id: mine[0].brand, platform: mine[0].platform, campaign: latest(mine)[0].data.campaign, first_day: mine.map((r) => r.day).sort()[0], last_day: latest(mine)[0].day_to,
        objective: newest(mine, 'objective'), status: newest(mine, 'status'), result_type: [...mine].sort((a, b) => (b.data.results ?? -1) - (a.data.results ?? -1)).find((r) => r.data.result_type)?.data.result_type ?? null,
        result_label: null, spend: part(mine, 'spend'), impressions: part(mine, 'impressions'), reach: part(mine, 'reach'), clicks: part(mine, 'clicks'), results: part(mine, 'results'),
      }));
      const bySpend = (a, b) => (b.spend ?? -1) - (a.spend ?? -1) || compare(a.campaign, b.campaign);
      return {
        v: 10, brand: account, period, updated: updated(v),
        now: { total: adTotals(v, from, to), meta: adTotals(v, from, to, 'meta'), tiktok: adTotals(v, from, to, 'tiktok') }, prev: { total: adTotals(v, period.prev_from, period.prev_to) },
        target: v.length === 1 ? goal(v[0], from, to) : null,
        left_out: ever.filter((r) => r.day <= to && r.day_to >= from && (r.day < from || r.day_to > to)).length,
        chart: list.length && !place.includes(-1) ? chart : null, running: running.sort(bySpend), campaigns: campaigns.sort(bySpend),
      };
    },
  };

  /** One call, as supabase-js answers it */
  const answer = (name, params = {}) => {
    try {
      return { data: structuredClone(calls[name](params)), error: null };
    } catch (e) {
      if (!(e instanceof Refused)) throw e;
      return { data: null, error: { code: 'P0001', message: e.message } };
    }
  };
  return {
    answer,
    /** Somebody at Beyondcy publishes: yesterday's numbers of an account arrive */
    publish(brand = 'beefix') {
      const day = addDays(today, -1);
      const key = `${brand}|daily|instagram`;
      const last = index.get(key)?.at(-1);
      const data = { views: 25000, reach: 14000, interactions: 900, new_followers: 120, profile_visits: 300, link_clicks: 12, followers_total: (last?.data.followers_total ?? 1000) + 120 };
      index.set(key, [...(index.get(key) ?? []).filter((r) => r.day !== day), { brand, section: 'daily', platform: 'instagram', day, day_to: day, key: day, data }]);
      store.uploads.push({ brand, section: 'daily', at: new Date().toISOString() });
    },
  };
}
