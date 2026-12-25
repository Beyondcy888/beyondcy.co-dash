// 4 · Audience: the layout of the mock (design-reference/Audience.dc.html) with real numbers since update v10
// (file 04 §5): dash_audience() of the chosen account, period and platform. The lists are kept per month: each
// card says which month it shows, because that can be an older one than the period.
import { useState } from 'react';
import { useAccounts } from '../accounts/AccountContext.js';
import { useDashData } from '../data/useDashData.js';
import { DashPage, Empty, Panel, Updated } from '../layout/DashPage.jsx';
import { columns, count, hasValues, monthSpan, showSigned } from '../lib/labels.js';
import { change, dayLabel, showNum, showPct } from '../lib/period.js';
import { monthLabel } from '../lib/time.js';
import { PlatformTabs } from '../ui/PlatformTabs.jsx';

const PARTS = ['audience', 'daily'];
export const GENDER = { women: 'Female', men: 'Male', other: 'Other' };
/** '25-34' → '25–34' */
export const ageLabel = (label) => label.replace(/-/g, '–');
export const topRow = (list) => list.rows.reduce((top, r) => (!top || r.percent > top.percent ? r : top), null);

/** Which month a list is of, and how several audiences became one: ['October 2026', 'Average of 2 audiences, …'] */
export function listNotes({ month, oldest_month: oldest, used, left_out: leftOut }) {
  return [
    month && monthSpan(oldest, month),
    used > 1 && `Average of ${used} audiences, weighted by followers`,
    leftOut > 0 && `${count(leftOut, 'audience')} ${leftOut === 1 ? 'is left out because its' : 'are left out because their'} number of followers isn’t known.`,
  ].filter(Boolean);
}

/** An older month than the period is what the reader has to notice, so it stands out. */
function Notes({ list, from }) {
  const old = list.month && list.month.slice(0, 7) < from.slice(0, 7);
  const notes = listNotes(list);
  if (!notes.length) return null;
  return (
    <div className="au-notes">
      {notes.map((text, i) => (
        <p key={text} className={`au-month${old && i === 0 ? ' is-old' : ''}`}>
          {text}
        </p>
      ))}
    </div>
  );
}

function Stat({ label, value, glow, children }) {
  return (
    <article className={`b360-card au-stat is-${glow}`}>
      <div className="b360-card-glow au-stat-glow" aria-hidden="true" />
      <p className="au-stat-label">{label}</p>
      <div className="au-stat-body">
        <p className={`au-stat-value${value === '–' ? ' is-none' : ''}`}>{value}</p>
        <p className="au-stat-sub">{children}</p>
      </div>
    </article>
  );
}

function Stats({ data }) {
  const { now, prev } = data;
  const delta = change(now.new_followers, prev.new_followers);
  const country = topRow(data.country);
  const age = topRow(data.age);
  return (
    <div className="au-row">
      <Stat label="Total followers" value={showNum(now.followers)} glow="brand">
        {now.followers_on ? `On ${dayLabel(now.followers_on)}` : 'No data yet'}
      </Stat>
      <Stat label="Follower growth" value={showSigned(now.new_followers)} glow="good">
        {delta && <span className={`au-delta is-${delta.tone}`}>{delta.text}</span>}
        {delta && ' against the period before'}
        {now.growth != null && `${delta ? ' · ' : ''}${showPct(now.growth)} growth`}
        {now.new_followers == null && 'No data yet'}
      </Stat>
      <Stat label="Top country" value={country?.label ?? '–'} glow="brand">
        {country ? `${showPct(country.percent, 1)} of followers` : 'No data yet'}
      </Stat>
      <Stat label="Main age group" value={age ? ageLabel(age.label) : '–'} glow="good">
        {age ? `${showPct(age.percent, 1)} of followers` : 'No data yet'}
      </Stat>
    </div>
  );
}

function Bars({ title, list, from, className = '', children }) {
  const max = Math.max(...list.rows.map((r) => r.percent), 0) || 1;
  return (
    <article className={`b360-card au-chart au-bars ${className}`}>
      <h3>{title}</h3>
      {list.rows.map((r, i) => (
        <div key={r.label} className={`au-bar-row${r.percent === max ? ' is-top' : ''}`}>
          {children(r, i)}
          <div className="au-track" aria-hidden="true">
            <div style={{ width: `${(r.percent / max) * 100}%` }} />
          </div>
          <strong>{showPct(r.percent, 1)}</strong>
        </div>
      ))}
      {!list.rows.length && <p className="dash-quiet">No data yet</p>}
      <Notes list={list} from={from} />
    </article>
  );
}

