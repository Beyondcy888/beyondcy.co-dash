// The printed report, second half (update v10, file 05 §3): sections 06 to 11.
import { BRAND_ORDER } from '../config/brandStyle.js';
import { STATUS_NAME, TYPE_NAME } from '../calendar/Controls.jsx';
import { columns, count, newest, shortRange, showSigned, stampLabel } from '../lib/labels.js';
import { change, dayLabel, rangeLabel, showMoney, showNum, showPct } from '../lib/period.js';
import { rates, ratio, resultWords } from '../lib/results.js';
import { formatWeekdayDate, monthLabel } from '../lib/time.js';
import { ageLabel, GENDER, listNotes, topRow } from '../pages/Audience.jsx';
import { FORMAT_NAME, POST_COLUMNS, showSeconds, tableDay } from '../pages/ContentPerformance.jsx';
import { ADS_NAME, budgetText, CAMPAIGN_COLUMNS, campaignTotal, efficiency, ResultCell, sortCampaigns, STATUS_NAME as AD_STATUS, withRates } from '../pages/PaidAds.jsx';
import { PLATFORM_NAME } from '../ui/PlatformTabs.jsx';
import { Bar, Change, Columns, FULL, GREEN, None, Section, Table, VIOLET } from './bits.jsx';
import { sideBySide } from './reportText.js';
import { kindsOf, PostLink } from './sectionsNumbers.jsx';

/** The column that says whose line it is, when there is more than one account */
const accountColumn = (r) => r.names && { title: 'Account', look: 'is-nowrap', cell: (x) => r.names.get(x.brand_id) };
/** On upright paper what a line is about stands under its title, so the numbers have room */
const Told = ({ title, about }) => (
  <>
    {title}
    <br />
    <span className="rp-dim">{about.filter(Boolean).join(' · ')}</span>
  </>
);
const perUnit = (chart) => (chart?.[0]?.unit === 'month' ? 'per month' : 'per week');

// ------------------------------------------------------------------ 06 · Audience
const LISTS = [
  ['age', 'Age groups', ageLabel],
  ['gender', 'Gender', (label) => GENDER[label] ?? label],
  ['city', 'Top cities', (label) => label],
  ['country', 'Top countries', (label) => label],
];
const hasAudience = (d) => d.now.followers != null || d.now.new_followers != null || LISTS.some(([key]) => d[key].rows.length > 0);

