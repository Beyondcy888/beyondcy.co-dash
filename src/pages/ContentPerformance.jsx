// 3 · Content Performance: the layout of the mock (design/Content.dc.html) with real numbers since update v10
// (file 04 §5): dash_content() for the table, the top 5, the formats and the days; dash_posts() for the database.
import { useEffect, useMemo, useState } from 'react';
import { useAccounts } from '../accounts/AccountContext.js';
import { FilterSelect } from '../calendar/Controls.jsx';
import { useDashData, useHeld } from '../data/useDashData.js';
import { usePosts } from '../data/usePosts.js';
import { DashPage, Empty, LoadError, Panel } from '../layout/DashPage.jsx';
import { count, showSigned } from '../lib/labels.js';
import { safeHref } from '../lib/links.js';
import { change, dayLabel, showNum, showPct } from '../lib/period.js';
import { Hint } from '../ui/Hint.jsx';
import { IconSearch } from '../ui/icons.jsx';
import { PLATFORM_NAME, PlatformTabs } from '../ui/PlatformTabs.jsx';
import { SortHead } from '../ui/SortHead.jsx';

const seconds = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 });
/** '6,4s' */
export const showSeconds = (n) => (n == null ? '–' : `${seconds.format(n)}s`);
/** '03 Oct 2026': in a column the days stand under each other */
export const tableDay = (day) => dayLabel(day).padStart(11, '0');

export const FORMAT_NAME = { reel: 'Reels', carousel: 'Carousel', image: 'Image', story: 'Story', video: 'TikTok video', other: 'Other' };
export const FORMAT_LONG = { ...FORMAT_NAME, reel: 'Short video (Reels)', image: 'Single image' };
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// ------------------------------------------------------------------ Platform Performance
/** [title, field, how it is written, bold] */
export const PLATFORM_ROWS = [
  ['Followers', 'followers', showNum],
  ['Follower growth', 'new_followers', showSigned],
  ['Reach', 'reach', showNum],
  ['Content interactions', 'interactions', showNum],
  ['Views', 'views', showNum],
  ['Likes', 'likes', showNum],
  ['Comments', 'comments', showNum],
  ['Shares', 'shares', showNum],
  ['Saves', 'saves', showNum],
  ['Engagement', 'engagement', showNum, true],
  ['Engagement rate', 'er', showPct, true],
  ['Profile visits', 'profile_visits', showNum],
  ['Content published', 'published', showNum],
];
export const REACH_HINT = 'One person reached on three days counts three times.';

/** The change of one number of a platform; a total that wasn't read again since the period before didn't "stay the same" */
export const platformChange = (now, prev, field) => (field === 'followers' && now?.followers_on === prev?.followers_on ? null : change(now?.[field] ?? null, prev?.[field]));

function Cell({ now, prev, field, show }) {
  const value = now?.[field] ?? null;
  const delta = platformChange(now, prev, field);
  return (
    <td className={value == null ? 'is-none' : undefined}>
      <span className="cp-cell">
        <span className="cp-cell-value">
          {field === 'new_followers' && now?.growth != null && <span className="dash-dim">{showPct(now.growth)} </span>}
          {show(value)}
        </span>
        <span className={`cp-cell-delta${delta ? ` is-${delta.tone}` : ''}`}>{delta?.text}</span>
      </span>
    </td>
  );
}