function Gender({ list, from, children }) {
  const rows = ['women', 'men', 'other'].map((id) => ({ id, percent: list.rows.find((r) => r.label === id)?.percent ?? null })).filter((r) => r.percent > 0);
  return (
    <article className="b360-card au-chart au-gender">
      <h3>Gender</h3>
      {rows.length ? (
        <>
          <div className="au-split" role="img" aria-label={rows.map((r) => `${GENDER[r.id]} ${showPct(r.percent, 1)}`).join(', ')}>
            {rows.map((r) => (
              <div key={r.id} className={`is-${r.id}`} style={{ flexGrow: r.percent }} />
            ))}
          </div>
          <div className="au-split-legend">
            {rows.map((r, i) => (
              <div key={r.id} className={i > 0 && i === rows.length - 1 ? 'is-end' : undefined}>
                <span className="au-key">
                  <span className={`au-dot is-${r.id}`} aria-hidden="true" />
                  {GENDER[r.id]}
                </span>
                <p className="au-share">{showPct(r.percent, 1)}</p>
              </div>
            ))}
          </div>
        </>
      ) : (
        <p className="dash-quiet">No data yet</p>
      )}
      <Notes list={list} from={from} />
      {children}
    </article>
  );
}

/** New followers per week or month: in the gender card, as in the mock, or in a wide card of its own */
function NewFollowers({ cols, per, wide }) {
  const title = `New followers per ${per}`;
  return (
    <div className={wide ? 'au-weekly is-wide' : 'au-weekly'}>
      <h3>{title}</h3>
      <div className="dash-scroll" tabIndex={cols.length > 6 ? 0 : undefined}>
        <div className="au-weeks" role="img" aria-label={`${title}: ${cols.map((c) => `${c.label} ${showSigned(c.value)}`).join(', ')}`} style={{ '--n': cols.length }}>
          {cols.map((c) => (
            <div key={c.key} className={`au-week${c.peak ? ' is-top' : ''}`}>
              <div className="dash-col-top">
                {!c.future && <strong className={c.value == null ? 'is-none' : undefined}>{showSigned(c.value)}</strong>}
                {c.value != null && <div className="au-week-bar" style={{ height: `${Math.max(2, Math.round(c.share * 72))}px` }} />}
              </div>
              <span>{c.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const LISTS = ['age', 'gender', 'city', 'country'];

function Insights({ data }) {
  const { from } = data.period;
  const current = data.now.new_followers != null || LISTS.some((key) => data[key].month >= `${from.slice(0, 7)}-01`);
  const cols = columns(data.chart ?? [], (c) => c.new_followers);
  const chart = hasValues(cols) ? { cols, per: data.chart[0].unit } : null;
  // without an observation the chart takes its place; more than six columns don't fit in the small card either
  const wide = chart && (!data.note || cols.length > 6);
  return (
    <>
      {!current && <Empty data={data} parts={PARTS} />}
      <Stats data={data} />
      <div className="au-row au-charts">
        <Bars title="Age groups" list={data.age} from={from}>
          {(r) => <span className="au-age">{ageLabel(r.label)}</span>}
        </Bars>
        <Bars title="Top cities" list={data.city} from={from} className="au-cities">
          {(r, i) => (
            <>
              <span className="au-rank">{i + 1}</span>
              <span className="au-city" title={r.label}>
                {r.label}
              </span>
            </>
          )}
        </Bars>
        <Gender list={data.gender} from={from}>{chart && !wide && <NewFollowers {...chart} />}</Gender>
      </div>
      {wide && (
        <article className="b360-card au-chart">
          <NewFollowers {...chart} wide />
        </article>
      )}
      {data.note && (
        <article className="b360-card au-note">
          <div className="b360-card-glow au-note-glow" aria-hidden="true" />
          <div className="au-note-head">
            <h3>Audience observation</h3>
            <span>From your account team</span>
            <span>{monthLabel(data.note.month.slice(0, 7))}</span>
          </div>
          <div className="au-note-text">
            <p>{data.note.body}</p>
            <Updated parts={['audience_note']} updated={data.updated} />
          </div>
        </article>
      )}
    </>
  );
}

export function Audience() {
  const { account, period } = useAccounts();
  const [platform, setPlatform] = useState(null);
  const request = useDashData('audience', { account, from: period.from, to: period.to, platform });
  return (
    <DashPage className="au-page" request={request}>
      {(data) => {
        const known = data.now.followers != null || data.now.new_followers != null || LISTS.some((key) => data[key].rows.length) || data.note;
        return (
          <Panel
            id="aud"
            title="Audience Insights"
            sub="Who follows you: growth, location, age and gender."
            className="au-panel"
            tools={<PlatformTabs value={platform} onChange={setPlatform} />}
            parts={PARTS}
            updated={data.updated}
          >
            {known ? <Insights data={data} /> : <Empty data={data} parts={PARTS} />}
          </Panel>
        );
      }}
    </DashPage>
  );
}
