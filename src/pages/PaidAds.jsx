// 5 · Paid Ads: the layout of the mock (design-reference/PaidAds.dc.html) with real numbers since update v10
// (file 04 §5): dash_ads() of the chosen account and period. The "Ads result" choice is shared with the Overview.
import { useMemo, useState } from 'react';
import { useAccounts } from '../accounts/AccountContext.js';
import { FilterSelect } from '../calendar/Controls.jsx';
import { useDashData } from '../data/useDashData.js';
import { DashPage, Empty, Panel } from '../layout/DashPage.jsx';
import { columns, count, numParts, shortRange } from '../lib/labels.js';
import { change, dayLabel, moneyParts, showMoney, showNum, showPct, towards } from '../lib/period.js';
import { costAgainst, rates, ratio, resultsTitle, resultText, resultWords, targetFor } from '../lib/results.js';
import { AdsResultDropdown, useAdsResult } from '../ui/Dropdown.jsx';
import { SortHead } from '../ui/SortHead.jsx';

const PARTS = ['ads'];
export const ADS_NAME = { meta: 'Meta Ads', tiktok: 'TikTok Ads' };
export const STATUS_NAME = { active: 'Active', paused: 'Paused', ended: 'Ended', other: 'Other' };

// ------------------------------------------------------------------ Paid Ads Performance
/** The six squares: { label, value, unit, exact, delta } */
export function adsSquares({ now, prev }, type) {
  const words = resultWords(type);
  const [a, b] = [now.total, prev.total];
  const [ads, adsBefore] = [a.results[type], b.results[type]];
  const counted = (label, value, before) => ({ label, ...numParts(value), exact: showNum(value), delta: change(value, before) });
  const money = (label, value, before, goodWhen) => ({ label, ...moneyParts(value), exact: `Rp${showNum(value)}`, delta: change(value, before, goodWhen) });
  return [
    money('Media spend', a.spend, b.spend, 'none'),
    counted('Impressions', a.impressions, b.impressions),
    counted('Clicks', a.clicks, b.clicks),
    { label: 'CTR', value: showPct(rates(a).ctr), unit: '', delta: change(rates(a).ctr, rates(b).ctr) },
    counted(resultsTitle(type), ads?.results, adsBefore?.results),
    money(`Cost per ${words.one}`, ads?.cost, adsBefore?.cost, 'down'),
  ];
}

function Square({ s }) {
  return (
    <article className={`b360-card pa-kpi pa-${s.delta?.tone ?? 'neutral'}`}>
      <div className="b360-card-glow pa-kpi-glow" aria-hidden="true" />
      <div className="pa-kpi-top">
        <p className="pa-kpi-label">{s.label}</p>
        {s.delta && <span className="pa-kpi-delta">{s.delta.text}</span>}
      </div>
      <div className="pa-kpi-mid">
        <p className={`b360-big pa-kpi-value tnum${s.value === '–' ? ' is-none' : ''}`} title={s.unit ? s.exact : undefined}>
          {s.value}
        </p>
        <span className="pa-kpi-unit">{s.unit}</span>
      </div>
    </article>
  );
}

/** A cell with a number, dim when it isn't known */
function Num({ children, className = '' }) {
  return <td className={children === '–' ? 'is-none' : className || undefined}>{children}</td>;
}