function PlatformTable({ now, prev }) {
  return (
    <div className="b360-card cp-table-card cp-plat-card">
      <table className="cp-plat">
        <thead>
          <tr>
            <th scope="col">Metric</th>
            <th scope="col">Instagram</th>
            <th scope="col">TikTok</th>
            <th scope="col">Total</th>
          </tr>
        </thead>
        <tbody>
          {PLATFORM_ROWS.map(([title, field, show, bold]) => (
            <tr key={field} className={bold ? 'cp-is-bold' : undefined}>
              <th scope="row">
                {field === 'reach' && now.total.reach_is_daily_sum ? (
                  <>
                    Reach (sum per day) <Hint label="How this reach is counted">{REACH_HINT}</Hint>
                  </>
                ) : (
                  title
                )}
              </th>
              {['instagram', 'tiktok', 'total'].map((platform) => (
                <Cell key={platform} now={now[platform]} prev={prev[platform]} field={field} show={show} />
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The parts of a ring: [{ label, value, color, text }]; null when there is nothing to divide */
export function ringOf(parts) {
  const total = parts.reduce((sum, p) => sum + (p.value ?? 0), 0);
  if (!(total > 0)) return null;
  let at = 0;
  return { total, arcs: parts.map((p) => ({ ...p, from: at, to: (at += ((p.value ?? 0) / total) * 100) })) };
}
export const platformParts = (now) => [
  { label: 'Instagram', value: now.instagram?.views ?? null, color: 'var(--good)' },
  { label: 'TikTok', value: now.tiktok?.views ?? null, color: 'var(--brand)' },
];
export const mixParts = (total) => [
  { label: 'Likes', value: total?.likes ?? null, color: 'var(--good)' },
  { label: 'Comments', value: total?.comments ?? null, color: '#f0a24a' },
  { label: 'Shares', value: total?.shares ?? null, color: '#7fb2e5' },
  { label: 'Saves', value: total?.saves ?? null, color: 'var(--brand)' },
];

function Donut({ title, parts, center, share, glow }) {
  const ring = ringOf(parts);
  const text = (p) => (p.value == null ? '–' : share ? showPct((p.value / ring.total) * 100, 1) : showNum(p.value));
  return (
    <article className="b360-card cp-donut">
      <h3>{title}</h3>
      {ring ? (
        <div className="cp-donut-body">
          <div className="cp-ring">
            <div
              className="cp-ring-arc"
              role="img"
              aria-label={`${title}: ${parts.map((p) => `${p.label} ${text(p)}`).join(', ')}`}
              style={{ background: `conic-gradient(${ring.arcs.map((a) => `${a.color} ${a.from}% ${a.to}%`).join(', ')})`, filter: `drop-shadow(0 0 14px ${glow})` }}
            />
            <div className="cp-ring-center">
              <strong>{showNum(ring.total)}</strong>
              <span>{center}</span>
            </div>
          </div>
          <ul className="cp-legend">
            {parts.map((p) => (
              <li key={p.label}>
                <span className="cp-legend-dot" aria-hidden="true" style={{ '--dot': p.color }} />
                <span className="cp-legend-label">{p.label}</span>
                <strong className="tnum">{text(p)}</strong>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="dash-quiet">No data yet</p>
      )}
    </article>
  );
}

function PlatformPanel({ data }) {
  const { now, prev } = data;
  // followers can be an older number, and what is published comes from the tracker: neither is a result of the period
  const known = PLATFORM_ROWS.some(([, field]) => !['followers', 'published'].includes(field) && now.total[field] != null);
  const loose = known ? now.total.published_no_link : 0;
  return (
    <Panel
      id="plat"
      title="Platform Performance"
      sub="Results for the period, split by platform."
      className="cp-panel"
      parts={['daily', 'posts']}
      updated={data.updated}
    >
      {known ? (
        <div className="cp-row">
          <PlatformTable now={now} prev={prev} />
          <div className="cp-donuts">
            <Donut title="Views share by platform" parts={platformParts(now)} center="total views" share glow="rgba(158, 205, 90, 0.45)" />
            <Donut title="Engagement mix" parts={mixParts(now.total)} center="engagements" glow="rgba(132, 114, 182, 0.45)" />
          </div>
        </div>
      ) : (
        <Empty data={data} parts={['daily', 'posts']} />
      )}
      {loose > 0 && (
        <p className="dash-quiet">
          {count(loose, 'post')} {loose === 1 ? 'has' : 'have'} no Instagram or TikTok link in the tracker, so {loose === 1 ? 'it counts' : 'they count'} only in Total.
        </p>
      )}
    </Panel>
  );
}

// ------------------------------------------------------------------ Top Performing Content
export const RANK_BY = [
  ['reach', 'Reach'],
  ['engagement', 'Engagement'],
  ['er', 'Engagement rate'],
  ['views', 'Views'],
];

function TopContent({ data, names }) {
  const [by, setBy] = useState('reach');
  const label = RANK_BY.find(([id]) => id === by)[1];
  const posts = data.top[by] ?? [];
  return (
    <Panel
      id="top"
      title="Top Performing Content"
      sub="The 5 best posts of the period, ranked by the metric you choose."
      className="cp-panel"
      parts={['posts']}
      updated={data.updated}
      tools={
        <div className="cp-seg" role="group" aria-label="Rank by">
          {RANK_BY.map(([id, name]) => (
            <button key={id} type="button" aria-pressed={id === by} onClick={() => setBy(id)}>
              {name}
            </button>
          ))}
        </div>
      }
    >
      {!data.posts_total && <Empty data={data} parts={['posts']} />}
      {data.posts_total > 0 && !posts.length && <p className="dash-quiet">None of these posts has {by === 'er' ? 'an engagement rate' : `a number for ${label.toLowerCase()}`}.</p>}
      {posts.length > 0 && (
        <div className="cp-top">
          {posts.map((p, i) => {
            const href = safeHref(p.link);
            const Card = href ? 'a' : 'article';
            return (
              <Card key={`${p.link}${i}`} className="b360-card cp-post" {...(href ? { href, target: '_blank', rel: 'noopener noreferrer' } : {})}>
                <div className="cp-thumb" aria-hidden="true">
                  <span className="cp-thumb-rank">{String(i + 1).padStart(2, '0')}</span>
                  <span className="cp-thumb-format">{FORMAT_NAME[p.format] ?? 'Post'}</span>
                </div>
                <div className="cp-post-text">
                  <h3>{p.title}</h3>
                  <p>{[names?.get(p.brand_id), PLATFORM_NAME[p.platform], dayLabel(p.date)].filter(Boolean).join(' · ')}</p>
                </div>
                <div className="cp-post-metric">
                  <span>{label}</span>
                  <strong>{by === 'er' ? showPct(p.er) : showNum(p[by])}</strong>
                </div>
                {href && <span className="sr-only">(opens in a new tab)</span>}
              </Card>
            );
          })}
        </div>
      )}
    </Panel>
  );
}

// ------------------------------------------------------------------ Content Analysis
/** The format with the highest engagement rate, among those with at least 3 posts */
export function bestFormat(formats) {
  const enough = formats.filter((f) => f.posts >= 3 && f.er != null);
  return enough.sort((a, b) => b.er - a.er)[0]?.format ?? null;
}

/** The seven days, Sunday first, by reach (or by views when no post has a reach): what is best, and what is worst */
export function postingDays(weekdays) {
  const by = weekdays.some((d) => d.avg_reach != null) ? 'reach' : 'views';
  const days = [...weekdays].sort((a, b) => (a.dow % 7) - (b.dow % 7)).map((d) => ({ ...d, name: DAYS[d.dow % 7], value: d[`avg_${by}`] }));
  const known = days.filter((d) => d.value != null);
  const top = (list, key) => list.reduce((best, d) => (d[key] != null && (!best || d[key] > best[key]) ? d : best), null);
  const best = top(known, 'value');
  const talk = top(days, 'avg_engagement');
  // "worst" says something only when there are a few days to compare
  const worst = known.length >= 3 ? known.reduce((low, d) => (d.value < low.value ? d : low)) : null;
  return {
    by,
    best,
    talk,
    days: days.map((d) => ({
      ...d,
      share: d.value == null ? 0 : Math.max(0.05, d.value / (best.value || 1)),
      kind: d === best ? 'best' : d === talk ? 'sat' : d === worst ? 'worst' : 'dim',
    })),
  };
}

function Formats({ formats }) {
  const best = bestFormat(formats);
  const max = Math.max(1, ...formats.flatMap((f) => [f.avg_reach ?? 0, f.avg_views ?? 0]));
  return (
    <article className="b360-card cp-formats">
      <h3>Performance by format</h3>
      {formats.map((f) => (
        <div key={f.format ?? 'none'} className="cp-format">
          <div className="cp-format-head">
            <strong>
              {FORMAT_LONG[f.format] ?? 'No format'} <span>· {count(f.posts, 'post')}</span>
            </strong>
            <span className={f.format === best ? 'cp-er cp-is-best' : 'cp-er'}>
              {f.format === best && 'Best · '}ER {showPct(f.er)}
            </span>
          </div>
          {[
            ['Avg reach', f.avg_reach, 'cp-is-reach'],
            ['Avg views', f.avg_views, 'cp-is-views'],
          ].map(([name, value, look]) => (
            <div key={name} className="cp-meter">
              <span>{name}</span>
              <div className="cp-meter-track" aria-hidden="true">
                {value != null && <div className={look} style={{ width: `${(value / max) * 100}%` }} />}
              </div>
              <strong className={value == null ? 'is-none' : undefined}>{showNum(value)}</strong>
            </div>
          ))}
        </div>
      ))}
    </article>
  );
}

function PostingDays({ weekdays }) {
  const { by, best, talk, days } = postingDays(weekdays);
  return (
    <article className="b360-card cp-days">
      <div className="cp-days-head">
        <h3>Avg {by} by posting day</h3>
        {best && (
          <span>
            Best: {best.name} for {by}
            {talk === best && ' and engagement'}
            {talk && talk !== best && ` · ${talk.name} for engagement`}
          </span>
        )}
      </div>
      {best ? (
        <div className="cp-days-chart" role="img" aria-label={`Average ${by} per post by day: ${days.map((d) => `${d.name} ${showNum(d.value)}`).join(', ')}`}>
          {days.map((d) => (
            <div key={d.dow} className={`cp-day cp-is-${d.kind}`}>
              <span className={`cp-day-reach${d.value == null ? ' is-none' : ''}`}>{showNum(d.value)}</span>
              {d.value != null && <div className="cp-day-bar" style={{ '--share': d.share }} />}
              <span className="cp-day-name">{d.name.slice(0, 3)}</span>
              <span className="cp-day-eng">{d.avg_engagement == null ? '–' : `${showNum(d.avg_engagement)} eng`}</span>
            </div>
          ))}
        </div>
      ) : (
        <p className="dash-quiet">No data yet</p>
      )}
    </article>
  );
}

function Analysis({ data }) {
  return (
    <Panel
      id="ana"
      title="Content Analysis"
      sub="Which formats and posting days work best. Averages per post."
      className="cp-panel"
      parts={['posts']}
      updated={data.updated}
    >
      {data.posts_total ? (
        <div className="cp-row">
          <Formats formats={data.formats} />
          <PostingDays weekdays={data.weekdays} />
        </div>
      ) : (
        <Empty data={data} parts={['posts']} />
      )}
    </Panel>
  );
}

// ------------------------------------------------------------------ Content Database
const NUM = 'cp-is-num';
/** The numbers of a post, each a column that sorts: [title, key, look, how it is written] */
export const POST_COLUMNS = [
  ['Views', 'views', NUM, showNum],
  ['Reach', 'reach', NUM, showNum],
  ['Likes', 'likes', `${NUM} cp-is-soft`, showNum],
  ['Comments', 'comments', `${NUM} cp-is-soft`, showNum],
  ['Shares', 'shares', `${NUM} cp-is-soft`, showNum],
  ['Saves', 'saves', `${NUM} cp-is-soft`, showNum],
  ['Engagement', 'engagement', `${NUM} cp-is-strong`, showNum],
  ['ER', 'er', `${NUM} cp-is-strong cp-is-up`, showPct],
];

const FORMAT_OPTIONS = {
  instagram: ['reel', 'carousel', 'image', 'story', 'other'],
  tiktok: ['video', 'other'],
};

function Database({ data, posts, table, setTable, tab, names }) {
  const [text, setText] = useState(table.query);
  // the database is asked 300ms after the last letter
  useEffect(() => {
    if (text.trim() === table.query) return undefined;
    const timer = setTimeout(() => setTable((t) => ({ ...t, query: text.trim() })), 300);
    return () => clearTimeout(timer);
  }, [text, table.query, setTable]);

  const { rows, total, more } = posts;
  const platform = tab ?? table.platform;
  const formats = platform ? FORMAT_OPTIONS[platform] : Object.keys(FORMAT_NAME);
  const filtered = Boolean(table.query || table.format || (!tab && table.platform));
  const sort = { by: table.sort, desc: table.desc };
  const onSort = ({ by, desc }) => setTable((t) => ({ ...t, sort: by, desc }));
  const clear = () => {
    setText('');
    setTable((t) => ({ ...t, query: '', format: '', platform: '' }));
  };

  return (
    <Panel
      id="db"
      title="Content Database"
      sub="Every post of the period with its full results."
      className="cp-panel"
      parts={['posts']}
      updated={data.updated}
      tools={
        <div className="dash-filters">
          {!tab && (
            <FilterSelect
              name="Platform"
              value={table.platform}
              onChange={(value) => setTable((t) => ({ ...t, platform: value, format: value && !FORMAT_OPTIONS[value].includes(t.format) ? '' : t.format }))}
              options={[{ value: '', label: 'All platforms' }, ...Object.entries(PLATFORM_NAME).map(([value, label]) => ({ value, label }))]}
            />
          )}
          <FilterSelect
            name="Format"
            value={formats.includes(table.format) ? table.format : ''}
            onChange={(value) => setTable((t) => ({ ...t, format: value }))}
            options={[{ value: '', label: 'All formats' }, ...formats.map((value) => ({ value, label: FORMAT_NAME[value] }))]}
          />
          <label className="cp-search">
            <IconSearch />
            <span className="sr-only">Search content</span>
            <input type="search" placeholder="Search content" maxLength={100} value={text} onChange={(e) => setText(e.target.value)} />
          </label>
        </div>
      }
    >
      {posts.status === 'error' ? (
        <LoadError message={posts.error} onRetry={posts.reload} />
      ) : !data.posts_total ? (
        <Empty data={data} parts={['posts']} />
      ) : (
        <div className={`b360-card cp-table-card cp-db-card${posts.stale ? ' is-stale' : ''}`} aria-busy={posts.stale}>
          <table className={names ? 'cp-db has-account' : 'cp-db'}>
            <thead>
              <tr>
                <SortHead id="date" label="Date" sort={sort} onSort={onSort} />
                <th scope="col">Platform</th>
                {names && <th scope="col">Account</th>}
                <th scope="col">Content</th>
                <th scope="col">Format</th>
                {POST_COLUMNS.map(([title, key]) => (
                  <SortHead key={key} id={key} label={title} sort={sort} onSort={onSort} className={NUM} />
                ))}
                <th scope="col" className={NUM}>
                  Avg watch
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p, i) => {
                const href = safeHref(p.link);
                return (
                  <tr key={`${p.link}${i}`}>
                    <td className="cp-is-muted">{tableDay(p.date)}</td>
                    <td className="cp-db-platform">
                      <span>
                        <span className={p.platform === 'tiktok' ? 'cp-pdot cp-is-tiktok' : 'cp-pdot'} aria-hidden="true" />
                        {PLATFORM_NAME[p.platform]}
                      </span>
                    </td>
                    {names && <td>{names.get(p.brand_id)}</td>}
                    <td className="cp-db-title">
                      {href ? (
                        <a className="cp-db-name" href={href} title={p.title} target="_blank" rel="noopener noreferrer">
                          {p.title}
                        </a>
                      ) : (
                        <span className="cp-db-name" title={p.title}>
                          {p.title}
                        </span>
                      )}
                    </td>
                    <td className="cp-is-muted">{FORMAT_NAME[p.format] ?? '–'}</td>
                    {POST_COLUMNS.map(([, key, look, show]) => (
                      <td key={key} className={p[key] == null ? `${NUM} is-none` : look}>
                        {show(p[key])}
                      </td>
                    ))}
                    <td className={p.avg_watch_sec == null ? `${NUM} is-none` : `${NUM} cp-is-muted`}>{showSeconds(p.avg_watch_sec)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!rows.length && <p className="dash-quiet">No post matches this.</p>}
          <div className="cp-db-foot">
            <span role="status">
              Showing {showNum(rows.length)} of {count(total, 'post')}
              {more.error && <span className="dash-warn"> · {more.error}</span>}
            </span>
            {filtered && (
              <button type="button" onClick={clear}>
                Clear filters
              </button>
            )}
            {more.left > 0 && (
              <button type="button" onClick={more.load} disabled={more.busy}>
                {more.busy ? 'Loading…' : 'Load more'}
              </button>
            )}
          </div>
        </div>
      )}
    </Panel>
  );
}

// ------------------------------------------------------------------ the page
const START = { query: '', platform: '', format: '', sort: 'date', desc: true };

export function ContentPerformance() {
  const { account, accounts, period } = useAccounts();
  const [tab, setTab] = useState(null);
  const [table, setTable] = useState(START);
  const where = { account, from: period.from, to: period.to };
  const content = useDashData('content', { ...where, platform: tab });
  const posts = usePosts({ ...where, platform: tab ?? (table.platform || null), format: table.format || null, query: table.query || null, sort: table.sort, desc: table.desc });

  // the table and the panels above it always belong to the same account and period: the old ones stay until both are in
  const here = JSON.stringify([account, period.from, period.to]);
  const of = (asked) => asked && JSON.stringify([asked.account, asked.from, asked.to]);
  const together = !content.stale && content.data && (posts.error || of(posts.asked) === here);
  const pair = useMemo(() => (together ? { data: content.data, posts } : null), [together, content.data, posts]);
  const view = useHeld(pair);
  const request = { ...content, data: view?.data ?? null, status: content.status === 'ready' && !view ? 'loading' : content.status };

  // with all accounts in one list, a post says whose it is
  const byId = useMemo(() => new Map(accounts.map((a) => [a.id, a.name])), [accounts]);
  const names = view && view.data.brand == null ? byId : null;

  return (
    <DashPage className="cp-page" request={request} stale={Boolean(view) && !pair}>
      {(data) => (
        <>
          <PlatformPanel data={data} />
          <div className="dash-tabs">
            <PlatformTabs value={tab} onChange={setTab} />
          </div>
          <TopContent data={data} names={names} />
          <Analysis data={data} />
          <Database data={data} posts={view.posts} table={table} setTable={setTable} tab={tab} names={names} />
        </>
      )}
    </DashPage>
  );
}
