// The printed report, first half (update v10, file 05 §3): the cover and sections 01 to 05.
// `r` = { data, upright, one, name, handle, accounts, names, type, period, today } (see ReportPage.jsx).
import { AccountLogo } from '../accounts/AccountLogo.jsx';
import { orderBrands } from '../config/brandStyle.js';
import { columns, count, periodName, perPostOnly, showSigned, stampDay } from '../lib/labels.js';
import { safeHref } from '../lib/links.js';
import { dayLabel, rangeLabel, shownLabel, showMoney, showNum, showPct } from '../lib/period.js';
import { RESULTS, resultWords } from '../lib/results.js';
import { monthLabel } from '../lib/time.js';
import { bestFormat, FORMAT_LONG, mixParts, PLATFORM_ROWS, platformChange, platformParts, postingDays, RANK_BY } from '../pages/ContentPerformance.jsx';
import { BOXES, overviewSquares } from '../pages/Overview.jsx';
import { PLATFORM_NAME } from '../ui/PlatformTabs.jsx';
import { AIM, Bar, Change, Columns, FULL, GREEN, HALF, None, Section, Table, THIRD, VIOLET } from './bits.jsx';

const BASE = import.meta.env.BASE_URL;

// ------------------------------------------------------------------ the cover
export function Cover({ r }) {
  const { period } = r.data.overview;
  return (
    <header className="rp-cover">
      <img className="rp-cover-logo" src={`${BASE}logos/logo-wordmark-purple.png`} alt="Beyondcy" width="150" height="33" />
      <div className="rp-cover-who">
        <div className="rp-cover-logos">
          {r.accounts.map((a) => (
            <AccountLogo key={a.id} id={a.id} name={a.name} size={r.one ? 92 : 44} />
          ))}
        </div>
        <h1>{r.name}</h1>
        <p className="rp-cover-handle">{r.one ? r.handle : count(r.accounts.length, 'account')}</p>
      </div>
      <div className="rp-cover-what">
        <p className="rp-cover-kind">Performance report</p>
        <p className="rp-cover-period">{periodName(period)}</p>
        <p>
          {shownLabel(period, r.today)} · compared with {rangeLabel(period.prev_from, period.prev_to)}
        </p>
      </div>
      <div className="rp-cover-foot">
        <span>Made on {dayLabel(r.today)}</span>
        <span>Prepared by Beyondcy</span>
      </div>
    </header>
  );
}

const compared = (r) => `Compared with ${rangeLabel(r.data.overview.period.prev_from, r.data.overview.period.prev_to)}`;

/** The kinds of result there are: the one of the target (or the biggest) first, then the others */
export const kindsOf = (results, first) => [first, ...Object.keys(RESULTS).filter((type) => type !== first && results?.[type])];

/** A link when the address is one, else just the text */
export function PostLink({ link, children }) {
  const href = safeHref(link);
  return href ? (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  ) : (
    children
  );
}

// ------------------------------------------------------------------ 01 · At a glance
function Square({ s }) {
  return (
    <article className="rp-square">
      <p className="rp-square-label">{s.label}</p>
      <p className={`rp-square-value${s.value === '–' ? ' is-none' : ''}`}>
        {s.value}
        {s.unit && <small> {s.unit}</small>}
      </p>
      <p className="rp-square-change">{s.delta ? <Change of={s.delta} /> : ' '}</p>
      {s.goal ? <Bar share={s.goal.width ?? 0} tone={s.goal.tone ?? s.delta?.tone ?? 'neutral'} /> : <div className="rp-bar" />}
      <p className="rp-square-goal">
        <span>{s.goal?.left ?? 'No target set'}</span>
        <span>{s.goal?.right}</span>
      </p>
    </article>
  );
}

const KNOWN = ['views', 'reach', 'engagement', 'interactions', 'new_followers', 'profile_visits', 'followers'];
const hasNumbers = (now) => KNOWN.some((key) => now[key] != null) || now.ads.rows > 0 || now.content.total > 0;

