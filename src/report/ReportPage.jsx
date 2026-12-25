// /report?account=beefix&from=2026-11-01&to=2026-11-30 (update v10, file 05): the account on paper. Everything is read
// first, then the fonts and the logos, and only then the browser's own print window opens, once. Outside the Shell and
// always light, whatever the theme. No PDF library: the text stays sharp and can be selected.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAccounts } from '../accounts/AccountContext.js';
import { periodName } from '../lib/labels.js';
import { useAdsResult } from '../ui/Dropdown.jsx';
import { PARTS, useReport } from './loadReport.js';
import { cssString, reportTitle } from './reportText.js';
import { About, AudienceReport, Calendar, Campaigns, PaidAdsReport, Posts } from './sectionsDetails.jsx';
import { Best, Cover, Glance, Platforms, Progress, Summary } from './sectionsNumbers.jsx';
import './report.css';

const LONGEST = 8000; // ms: a font or a logo that doesn't come can't keep the report

/** Can this browser turn a page on its side (08 and 09)? One that doesn't know `size` leaves it out of the style sheet. */
function canTurn() {
  const rulesOf = (sheet) => {
    try {
      return [...sheet.cssRules];
    } catch {
      return []; // a style sheet of another site
    }
  };
  return CSS.supports('page', 'wide') && [...document.styleSheets].flatMap(rulesOf).some((rule) => rule.selectorText === 'wide' && /landscape/.test(rule.cssText));
}

/** The fonts are in, every logo is ready to paint, and the browser has laid it all out. */
async function settled(root) {
  const fonts = [400, 500, 600, 700].map((weight) => document.fonts.load(`${weight} 12px "Plus Jakarta Sans"`, 'Aa0–↑'));
  const all = Promise.allSettled(fonts)
    .then(() => document.fonts.ready)
    .then(() => Promise.allSettled([...root.querySelectorAll('img')].map((img) => img.decode())));
  await Promise.race([all, new Promise((done) => setTimeout(done, LONGEST))]);
  await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
}

function Report() {
  const { accounts, account, current, period, today, link } = useAccounts();
  const navigate = useNavigate();
  const { data, done, failed, retry } = useReport(account, period.from, period.to);
  const paper = useRef(null);
  const printed = useRef(false);
  const [turns] = useState(canTurn);
  const name = current?.name ?? 'All accounts';

  // the title of the page is the name of the file
  useEffect(() => {
    const before = document.title;
    document.title = reportTitle(name, period);
    return () => {
      document.title = before;
    };
  }, [name, period]);

  useEffect(() => {
    if (!data) return undefined;
    let gone = false;
    settled(paper.current).then(() => {
      if (gone || printed.current) return;
      printed.current = true;
      window.print();
    });
    return () => {
      gone = true;
    };
  }, [data]);

  const close = () => {
    window.close();
    // a tab that nobody opened from the dashboard can't close itself
    setTimeout(() => navigate(link('/')), 200);
  };

  // the account and the period at the foot of every page but the cover
  const foot = `@page { @bottom-left { content: ${cssString(`${name} · ${periodName(period)}`)} } } @page :first { @bottom-left { content: none } }`;

  return (
    <div className={`rp${turns ? '' : ' is-upright'}`}>
      <style>{foot}</style>
      <div className="rp-screen">
        <p>
          {data ? (
            <>
              Your report is ready. In the print window, choose <strong>Save as PDF</strong>.
            </>
          ) : (
            reportTitle(name, period)
          )}
        </p>
        <div>
          {data && (
            <button type="button" className="rp-btn is-main" onClick={() => window.print()}>
              Print again
            </button>
          )}
          <button type="button" className="rp-btn" onClick={close}>
            Close
          </button>
        </div>
      </div>
      {!data && <Waiting done={done} failed={failed} retry={retry} />}
      {data && (
        <main ref={paper}>
          <Paper data={data} upright={!turns} name={name} accounts={current ? [current] : accounts} one={Boolean(current)} period={period} today={today} />
        </main>
      )}
    </div>
  );
}

function Waiting({ done, failed, retry }) {
  if (failed.length) {
    return (
      <div className="rp-wait" role="alert">
        <h1>The report isn’t complete yet</h1>
        <ul>
          {failed.map((f) => (
            <li key={f.key}>
              <strong>{f.name}:</strong> {f.text}
            </li>
          ))}
        </ul>
        <p>Nothing is printed until every part is there.</p>
        <button type="button" className="rp-btn is-main" onClick={retry}>
          Try again
        </button>
      </div>
    );
  }
  return (
    <div className="rp-wait" role="status">
      <h1>Preparing the report…</h1>
      <div className="rp-wait-bar" role="progressbar" aria-valuemin={0} aria-valuemax={PARTS.length} aria-valuenow={done} aria-label="Parts read">
        <div style={{ width: `${(done / PARTS.length) * 100}%` }} />
      </div>
      <p>
        {done} of {PARTS.length} parts
      </p>
    </div>
  );
}

function Paper({ data, upright, name, accounts, one, period, today }) {
  // the kind of result the tables start with: the choice of the dashboard this tab was opened from
  const { type } = useAdsResult(data.overview.target, data.overview.now.ads.results);
  const names = useMemo(() => (one ? null : new Map(accounts.map((a) => [a.id, a.name]))), [one, accounts]);
  const handle = one && accounts[0].handle ? `@${accounts[0].handle.replace(/^@/, '')}` : '';
  const r = { data, upright, one, name, handle, accounts, names, type, period, today };
  const first = (
    <>
      <Cover r={r} />
      <Glance r={r} />
      <Summary r={r} />
      <Progress r={r} />
      <Platforms r={r} />
      <Best r={r} />
      <AudienceReport r={r} />
      <PaidAdsReport r={r} />
    </>
  );
  const tables = (
    <>
      <Campaigns r={r} />
      <Posts r={r} />
    </>
  );
  const last = (
    <>
      <Calendar r={r} />
      <About r={r} />
    </>
  );
  // two empty tables don't need a page on its side
  if (!data.ads.campaigns.length && !data.posts.length) {
    return (
      <div className="rp-sheet">
        {first}
        {tables}
        {last}
      </div>
    );
  }
  return (
    <>
      <div className="rp-sheet">{first}</div>
      <div className="rp-sheet is-wide">{tables}</div>
      <div className="rp-sheet">{last}</div>
    </>
  );
}

/** Another account or period in the address is another report */
export default function ReportPage() {
  const { account, period } = useAccounts();
  return <Report key={JSON.stringify([account, period.from, period.to])} />;
}