/** One list; with both platforms their percentages stand beside each other, and the bar is about all */
function AudienceList({ title, naming, sides }) {
  const full = sides.filter(([, list]) => list.rows.length);
  // when only one platform has this list, it is that platform's list
  const shown = full.length === 2 ? [[full[1][0], full[1][1]]] : full;
  if (!shown.length) return <div className="rp-6 rp-keep"><h3>{title}</h3><None /></div>;
  const rows = sideBySide(shown.map(([, list]) => list.rows));
  const max = Math.max(...rows.map((x) => x.percents[0] ?? 0)) || 1;
  return (
    <div className="rp-6 rp-keep">
      <h3>{title}</h3>
      <table className="rp-table rp-bars">
        {shown.length > 1 && (
          <thead>
            <tr>
              <th scope="col" colSpan="2" aria-label={title} />
              {shown.map(([name]) => (
                <th key={name} scope="col" className="is-num">
                  {name}
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {rows.map((x) => (
            <tr key={x.label}>
              <td>{naming(x.label)}</td>
              <td className="is-bar">
                <Bar share={((x.percents[0] ?? 0) / max) * 100} color={GREEN} />
              </td>
              {x.percents.map((p, i) => (
                <td key={shown[i][0]} className={`is-num${i ? ' is-soft' : ' is-strong'}${p == null ? ' is-none' : ''}`}>
                  {showPct(p, 1)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="rp-note">{[shown.length === 1 && shown[0][0], ...listNotes(shown[0][1])].filter(Boolean).join(' · ')}</p>
    </div>
  );
}

export function AudienceReport({ r }) {
  const [all, instagram, tiktok] = r.data.audience;
  const both = hasAudience(instagram) && hasAudience(tiktok);
  const only = hasAudience(tiktok) ? 'TikTok' : 'Instagram';
  const sides = both ? [['All platforms', all], ['Instagram', instagram], ['TikTok', tiktok]] : [[only, all]];
  const cols = columns(all.chart ?? [], (c) => c.new_followers);
  const chart = both
    ? cols.map((c, i) => ({ key: c.key, label: c.label, future: c.future, values: [instagram, tiktok].map((d) => d.chart?.[i]?.new_followers ?? null) }))
    : cols.map((c) => ({ key: c.key, label: c.label, future: c.future, values: [c.value] }));
  return (
    <Section no="06" title="Audience" aside={`Compared with ${rangeLabel(all.period.prev_from, all.period.prev_to)}`}>
      {(hasAudience(all) || all.note) && (
        <>
          <Table
            rows={sides}
            keyOf={([name]) => name}
            cols={[
              { title: 'Platform', cell: ([name]) => name },
              { title: 'Followers', num: true, look: 'is-strong', cell: ([, d]) => showNum(d.now.followers) },
              { title: 'Counted on', num: true, cell: ([, d]) => (d.now.followers_on ? dayLabel(d.now.followers_on) : '–') },
              { title: 'New followers', num: true, look: 'is-strong', cell: ([, d]) => showSigned(d.now.new_followers) },
              { title: 'Before', num: true, cell: ([, d]) => showSigned(d.prev.new_followers) },
              { title: 'Change', num: true, cell: ([, d]) => <Change of={change(d.now.new_followers, d.prev.new_followers)} /> },
              { title: 'Growth', num: true, cell: ([, d]) => showPct(d.now.growth) },
              { title: 'Top country', num: true, cell: ([, d]) => topRow(d.country)?.label },
              { title: 'Main age group', num: true, cell: ([, d]) => (d.age.rows.length ? ageLabel(topRow(d.age).label) : '–') },
            ]}
          />
          <Columns
            title={`New followers ${perUnit(all.chart)}`}
            cols={chart}
            series={both ? [{ name: 'Instagram', color: GREEN, show: showSigned }, { name: 'TikTok', color: VIOLET, show: showSigned }] : [{ name: 'New followers', color: GREEN, show: showSigned }]}
            width={FULL}
          />
          <div className="rp-grid">
            {LISTS.map(([key, title, naming]) => (
              <AudienceList key={key} title={title} naming={naming} sides={both ? [['All', all[key]], ['Instagram', instagram[key]], ['TikTok', tiktok[key]]] : [[only, all[key]]]} />
            ))}
          </div>
          {all.note && (
            <div className="rp-keep rp-words">
              <h3>
                Audience observation <span className="rp-dim">{monthLabel(all.note.month.slice(0, 7))}</span>
              </h3>
              <p>{all.note.body}</p>
            </div>
          )}
        </>
      )}
    </Section>
  );
}

// ------------------------------------------------------------------ 07 · Paid ads
function Totals({ now, prev }) {
  const [a, b] = [{ ...now, ...rates(now) }, { ...prev, ...rates(prev) }];
  const rows = [
    ['Media spend', 'spend', showMoney, 'none'],
    ['Impressions', 'impressions', showNum, 'up'],
    ['Reach', 'reach', showNum, 'up'],
    ['Clicks', 'clicks', showNum, 'up'],
    ['Click-through rate (CTR)', 'ctr', showPct, 'up'],
    ['Cost per click (CPC)', 'cpc', showMoney, 'down'],
    ['Cost per 1.000 impressions (CPM)', 'cpm', showMoney, 'down'],
  ];
  return (
    <Table
      rows={rows}
      keyOf={([title]) => title}
      cols={[
        { title: 'Total', cell: ([title]) => title },
        { title: 'This period', num: true, look: 'is-strong', cell: ([, key, show]) => show(a[key]) },
        { title: 'Before', num: true, cell: ([, key, show]) => show(b[key]) },
        { title: 'Change', num: true, cell: ([, key, , good]) => <Change of={change(a[key], b[key], good)} /> },
      ]}
    />
  );
}

export function PaidAdsReport({ r }) {
  const { ads } = r.data;
  const { now, prev, running, left_out: leftOut } = ads;
  const words = resultWords(r.type);
  const lines = efficiency(ads, r.type);
  const spent = now.total.spend;
  const kinds = kindsOf(now.total.results, r.type).filter((type) => now.total.results[type]);
  const weeks = columns(ads.chart ?? [], (c) => c.spend);
  const asOf = running.map((c) => c.as_of).sort().at(-1);
  const some = now.total.rows > 0;
  return (
    <Section no="07" title="Paid ads" aside={some && `Compared with ${rangeLabel(ads.period.prev_from, ads.period.prev_to)}`}>
      {(some || running.length > 0) && (
        <>
          {!some && <None />}
          {some && (
            <>
              <div className="rp-grid">
                <div className="rp-7 rp-keep">
                  <Totals now={now.total} prev={prev.total} />
                </div>
                <div className="rp-5 rp-keep rp-eff">
                  <h3>Efficiency vs target</h3>
                  {lines.map((e) => (
                    <div key={e.label}>
                      <p>
                        <span>{e.label}</span>
                        <strong className={`rp-change is-${e.tone}`}>{e.verdict}</strong>
                      </p>
                      <Bar share={e.width ?? 0} tone={e.tone} />
                      <p className="rp-dim">{e.detail}</p>
                    </div>
                  ))}
                  {!lines.length && <None>No targets set for this period.</None>}
                </div>
              </div>
              <h3>By platform</h3>
              <Table
                rows={[['Meta (FB + IG)', now.meta], ['TikTok', now.tiktok]]}
                total={['Total', now.total]}
                keyOf={([name]) => name}
                cols={[
                  { title: 'Platform', cell: ([name]) => name },
                  { title: 'Spend', num: true, cell: ([, x]) => showMoney(x.spend) },
                  { title: 'Share', num: true, cell: ([, x]) => showPct(ratio(x.spend, spent, 100), 1) },
                  { title: 'Impressions', num: true, cell: ([, x]) => showNum(x.impressions) },
                  { title: 'Reach', num: true, cell: ([, x]) => showNum(x.reach) },
                  { title: 'Clicks', num: true, cell: ([, x]) => showNum(x.clicks) },
                  { title: 'CTR', num: true, cell: ([, x]) => showPct(rates(x).ctr) },
                  { title: words.label, num: true, cell: ([, x]) => showNum(x.results[r.type]?.results) },
                  { title: `Cost / ${words.one}`, num: true, cell: ([, x]) => showMoney(x.results[r.type]?.cost) },
                ]}
              />
              {kinds.length > 0 && (
                <>
                  <h3>By kind of result</h3>
                  <Table
                    rows={kinds}
                    keyOf={(type) => type}
                    cols={[
                      { title: 'Result', cell: (type) => resultWords(type).label },
                      { title: 'Results', num: true, look: 'is-strong', cell: (type) => showNum(now.total.results[type].results) },
                      { title: 'Before', num: true, cell: (type) => showNum(prev.total.results[type]?.results) },
                      { title: 'Change', num: true, cell: (type) => <Change of={change(now.total.results[type].results, prev.total.results[type]?.results)} /> },
                      { title: 'Cost per result', num: true, look: 'is-strong', cell: (type) => showMoney(now.total.results[type].cost) },
                      { title: 'Cost before', num: true, cell: (type) => showMoney(prev.total.results[type]?.cost) },
                      { title: 'Cost change', num: true, cell: (type) => <Change of={change(now.total.results[type].cost, prev.total.results[type]?.cost, 'down')} /> },
                      { title: 'Spend', num: true, cell: (type) => showMoney(now.total.results[type].spend) },
                    ]}
                  />
                </>
              )}
              <Columns
                title={`Spend ${perUnit(ads.chart)}, and ${words.many} under it`}
                cols={weeks.map((w, i) => ({ key: w.key, label: w.label, future: w.future, values: [w.value], note: w.future ? null : showNum(ads.chart[i].results[r.type]) }))}
                series={[{ name: 'Spend', color: GREEN, show: showMoney }]}
                width={FULL}
              />
            </>
          )}
          {leftOut > 0 && (
            <p className="rp-note">
              {count(leftOut, 'campaign row')} {leftOut === 1 ? 'covers' : 'cover'} more days than this period and {leftOut === 1 ? 'isn’t' : 'aren’t'} counted.
            </p>
          )}
          <h3>
            Campaigns running now {asOf && <span className="rp-dim">as of {dayLabel(asOf)}, whatever the period</span>}
          </h3>
          {running.length ? (
            <Table
              rows={running}
              keyOf={(c) => `${c.brand_id}|${c.platform}|${c.campaign}`}
              cols={[
                { title: 'Campaign', look: 'is-strong is-text', cell: (c) => c.campaign },
                accountColumn(r),
                { title: 'Platform', look: 'is-nowrap', cell: (c) => ADS_NAME[c.platform] },
                { title: 'Budget', look: 'is-nowrap', cell: budgetText },
                { title: 'Ends', look: 'is-nowrap', cell: (c) => (c.ends_on ? dayLabel(c.ends_on) : 'Ongoing') },
                { title: 'Spend', num: true, cell: (c) => showMoney(c.spend) },
                { title: 'Results', num: true, cell: (c) => <ResultCell n={c.results} type={c.result_type} /> },
                { title: 'Cost / result', num: true, cell: (c) => showMoney(c.cost) },
                running.some((c) => c.as_of !== asOf) && { title: 'As of', num: true, cell: (c) => shortRange(c.as_of, c.as_of) },
              ]}
            />
          ) : (
            <None>No campaigns running.</None>
          )}
        </>
      )}
    </Section>
  );
}

// ------------------------------------------------------------------ 08 · All campaigns (landscape, unless the browser can't turn a page)
export function Campaigns({ r }) {
  const list = sortCampaigns(r.data.ads.campaigns.map(withRates), { by: 'spend', desc: true });
  const total = campaignTotal(list);
  const kinds = (show) => total.types.map((t) => <div key={t.type}>{show(t)}</div>);
  return (
    <Section no="08" title="All campaigns" aside={list.length > 0 && count(list.length, 'campaign')}>
      {list.length > 0 && (
        <Table
          className="rp-long"
          rows={list}
          total={{ total: true }}
          keyOf={(c, i) => `${c.brand_id}|${c.platform}|${c.campaign}|${i}`}
          cols={[
            { title: 'Dates', look: 'is-nowrap', cell: (c) => (c.total ? shortRange(r.period.from, r.period.to) : shortRange(c.first_day, c.last_day)) },
            ...(r.upright
              ? [{ title: 'Campaign', look: 'is-text', cell: (c) => <Told title={c.total ? 'Total' : c.campaign} about={c.total ? [count(list.length, 'campaign')] : [ADS_NAME[c.platform], r.names?.get(c.brand_id), AD_STATUS[c.status], c.objective]} /> }]
              : [
                  { title: 'Platform', look: 'is-nowrap', cell: (c) => (c.total ? 'Total' : ADS_NAME[c.platform]) },
                  r.names && { title: 'Account', look: 'is-nowrap', cell: (c) => (c.total ? '' : r.names.get(c.brand_id)) },
                  { title: 'Campaign', look: 'is-text', cell: (c) => (c.total ? count(list.length, 'campaign') : c.campaign) },
                  { title: 'Status', cell: (c) => (c.total ? '' : AD_STATUS[c.status]) },
                  { title: 'Objective', cell: (c) => (c.total ? '' : c.objective) },
                ]),
            ...CAMPAIGN_COLUMNS.map(([title, key, , show]) => ({
              title,
              num: true,
              cell: (c) => {
                if (key === 'results') return c.total ? kinds((t) => <ResultCell n={t.results} type={t.type} />) : <ResultCell n={c.results} type={c.result_type} />;
                if (key === 'cost' && c.total) return kinds((t) => showMoney(t.cost));
                return show((c.total ? total : c)[key]);
              },
            })),
          ]}
        />
      )}
    </Section>
  );
}

// ------------------------------------------------------------------ 09 · All posts (the same)
export function Posts({ r }) {
  const { posts } = r.data;
  const title = (p) => <PostLink link={p.link}>{p.title}</PostLink>;
  return (
    <Section no="09" title="All posts" aside={posts.length > 0 && count(posts.length, 'post')}>
      {posts.length > 0 && (
        <Table
          className="rp-long"
          rows={posts}
          keyOf={(p, i) => `${p.link}${i}`}
          cols={[
            { title: 'Date', look: 'is-nowrap', cell: (p) => tableDay(p.date) },
            ...(r.upright
              ? [{ title: 'Content', look: 'is-text', wide: true, cell: (p) => <Told title={title(p)} about={[PLATFORM_NAME[p.platform], r.names?.get(p.brand_id), FORMAT_NAME[p.format]]} /> }]
              : [
                  { title: 'Platform', look: 'is-nowrap', cell: (p) => PLATFORM_NAME[p.platform] },
                  accountColumn(r),
                  { title: 'Content', look: 'is-text', wide: true, cell: title },
                  { title: 'Format', look: 'is-nowrap', cell: (p) => FORMAT_NAME[p.format] ?? '–' },
                ]),
            ...POST_COLUMNS.map(([title, key, , show]) => ({ title, num: true, cell: (p) => show(p[key]) })),
            { title: 'Avg watch', num: true, cell: (p) => showSeconds(p.avg_watch_sec) },
          ]}
        />
      )}
    </Section>
  );
}

// ------------------------------------------------------------------ 10 · Content calendar
const RANK = Object.fromEntries(BRAND_ORDER.map((id, i) => [id, i]));
const byBrand = (a, b) => (RANK[a.brand_id] ?? 99) - (RANK[b.brand_id] ?? 99);

export function Calendar({ r }) {
  const { items, targets } = r.data.calendar;
  const uploaded = (t) => items.filter((i) => i.status === 'uploaded' && i.brand_id === t.brand_id && i.publish_date.slice(0, 7) === t.month.slice(0, 7)).length;
  const whole = r.data.overview.period.whole_months;
  return (
    <Section no="10" title="Content calendar" aside={items.length > 0 && count(items.length, 'piece')}>
      {(items.length > 0 || targets.length > 0) && (
        <>
          <h3>Targets</h3>
          {targets.length ? (
            <Table
              rows={[...targets].sort((a, b) => a.month.localeCompare(b.month) || byBrand(a, b))}
              keyOf={(t) => `${t.month}|${t.brand_id}`}
              cols={[
                { title: 'Month', look: 'is-nowrap', cell: (t) => monthLabel(t.month.slice(0, 7)) },
                accountColumn(r),
                { title: 'Target', num: true, look: 'is-strong', cell: (t) => showNum(t.target_total) },
                { title: 'Reels', num: true, cell: (t) => showNum(t.target_reels) },
                { title: 'Feed', num: true, cell: (t) => showNum(t.target_feed) },
                { title: whole ? 'Uploaded' : 'Uploaded in this period', num: true, look: 'is-strong', cell: (t) => showNum(uploaded(t)) },
              ]}
            />
          ) : (
            <None>No targets set for this period.</None>
          )}
          <h3>Every piece</h3>
          {items.length ? (
            <Table
              className="rp-long"
              rows={[...items].sort((a, b) => a.publish_date.localeCompare(b.publish_date) || byBrand(a, b) || (a.title ?? '').localeCompare(b.title ?? ''))}
              keyOf={(i) => i.id}
              cols={[
                { title: 'Date', look: 'is-nowrap', cell: (i) => `${formatWeekdayDate(i.publish_date)} ${i.publish_date.slice(0, 4)}` },
                accountColumn(r),
                { title: 'Title', look: 'is-text', wide: true, cell: (i) => i.title || 'Untitled' },
                { title: 'Format', look: 'is-nowrap', cell: (i) => TYPE_NAME[i.type] },
                { title: 'Status', look: 'is-nowrap', cell: (i) => <span className={`rp-status is-${i.status}`}>{STATUS_NAME[i.status] ?? '–'}</span> },
              ]}
            />
          ) : (
            <None>Nothing planned in this period.</None>
          )}
        </>
      )}
    </Section>
  );
}

// ------------------------------------------------------------------ 11 · About these numbers
const FED = [
  ['Account results', 'daily'],
  ['Posts', 'posts'],
  ['Audience', 'audience'],
  ['Paid ads', 'ads'],
  ['Targets', 'targets'],
  ['Executive summary', 'summary'],
  ['Audience observation', 'audience_note'],
];

export function About({ r }) {
  const { overview, calendar } = r.data;
  const { period, updated } = overview;
  const facts = [
    ['Views, reach, profile visits and new followers', 'The sum of the account results per day. An account without results per day: views and reach are the sum of its posts.'],
    ['Reach', 'A reach summed over days counts a person once per day: one person reached on three days counts three times. TikTok gives no reach and no saves.'],
    ['Followers', 'The newest number on or before the last day of the period. Growth is the new followers divided by the followers at the start.'],
    ['Engagement', 'Likes, comments, shares and saves of the posts published in the period, with their totals up to the last export.'],
    ['Engagement rate', '(Likes + comments + shares + saves) ÷ reach, or ÷ views when a post has no reach.'],
    ['Content published', 'Comes from the Beyondcy team tracker: the pieces with the status Uploaded and a publish date in the period. A piece posted on Instagram and TikTok counts once in the total.'],
    ['Paid ads', 'Campaign rows that lie completely inside the period. The cost per result only uses the money of the campaigns with that kind of result.'],
    ['Targets', 'Set per month. They count when the period is made of whole months and every month has one.'],
    [
      'Previous period',
      `${rangeLabel(period.prev_from, period.prev_to)}: ${period.running ? 'the same days one step earlier, because this period is still running' : period.whole_months ? 'just as many months, right before this period' : 'just as many days, right before this period'}.`,
    ],
    ['–', 'A number that isn’t known. A 0 is a real zero.'],
  ];
  return (
    <Section no="11" title="About these numbers">
      <Table
        rows={[...FED.map(([name, part]) => ({ name, ...newest(updated, [part]) })), { name: 'Content calendar', live: calendar.readAt }]}
        keyOf={(x) => x.name}
        cols={[
          { title: 'Part', cell: (x) => x.name },
          { title: 'Last updated', look: 'is-nowrap', cell: (x) => (x.live ? `Live from the Beyondcy team tracker, read ${stampLabel(x.live)}` : x.at ? stampLabel(x.at) : 'No data yet') },
          { title: 'Numbers up to', num: true, cell: (x) => (x.live ? '' : x.dataTo ? dayLabel(x.dataTo) : '–') },
        ]}
      />
      <dl className="rp-facts">
        {facts.map(([name, text]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{text}</dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}