export function Glance({ r }) {
  const { overview } = r.data;
  const kinds = kindsOf(overview.now.ads.results, r.type);
  const squares = [...overviewSquares(overview, r.type).slice(0, 4), ...kinds.flatMap((type) => overviewSquares(overview, type).slice(4))];
  const views = columns(overview.chart ?? [], (c) => c.views);
  const words = resultWords(r.type);
  const loose = perPostOnly(overview.chart, overview.now.views);
  return (
    <Section no="01" title="At a glance" aside={compared(r)} newPage>
      {hasNumbers(overview.now) && (
        <>
          <div className={`rp-squares${kinds.length > 1 ? ' is-four' : ''}`}>
            {squares.map((s) => (
              <Square key={s.label} s={s} />
            ))}
          </div>
          {!r.one && (
            <>
              <h3>Accounts</h3>
              <Table
                rows={orderBrands(overview.by_account ?? [])}
                keyOf={(a) => a.id}
                cols={[
                  { title: 'Account', look: 'is-name', cell: (a) => <><AccountLogo id={a.id} name={a.name} size={15} />{a.name}</> },
                  { title: 'Content / target', num: true, cell: (a) => `${showNum(a.now.content.total)} / ${showNum(a.content_target)}` },
                  { title: 'Views', num: true, cell: (a) => showNum(a.now.views) },
                  { title: 'New followers', num: true, cell: (a) => showSigned(a.now.new_followers) },
                  { title: 'Eng. rate', num: true, cell: (a) => showPct(a.now.er) },
                  { title: 'Media spend', num: true, cell: (a) => showMoney(a.now.ads.spend) },
                  { title: words.label, num: true, cell: (a) => showNum(a.now.ads.results[r.type]?.results) },
                  { title: `Cost / ${words.one}`, num: true, cell: (a) => showMoney(a.now.ads.results[r.type]?.cost) },
                  { title: 'Updated', num: true, cell: (a) => (a.updated ? stampDay(a.updated, r.today) : 'No data yet') },
                ]}
              />
            </>
          )}
          <Columns
            title={overview.chart?.[0]?.unit === 'month' ? 'Views per month' : 'Views per week'}
            cols={views.map((v) => ({ key: v.key, label: v.label, future: v.future, values: [v.value] }))}
            series={[{ name: 'Views', color: GREEN }]}
            width={FULL}
          />
          {loose > 0 && <p className="rp-note">{showNum(loose)} views are known only per post, not per day: they are in the total, not in these columns.</p>}
        </>
      )}
    </Section>
  );
}

// ------------------------------------------------------------------ 02 · Executive summary
export function Summary({ r }) {
  const { summary } = r.data.overview;
  const boxes = BOXES.map(([box, title, kind]) => ({ box, title, kind, points: summary?.boxes?.[box] ?? [] })).filter((b) => b.points.length);
  if (!r.one) return <Section no="02" title="Executive summary"><None>Open one account for its summary.</None></Section>;
  return (
    <Section no="02" title="Executive summary" aside={summary && monthLabel(summary.month.slice(0, 7))} newPage>
      {boxes.length > 0 && (
        <div className="rp-grid">
          {boxes.map((b) => (
            <article key={b.box} className={`rp-6 rp-box is-${b.kind}`}>
              <h3>{b.title}</h3>
              <ol>
                {b.points.map((p, i) => (
                  <li key={i}>
                    {p.head && <strong>{p.head}</strong>} {p.body}
                  </li>
                ))}
              </ol>
            </article>
          ))}
        </div>
      )}
    </Section>
  );
}