function PlatformCard({ now, type }) {
  const words = resultWords(type);
  const rows = [
    ['meta', 'Meta (FB + IG)', now.meta],
    ['tiktok', 'TikTok', now.tiktok],
    ['none', 'Total', now.total],
  ];
  const [meta, tiktok] = [now.meta.spend ?? 0, now.tiktok.spend ?? 0];
  const share = ratio(meta, meta + tiktok, 100) ?? 0;
  return (
    <article className="pa-card pa-plat">
      <h3>Spend and results by platform</h3>
      <div className="pa-scroll">
        <table className="pa-table pa-plat-table">
          <thead>
            <tr>
              <th scope="col" className="pa-is-left">
                Platform
              </th>
              {['Spend', 'Impressions', 'Clicks', 'CTR', words.label, `Cost / ${words.one}`].map((title) => (
                <th key={title} scope="col" className="pa-is-right">
                  {title}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([dot, name, r]) => (
              <tr key={dot} className={dot === 'none' ? 'pa-is-total' : undefined}>
                <th scope="row">
                  <span className="pa-plat-name">
                    <span className={`pa-dot pa-is-${dot}`} aria-hidden="true" />
                    {name}
                  </span>
                </th>
                <Num>{showMoney(r.spend)}</Num>
                <Num>{showNum(r.impressions)}</Num>
                <Num>{showNum(r.clicks)}</Num>
                <Num>{showPct(rates(r).ctr)}</Num>
                <Num>{showNum(r.results[type]?.results)}</Num>
                <Num className="pa-is-cpr">{showMoney(r.results[type]?.cost)}</Num>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {meta + tiktok > 0 && (
        <div className="pa-share">
          <p className="pa-mini-head">Spend share</p>
          <div className="pa-share-bar" role="img" aria-label={`Spend share: Meta ${showPct(share, 1)}, TikTok ${showPct(100 - share, 1)}`}>
            {meta > 0 && <div className="pa-is-meta" style={{ flexGrow: share }} />}
            {tiktok > 0 && <div className="pa-is-tiktok" style={{ flexGrow: 100 - share }} />}
          </div>
          <div className="pa-share-legend">
            <span>Meta · {showPct(share, 1)}</span>
            <span>TikTok · {showPct(100 - share, 1)}</span>
          </div>
        </div>
      )}
    </article>
  );
}

/** The lines of "Efficiency vs target": [{ label, verdict, tone, width, detail }] */
export function efficiency({ now, target }, type) {
  const words = resultWords(type);
  const ads = now.total.results[type];
  const goal = targetFor(target, type);
  const spent = towards(now.total.spend, target?.ad_budget);
  const got = towards(ads?.results, goal.results);
  const cost = costAgainst(ads?.cost, goal.cost);
  return [
    target?.ad_budget > 0 && {
      label: 'Spend vs budget',
      verdict: spent && (now.total.spend <= target.ad_budget ? 'On track' : 'Over budget'),
      tone: now.total.spend <= target.ad_budget ? 'good' : 'bad',
      width: spent?.width,
      detail: `${showMoney(now.total.spend)} of ${showMoney(target.ad_budget)} budget${spent ? ` · ${spent.text} used` : ''}`,
    },
    goal.results > 0 && {
      label: `${words.label} vs target`,
      verdict: got?.text,
      tone: ads?.results >= goal.results ? 'good' : 'neutral',
      width: got?.width,
      detail: `${resultText(ads?.results, type, showNum)} vs ${showNum(goal.results)} target`,
    },
    goal.cost > 0 && {
      label: `Cost per ${words.one} vs benchmark`,
      verdict: cost && (cost.side === 'on' ? 'On target' : `${cost.off}% ${cost.side === 'under' ? 'better' : 'worse'}`),
      tone: cost?.side === 'over' ? 'bad' : 'good',
      width: cost?.width,
      detail: `${showMoney(ads?.cost)} vs ${showMoney(goal.cost)} benchmark`,
    },
  ].filter(Boolean);
}

/** Spend per week or month as columns, the results in the line below: in the efficiency card, or in a wide one */
function Weekly({ cols, chart, type }) {
  const title = `${chart[0].unit === 'month' ? 'Monthly' : 'Weekly'} spend · ${resultWords(type).many}`;
  return (
    <div className="pa-weekly">
      <p className="pa-mini-head">{title}</p>
      <div className="dash-scroll" tabIndex={cols.length > 6 ? 0 : undefined}>
        <div className="pa-weeks" role="img" aria-label={`${title}: ${cols.map((c) => `${c.label} ${showMoney(c.value)}`).join(', ')}`} style={{ '--n': cols.length }}>
          {cols.map((c, i) => (
            <div key={c.key} className="pa-week">
              <div className="dash-col-top">
                {!c.future && <strong className={c.value == null ? 'is-none' : undefined}>{showMoney(c.value)}</strong>}
                {c.value != null && <div className={`pa-week-bar${c.peak ? ' pa-is-peak' : ''}`} style={{ height: `${Math.max(2, Math.round(c.share * 76))}px` }} />}
              </div>
              <span>
                {c.label}
                {!c.future && (
                  <>
                    {' '}
                    <span className="pa-week-n">{showNum(chart[i].results[type])}</span>
                  </>
                )}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Performance({ data, type }) {
  const { isAdmin } = useAccounts();
  const { now, target, chart, left_out: leftOut } = data;
  const lines = efficiency(data, type);
  const cols = chart && columns(chart, (c) => c.spend);
  const wide = cols?.length > 5;
  const weekly = cols && <Weekly cols={cols} chart={chart} type={type} />;
  const otherGoal = target?.result_type && target.result_type !== type && (target.results || target.cost_per_result);
  return (
    <>
      <div className="pa-kpis">
        {adsSquares(data, type).map((s) => (
          <Square key={s.label} s={s} />
        ))}
      </div>
      <div className="pa-row">
        <PlatformCard now={now} type={type} />
        <article className="pa-card pa-eff">
          <h3>Efficiency vs target</h3>
          {lines.map((e) => (
            <div key={e.label} className="pa-eff-item">
              <div className="pa-eff-top">
                <span>{e.label}</span>
                <span className={`pa-eff-verdict is-${e.tone}`}>{e.verdict}</span>
              </div>
              {e.width != null && (
                <div className={`pa-track is-${e.tone}`} aria-hidden="true">
                  <div style={{ width: `${e.width}%` }} />
                </div>
              )}
              <span className="pa-eff-detail">{e.detail}</span>
            </div>
          ))}
          {otherGoal ? (
            <p className="dash-quiet">The target of this period is about {resultWords(target.result_type).many}.</p>
          ) : (
            !lines.length && <p className="dash-quiet">No targets set for this period.</p>
          )}
          {!wide && weekly}
          {!cols && isAdmin && <p className="dash-quiet">The weekly chart needs the numbers per day.</p>}
        </article>
      </div>
      {wide && <article className="pa-card pa-wide">{weekly}</article>}
      {leftOut > 0 && <LeftOut n={leftOut} />}
    </>
  );
}

function LeftOut({ n }) {
  return (
    <p className="dash-quiet">
      {count(n, 'campaign row')} {n === 1 ? 'covers' : 'cover'} more days than this period and {n === 1 ? 'isn’t' : 'aren’t'} counted.
    </p>
  );
}

// ------------------------------------------------------------------ Campaigns Running Now
const AT_ONCE = 9;
/** 'Rp100.000 / day', 'Rp5 Mio in total' */
export const budgetText = (c) => (c.budget == null ? 'No budget known' : `${showMoney(c.budget)}${c.budget_kind === 'day' ? ' / day' : c.budget_kind === 'total' ? ' in total' : ''}`);

function Campaign({ c, i, account, asOf }) {
  const words = resultWords(c.result_type);
  return (
    <article className="pa-card pa-camp">
      <div className={`pa-thumb pa-is-${(i % 4) + 1}`} aria-hidden="true">
        <div className="pa-thumb-shade" />
        <span className="pa-chip pa-is-status pa-is-active">
          <span className="pa-chip-dot" />
          Active
        </span>
        <span className="pa-chip pa-is-platform">{ADS_NAME[c.platform]}</span>
      </div>
      <div className="pa-camp-text">
        <h3>{c.campaign}</h3>
        <p>
          {account && `${account} · `}
          {budgetText(c)} · {c.ends_on ? `ends ${dayLabel(c.ends_on)}` : 'Ongoing'}
          {c.as_of < asOf && ` · as of ${dayLabel(c.as_of)}`}
        </p>
      </div>
      <dl className="pa-camp-stats">
        <div>
          <dt>Spend</dt>
          <dd>{showMoney(c.spend)}</dd>
        </div>
        <div>
          <dt>{words.label}</dt>
          <dd>{showNum(c.results)}</dd>
        </div>
        <div>
          <dt>Cost / {words.one}</dt>
          <dd className="pa-is-cpr">{showMoney(c.cost)}</dd>
        </div>
      </dl>
    </article>
  );
}

function Running({ data, names }) {
  const [all, setAll] = useState(false);
  const { running } = data;
  const asOf = running.map((c) => c.as_of).sort().at(-1);
  return (
    <Panel id="run" title="Campaigns Running Now" sub={asOf ? `As of ${dayLabel(asOf)}` : 'What is live now, whatever the period.'} className="pa-panel" parts={PARTS} updated={data.updated}>
      {running.length ? (
        <div className="pa-camps">
          {(all ? running : running.slice(0, AT_ONCE)).map((c, i) => (
            <Campaign key={`${c.brand_id}|${c.platform}|${c.campaign}|${i}`} c={c} i={i} account={names?.get(c.brand_id)} asOf={asOf} />
          ))}
        </div>
      ) : (
        <p className="dash-quiet">No campaigns running.</p>
      )}
      {running.length > AT_ONCE && (
        <button type="button" className="dash-go" onClick={() => setAll((v) => !v)}>
          {all ? 'Show fewer' : `Show all ${running.length}`}
        </button>
      )}
    </Panel>
  );
}

// ------------------------------------------------------------------ Paid Ads Database
const NUM = 'pa-is-num';
/** One campaign of the database with its rates */
export const withRates = (c) => ({ ...c, ...rates(c), cost: ratio(c.spend, c.results) });
/** The columns with numbers: [title, key, look, how it is written] */
export const CAMPAIGN_COLUMNS = [
  ['Spend', 'spend', NUM, showMoney],
  ['Impressions', 'impressions', NUM, showNum],
  ['Reach', 'reach', NUM, showNum],
  ['Clicks', 'clicks', NUM, showNum],
  ['Results', 'results', NUM, null], // with its type
  ['CPM', 'cpm', `${NUM} pa-is-soft`, showMoney],
  ['CPC', 'cpc', `${NUM} pa-is-soft`, showMoney],
  ['CTR', 'ctr', `${NUM} pa-is-soft`, showPct],
  ['Cost / result', 'cost', `${NUM} pa-is-cpr`, showMoney],
];

/** The total of the campaigns on screen; results of different types stand apart: [{ type, results, cost }] */
export function campaignTotal(list) {
  const sum = (key, rows = list) => (rows.some((c) => c[key] != null) ? rows.reduce((n, c) => n + (c[key] ?? 0), 0) : null);
  const total = { spend: sum('spend'), impressions: sum('impressions'), reach: sum('reach'), clicks: sum('clicks') };
  const types = [...new Set(list.map((c) => c.result_type).filter(Boolean))].map((type) => {
    const rows = list.filter((c) => c.result_type === type);
    const results = sum('results', rows);
    return { type, results, cost: ratio(sum('spend', rows), results), spend: sum('spend', rows) ?? 0 };
  });
  return { ...total, ...rates(total), types: types.sort((a, b) => b.spend - a.spend) };
}

/** Sorted by a column; what isn't known always comes last */
export function sortCampaigns(list, { by, desc }) {
  const side = desc ? -1 : 1;
  return [...list].sort((a, b) => {
    const [x, y] = [a[by] ?? null, b[by] ?? null];
    if (x == null || y == null) return (x == null) - (y == null);
    return side * (typeof x === 'string' ? x.localeCompare(y) : x - y) || a.campaign.localeCompare(b.campaign);
  });
}

/** '62 leads', the type in dim */
export const ResultCell = ({ n, type }) =>
  n == null ? '–' : (
    <>
      {showNum(n)} <span className="dash-dim">{n === 1 ? resultWords(type).one : resultWords(type).many}</span>
    </>
  );

function Database({ data, names }) {
  const [sort, setSort] = useState({ by: 'spend', desc: true });
  const [filter, setFilter] = useState({ platform: '', status: '', result: '' });
  const all = useMemo(() => data.campaigns.map(withRates), [data.campaigns]);
  const has = (key, value) => all.some((c) => (c[key] ?? 'other') === value);
  const list = sortCampaigns(
    all.filter(
      (c) =>
        (!filter.platform || c.platform === filter.platform) &&
        (!filter.status || (c.status ?? 'other') === filter.status) &&
        (!filter.result || (c.result_type ?? 'other') === filter.result),
    ),
    sort,
  );
  const total = campaignTotal(list);
  const pill = (name, key, allLabel, options) => (
    <FilterSelect name={name} value={filter[key]} onChange={(value) => setFilter((f) => ({ ...f, [key]: value }))} options={[{ value: '', label: allLabel }, ...options]} />
  );
  return (
    <Panel
      id="adb"
      title="Paid Ads Database"
      sub="One row per campaign with its full results."
      className="pa-panel"
      parts={PARTS}
      updated={data.updated}
      tools={
        all.length > 0 && (
          <div className="dash-filters">
            {pill('Platform', 'platform', 'All platforms', Object.entries(ADS_NAME).map(([value, label]) => ({ value, label })))}
            {pill('Status', 'status', 'All statuses', Object.entries(STATUS_NAME).filter(([value]) => has('status', value)).map(([value, label]) => ({ value, label })))}
            {pill('Result', 'result', 'All results', ['leads', 'messages', 'purchases', 'followers', 'other'].filter((value) => has('result_type', value)).map((value) => ({ value, label: resultWords(value).label })))}
          </div>
        )
      }
    >
      {all.length ? (
        <div className="pa-card pa-db">
          <table className={`pa-table pa-db-table${names ? ' has-account' : ''}`}>
            <thead>
              <tr>
                <SortHead id="first_day" label="Dates" sort={sort} onSort={setSort} className="pa-is-left" />
                <SortHead id="platform" label="Platform" sort={sort} onSort={setSort} className="pa-is-left" />
                {names && (
                  <th scope="col" className="pa-is-left">
                    Account
                  </th>
                )}
                <SortHead id="campaign" label="Campaign" sort={sort} onSort={setSort} className="pa-is-left" />
                <SortHead id="objective" label="Objective" sort={sort} onSort={setSort} className="pa-is-left" />
                {CAMPAIGN_COLUMNS.map(([title, key]) => (
                  <SortHead key={key} id={key} label={title} sort={sort} onSort={setSort} className="pa-is-right" />
                ))}
              </tr>
            </thead>
            <tbody>
              {list.map((c, i) => (
                <tr key={`${c.brand_id}|${c.platform}|${c.campaign}|${i}`}>
                  <td className="pa-is-muted">{shortRange(c.first_day, c.last_day)}</td>
                  <td className="pa-is-nowrap">{ADS_NAME[c.platform]}</td>
                  {names && <td className="pa-is-nowrap">{names.get(c.brand_id)}</td>}
                  <td className="pa-is-name">
                    {c.campaign}
                    {c.status && (
                      <span className={`pa-status pa-is-${c.status}`}>
                        <span className="pa-chip-dot" aria-hidden="true" />
                        {STATUS_NAME[c.status]}
                      </span>
                    )}
                  </td>
                  <td className="pa-is-muted pa-is-wrap">{c.objective ?? '–'}</td>
                  {CAMPAIGN_COLUMNS.map(([, key, look, show]) => (
                    <td key={key} className={c[key] == null ? `${NUM} is-none` : look}>
                      {show ? show(c[key]) : <ResultCell n={c.results} type={c.result_type} />}
                    </td>
                  ))}
                </tr>
              ))}
              {list.length > 0 && (
                <tr className="pa-is-total">
                  <td className="pa-is-muted">{shortRange(data.period.from, data.period.to)}</td>
                  <td className="pa-is-nowrap">Total</td>
                  {names && <td />}
                  <td className="pa-is-name">{count(list.length, 'campaign')}</td>
                  <td className="pa-is-muted">–</td>
                  {CAMPAIGN_COLUMNS.map(([, key, look, show]) => (
                    <td key={key} className={look}>
                      {key === 'results' || key === 'cost' ? (
                        total.types.map((t) => (
                          <div key={t.type}>{key === 'results' ? <ResultCell n={t.results} type={t.type} /> : showMoney(t.cost)}</div>
                        ))
                      ) : (
                        show(total[key])
                      )}
                    </td>
                  ))}
                </tr>
              )}
            </tbody>
          </table>
          {!list.length && <p className="dash-quiet">No campaign matches these filters.</p>}
        </div>
      ) : (
        <Empty data={data} parts={PARTS} />
      )}
    </Panel>
  );
}

// ------------------------------------------------------------------ the page
function Panels({ data }) {
  const { accounts } = useAccounts();
  const { type, options } = useAdsResult(data.target, data.now.total.results);
  // with all accounts in one list, a campaign says whose it is
  const names = useMemo(() => (data.brand == null ? new Map(accounts.map((a) => [a.id, a.name])) : null), [data.brand, accounts]);
  return (
    <>
      <Panel
        id="ads"
        title="Paid Ads Performance"
        sub="Spend, results and efficiency across Meta (Facebook and Instagram) and TikTok Ads."
        className="pa-panel"
        tools={data.now.total.rows > 0 && <AdsResultDropdown type={type} options={options} />}
        parts={PARTS}
        updated={data.updated}
      >
        {data.now.total.rows > 0 ? (
          <Performance data={data} type={type} />
        ) : (
          <>
            <Empty data={data} parts={PARTS} />
            {data.left_out > 0 && <LeftOut n={data.left_out} />}
          </>
        )}
      </Panel>
      <Running data={data} names={names} />
      <Database data={data} names={names} />
    </>
  );
}

export function PaidAds() {
  const { account, period } = useAccounts();
  const request = useDashData('ads', { account, from: period.from, to: period.to });
  return (
    <DashPage className="pa-page" request={request}>
      {(data) => <Panels data={data} />}
    </DashPage>
  );
}
