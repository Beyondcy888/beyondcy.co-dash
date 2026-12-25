// 1 · Overview: the layout of the mock (design-reference/Overview.dc.html) with real numbers since update v10
// (file 04 §5): dash_overview() of the chosen account and period. null = not known ("–"), 0 = a real zero.
import { useAccounts } from '../accounts/AccountContext.js';
import { AccountLogo } from '../accounts/AccountLogo.jsx';
import { orderBrands } from '../config/brandStyle.js';
import { useDashData } from '../data/useDashData.js';
import { DashPage, Empty, Panel } from '../layout/DashPage.jsx';
import { columns, hasValues, numParts, perPostOnly, showSigned, stampDay } from '../lib/labels.js';
import { change, moneyParts, showMoney, showNum, showPct, towards } from '../lib/period.js';
import { costAgainst, resultsTitle, resultWords, targetFor } from '../lib/results.js';
import { monthLabel } from '../lib/time.js';
import { AdsResultDropdown, useAdsResult } from '../ui/Dropdown.jsx';

const ALL_PARTS = ['daily', 'posts', 'ads'];

/**
 * The six squares: { label, value, unit, exact, delta, goal: { left, right, width, tone } | null }
 * The bar has the colour of the card, as in the mock; but one that reached its target is good, also in a month with less than the one before.
 */
export function overviewSquares({ now, prev, target }, type) {
  const words = resultWords(type);
  const [ads, adsBefore] = [now.ads.results[type], prev.ads.results[type]];
  const goal = targetFor(target, type);
  const counted = (label, value, before, aim, unit) => ({
    label,
    ...numParts(value),
    ...(unit && value != null ? { unit } : {}),
    exact: showNum(value),
    delta: change(value, before),
    goal: aim > 0 ? { left: `Target ${showNum(aim)}`, ...bar(towards(value, aim)), tone: value >= aim ? 'good' : null } : null,
  });
  const money = (label, value, before, goodWhen, line) => ({ label, ...moneyParts(value), exact: `Rp${showNum(value)}`, delta: change(value, before, goodWhen), goal: line });
  const spent = towards(now.ads.spend, target.ad_budget);
  const cost = costAgainst(ads?.cost, goal.cost);
  return [
    counted('Content published', now.content.total, prev.content.total, target.content, now.content.total === 1 ? 'post' : 'posts'),
    counted('Views / impressions', now.views, prev.views, target.views),
    counted('New followers', now.new_followers, prev.new_followers, target.new_followers),
    money('Media spend', now.ads.spend, prev.ads.spend, 'none', target.ad_budget > 0 ? { left: `Budget ${showMoney(target.ad_budget)}`, right: spent && `${spent.text} used`, width: spent?.width } : null),
    counted(resultsTitle(type), ads?.results, adsBefore?.results, goal.results),
    money(`Cost per ${words.one}`, ads?.cost, adsBefore?.cost, 'down', goal.cost > 0 ? { left: `Benchmark ${showMoney(goal.cost)}`, right: cost && (cost.side === 'on' ? 'On target' : `${cost.off}% ${cost.side}`), width: cost?.width, tone: cost?.side === 'over' ? 'bad' : 'good' } : null),
  ];
}
const bar = (t) => ({ right: t?.text, width: t?.width });

/** The boxes of the written summary, in this order: [box, title, colour] */
export const BOXES = [
  ['highlights', 'Key highlights', 'good'],
  ['challenges', 'Key challenges', 'bad'],
  ['focus', 'Next month focus', 'brand'],
  ['worked', 'What worked', 'good'],
  ['not_worked', 'What didn’t work', 'bad'],
];

function Square({ s, why }) {
  return (
    <article className={`b360-card ov-kpi is-${s.delta?.tone ?? 'neutral'}`}>
      <div className="b360-card-glow ov-kpi-glow" aria-hidden="true" />
      <div className="ov-kpi-top">
        <p className="ov-kpi-label">{s.label}</p>
        {s.delta && <span className="ov-kpi-delta">{s.delta.text}</span>}
      </div>
      <div className="ov-kpi-mid">
        <p className={`b360-big ov-kpi-value tnum${s.value === '–' ? ' is-none' : ''}`} title={['Mio', 'Bn'].includes(s.unit) ? s.exact : undefined}>
          {s.value}
        </p>
        <span className="ov-kpi-unit">{s.unit}</span>
      </div>
      <div className="ov-kpi-foot">
        {s.goal?.width != null && (
          <div className={`ov-bar${s.goal.tone ? ` is-${s.goal.tone}` : ''}`} aria-hidden="true">
            <div style={{ width: `${s.goal.width}%` }} />
          </div>
        )}
        <div className="ov-kpi-target">
          {s.goal ? (
            <>
              <span>{s.goal.left}</span>
              <span>{s.goal.right}</span>
            </>
          ) : (
            <span title={why}>No target set</span>
          )}
        </div>
      </div>
    </article>
  );
}