// ------------------------------------------------------------------ 03 · Progress over the last 6 months
export function Progress({ r }) {
  const months = r.data.trend.map((m) => ({ ...m, ym: m.month.slice(0, 7), ads: m.now.ads.results[r.type] }));
  const words = resultWords(r.type);
  const label = (ym) => monthLabel(ym).replace(/^(\w{3})\w* /, '$1 ');
  const chart = (title, series, valuesOf) => (
    <div className="rp-4">
      <Columns title={title} series={series} width={THIRD} short cols={months.map((m) => ({ key: m.ym, label: label(m.ym).slice(0, 3), future: m.ym > r.today.slice(0, 7), values: valuesOf(m) }))} />
    </div>
  );
  return (
    <Section no="03" title="Progress over the last 6 months" newPage>
      {months.some((m) => hasNumbers(m.now)) && (
        <>
          <Table
            rows={months}
            keyOf={(m) => m.ym}
            cols={[
              { title: 'Month', cell: (m) => <>{label(m.ym)}{m.ym === r.today.slice(0, 7) && <span className="rp-dim"> so far</span>}</> },
              { title: 'Content / target', num: true, cell: (m) => `${showNum(m.now.content.total)} / ${showNum(m.content_target)}` },
              { title: 'Views', num: true, cell: (m) => showNum(m.now.views) },
              { title: 'New followers', num: true, cell: (m) => showSigned(m.now.new_followers) },
              { title: 'Followers', num: true, cell: (m) => showNum(m.now.followers) },
              { title: 'Engagement', num: true, cell: (m) => showNum(m.now.engagement) },
              { title: 'Eng. rate', num: true, cell: (m) => showPct(m.now.er) },
              { title: 'Media spend', num: true, cell: (m) => showMoney(m.now.ads.spend) },
              { title: words.label, num: true, cell: (m) => showNum(m.ads?.results) },
              { title: `Cost / ${words.one}`, num: true, cell: (m) => showMoney(m.ads?.cost) },
            ]}
          />
          <div className="rp-grid rp-charts">
            {chart('Views', [{ name: 'Views', color: GREEN }], (m) => [m.now.views])}
            {chart('New followers', [{ name: 'New followers', color: GREEN, show: showSigned }], (m) => [m.now.new_followers])}
            {chart('Content published against target', [{ name: 'Published', color: GREEN }, { name: 'Target', color: AIM, quiet: true }], (m) => [m.now.content.total, m.content_target])}
          </div>
        </>
      )}
    </Section>
  );
}

// ------------------------------------------------------------------ 04 · Platforms
const SIDES = [['instagram', 'Instagram'], ['tiktok', 'TikTok'], ['total', 'Total']];

function PlatformTable({ now, prev }) {
  // the growth stands under the new followers: beside them it makes the table wider than the paper
  const value = (x, field, show) => {
    const text = show(x?.[field] ?? null);
    return field === 'new_followers' && x?.growth != null ? <>{text}<br />{showPct(x.growth)}</> : text;
  };
  return (
    <div className="rp-scroll">
      <table className="rp-table rp-plat">
        <thead>
          <tr>
            <th scope="col" rowSpan="2">
              Metric
            </th>
            {SIDES.map(([id, name]) => (
              <th key={id} scope="colgroup" colSpan="3" className="is-group">
                <span>{name}</span>
              </th>
            ))}
          </tr>
          <tr>
            {SIDES.flatMap(([id]) =>
              ['This period', 'Before', 'Change'].map((title) => (
                <th key={id + title} scope="col" className="is-num">
                  {title}
                </th>
              )),
            )}
          </tr>
        </thead>
        <tbody>
          {PLATFORM_ROWS.map(([title, field, show, bold]) => (
            <tr key={field} className={bold ? 'is-bold' : undefined}>
              <td>{field === 'reach' && now.total.reach_is_daily_sum ? 'Reach (sum per day)' : title}</td>
              {SIDES.flatMap(([id]) => {
                const [a, b] = [value(now[id], field, show), value(prev[id], field, show)];
                return [
                  <td key={`${id}a`} className={`is-num is-first${a === '–' ? ' is-none' : ''}`}>
                    {a}
                  </td>,
                  <td key={`${id}b`} className="is-num is-soft">
                    {b}
                  </td>,
                  <td key={`${id}c`} className="is-num">
                    <Change of={platformChange(now[id], prev[id], field)} />
                  </td>,
                ];
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Parts of a whole as lying bars: how many, and which share */
function Parts({ title, parts, colors }) {
  const total = parts.reduce((sum, p) => sum + (p.value ?? 0), 0);
  return (
    <div className="rp-6 rp-keep">
      <h3>{title}</h3>
      {total > 0 ? (
        <table className="rp-table rp-bars">
          <tbody>
            {parts.map((p, i) => (
              <tr key={p.label}>
                <td>{p.label}</td>
                <td className="is-bar">
                  <Bar share={((p.value ?? 0) / total) * 100} color={colors?.[i] ?? GREEN} />
                </td>
                <td className={`is-num${p.value == null ? ' is-none' : ''}`}>{showNum(p.value)}</td>
                <td className="is-num is-strong">{p.value == null ? '–' : showPct((p.value / total) * 100, 1)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <None />
      )}
    </div>
  );
}

export function Platforms({ r }) {
  const { now, prev } = r.data.content;
  const known = PLATFORM_ROWS.some(([, field]) => !['followers', 'published'].includes(field) && now.total[field] != null);
  const loose = now.total.published_no_link;
  return (
    <Section no="04" title="Platforms" aside={compared(r)}>
      {known && (
        <>
          <PlatformTable now={now} prev={prev} />
          {loose > 0 && (
            <p className="rp-note">
              {count(loose, 'post')} {loose === 1 ? 'has' : 'have'} no Instagram or TikTok link in the tracker, so {loose === 1 ? 'it counts' : 'they count'} only in Total.
            </p>
          )}
          <div className="rp-grid">
            <Parts title="Views share by platform" parts={platformParts(now)} colors={[GREEN, VIOLET]} />
            <Parts title="Engagement mix" parts={mixParts(now.total)} />
          </div>
        </>
      )}
    </Section>
  );
}

// ------------------------------------------------------------------ 05 · What worked best
export function Best({ r }) {
  const { top, formats, weekdays, posts_total: total } = r.data.content;
  const best = bestFormat(formats);
  const days = postingDays(weekdays);
  return (
    <Section no="05" title="What worked best" aside={total > 0 && count(total, 'post')}>
      {total > 0 && (
        <>
          <div className="rp-grid">
            {RANK_BY.map(([by, name]) => (
              <div key={by} className="rp-6 rp-keep">
                <h3>The best by {name.toLowerCase()}</h3>
                {top[by]?.length ? (
                  <table className="rp-table rp-top">
                    <tbody>
                      {top[by].map((p, i) => (
                        <tr key={i}>
                          <td className="is-rank">{i + 1}</td>
                          <td>
                            <span className="rp-clamp">
                              <PostLink link={p.link}>{p.title}</PostLink>
                            </span>
                            <span className="rp-dim">{[r.names?.get(p.brand_id), PLATFORM_NAME[p.platform], dayLabel(p.date)].filter(Boolean).join(' · ')}</span>
                          </td>
                          <td className="is-num is-strong">{by === 'er' ? showPct(p.er) : showNum(p[by])}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <None />
                )}
              </div>
            ))}
          </div>
          <div className="rp-grid">
            <div className="rp-6 rp-keep">
              <h3>Formats</h3>
              <Table
                rows={formats}
                keyOf={(f) => f.format ?? 'none'}
                cols={[
                  { title: 'Format', cell: (f) => <>{FORMAT_LONG[f.format] ?? 'No format'}{f.format === best && <span className="rp-change is-good"> best</span>}</> },
                  { title: 'Posts', num: true, cell: (f) => showNum(f.posts) },
                  { title: 'Avg reach', num: true, cell: (f) => showNum(f.avg_reach) },
                  { title: 'Avg views', num: true, cell: (f) => showNum(f.avg_views) },
                  { title: 'Eng. rate', num: true, cell: (f) => showPct(f.er) },
                ]}
              />
            </div>
            <div className="rp-6">
              <Columns
                title={`Avg ${days.by} by posting day`}
                width={HALF}
                short
                series={[{ name: `Avg ${days.by}`, color: GREEN }]}
                cols={days.days.map((d) => ({ key: d.dow, label: d.name.slice(0, 3), values: [d.value], note: d.avg_engagement == null ? null : showNum(d.avg_engagement) }))}
              />
              {days.best && (
                <p className="rp-note">
                  Under the days: average engagement. Best: {days.best.name} for {days.by}
                  {days.talk === days.best && ' and engagement'}
                  {days.talk && days.talk !== days.best && `, ${days.talk.name} for engagement`}.
                </p>
              )}
            </div>
          </div>
        </>
      )}
    </Section>
  );
}