/** Columns for the views, and under them the line of the new followers: two scales, so two bands, one row of weeks. */
function ViewsChart({ chart, total, updated }) {
  const views = columns(chart, (c) => c.views);
  const followers = columns(chart, (c) => c.new_followers);
  if (!hasValues(views) && !hasValues(followers)) return null;
  const low = Math.min(0, ...followers.map((f) => f.value ?? 0));
  const high = Math.max(1, ...followers.map((f) => f.value ?? 0));
  const y = (value) => 100 - ((value - low) / (high - low)) * 100;
  const points = followers.map((f, i) => (f.value == null ? null : [((i + 0.5) / followers.length) * 100, y(f.value)]));
  // a week without a number breaks the line
  const path = points.map((p, i) => (p ? `${points[i - 1] ? 'L' : 'M'}${p[0].toFixed(2)} ${p[1].toFixed(2)}` : '')).join('');
  const per = chart[0].unit === 'month' ? 'month' : 'week';
  return (
    <Panel id="vnf" title="Views and new followers" sub={`Per ${per} of the period, across every platform.${perPostOnly(chart, total) ? ' Views known only per post aren’t in it.' : ''}`} parts={['daily']} updated={updated}>
      <div className="b360-card ov-chart">
        <div className="ov-chart-scroll" tabIndex={views.length > 6 ? 0 : undefined}>
          <div className="ov-chart-in" style={{ '--n': views.length }}>
            <p className="ov-chart-name">
              <span className="ov-chart-key is-views" aria-hidden="true" />
              Views
            </p>
            <div className="ov-cols" role="img" aria-label={`Views per ${per}: ${views.map((v) => `${v.label} ${showNum(v.value)}`).join(', ')}`}>
              {views.map((v) => (
                <div key={v.key} className={`ov-col${v.peak ? ' is-peak' : ''}`}>
                  {!v.future && <strong className={v.value == null ? 'is-none' : undefined}>{showNum(v.value)}</strong>}
                  {v.value != null && <div className="ov-col-bar" style={{ height: `${Math.max(2, Math.round(v.share * 120))}px` }} />}
                </div>
              ))}
            </div>
            <p className="ov-chart-name is-second">
              <span className="ov-chart-key is-followers" aria-hidden="true" />
              New followers
            </p>
            <div className="ov-line" role="img" aria-label={`New followers per ${per}: ${followers.map((f) => `${f.label} ${showSigned(f.value)}`).join(', ')}`}>
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                <path d={path} />
              </svg>
              {followers.map(
                (f, i) =>
                  points[i] && (
                    <span key={f.key} className="ov-dot" style={{ left: `${points[i][0]}%`, top: `${points[i][1]}%` }}>
                      <strong>{showSigned(f.value)}</strong>
                    </span>
                  ),
              )}
            </div>
            <div className="ov-chart-labels" aria-hidden="true">
              {views.map((v) => (
                <span key={v.key}>{v.label}</span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </Panel>
  );
}

function Summary({ data }) {
  const { summary, period, updated } = data;
  const month = summary?.month ?? (period.to < period.today ? period.to : period.today < period.from ? period.from : period.today);
  const boxes = BOXES.map(([box, title, kind]) => ({ box, title, kind, points: summary?.boxes?.[box] ?? [] })).filter((b) => b.points.length);
  return (
    <Panel
      id="exec"
      title="Executive Summary"
      sub="Key takeaways for the month, written by your Beyondcy account team."
      tools={boxes.length > 0 && <span className="ov-updated">{monthLabel(month.slice(0, 7))}</span>}
      parts={['summary']}
      updated={updated}
    >
      {boxes.length ? (
        <div className="ov-grid">
          {boxes.map((b) => (
            <article key={b.box} className={`b360-card ov-sum is-${b.kind}`}>
              <div className="b360-card-glow ov-sum-glow" aria-hidden="true" />
              <h3>
                <span className="ov-sum-dot" aria-hidden="true" />
                {b.title}
              </h3>
              <ol>
                {b.points.map((p, i) => (
                  <li key={i}>
                    <span className="ov-sum-n">{String(i + 1).padStart(2, '0')}</span>
                    <p>
                      {p.head && <strong>{p.head}</strong>} {p.body}
                    </p>
                  </li>
                ))}
              </ol>
            </article>
          ))}
        </div>
      ) : (
        <p className="dash-quiet">The summary for {monthLabel(month.slice(0, 7))} isn’t written yet.</p>
      )}
    </Panel>
  );
}

const Num = ({ children, className = '' }) => <td className={`cp-is-num ${children === '–' ? 'is-none' : className}`}>{children}</td>;

/** All accounts: one line each; a click opens that account. */
function AccountsTable({ data, type }) {
  const { setAccount, today } = useAccounts();
  const words = resultWords(type);
  return (
    <Panel id="acc" title="Accounts" sub="One line per account. Click one to see its numbers." parts={ALL_PARTS} updated={data.updated}>
      <div className="b360-card cp-table-card cp-db-card">
        <table className="cp-db ov-accounts">
          <thead>
            <tr>
              <th scope="col">Account</th>
              {['Content / target', 'Views', 'New followers', 'Engagement rate', 'Media spend', words.label, `Cost / ${words.one}`, 'Updated'].map((title) => (
                <th key={title} scope="col" className="cp-is-num">
                  {title}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {orderBrands(data.by_account).map((a) => {
              const ads = a.now.ads.results[type];
              return (
                <tr key={a.id} onClick={() => setAccount(a.id)}>
                  <th scope="row">
                    <button type="button" className="ov-open">
                      <AccountLogo id={a.id} name={a.name} size={28} />
                      {a.name}
                    </button>
                  </th>
                  <td className="cp-is-num">
                    {showNum(a.now.content.total)}
                    <span className="dash-dim"> / {showNum(a.content_target)}</span>
                  </td>
                  <Num>{showNum(a.now.views)}</Num>
                  <Num>{showSigned(a.now.new_followers)}</Num>
                  <Num>{showPct(a.now.er)}</Num>
                  <Num>{showMoney(a.now.ads.spend)}</Num>
                  <Num>{showNum(ads?.results)}</Num>
                  <Num className="cp-is-strong">{showMoney(ads?.cost)}</Num>
                  <td className="cp-is-num cp-is-muted">{a.updated ? stampDay(a.updated, today) : 'No data yet'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

const NUMBERS = ['views', 'reach', 'engagement', 'interactions', 'new_followers'];

function Panels({ data }) {
  const { type, options } = useAdsResult(data.target, data.now.ads.results);
  const numbers = NUMBERS.some((key) => data.now[key] != null) || data.now.ads.rows > 0;
  const squares = numbers || data.now.content.total > 0; // the tracker's count can be all there is
  // why a square has no target, for who points at it
  const why = data.brand == null ? 'Targets are set per account.' : data.period.whole_months ? undefined : 'Targets are set per month, so they only count for whole months.';
  return (
    <>
      <Panel
        id="snap"
        title="Platform & Account Overview"
        sub="Headline numbers for the period across every platform."
        tools={squares && <AdsResultDropdown type={type} options={options} />}
        parts={ALL_PARTS}
        updated={data.updated}
      >
        {squares && (
          <div className="ov-grid">
            {overviewSquares(data, type).map((s) => (
              <Square key={s.label} s={s} why={why} />
            ))}
          </div>
        )}
        {!numbers && <Empty data={data} parts={ALL_PARTS} />}
      </Panel>
      {data.chart && <ViewsChart chart={data.chart} total={data.now.views} updated={data.updated} />}
      {data.brand == null ? <AccountsTable data={data} type={type} /> : <Summary data={data} />}
    </>
  );
}

export function Overview() {
  const { account, period } = useAccounts();
  const request = useDashData('overview', { account, from: period.from, to: period.to });
  return (
    <DashPage className="ov-page" request={request}>
      {(data) => <Panels data={data} />}
    </DashPage>
  );
}
