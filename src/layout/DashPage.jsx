// The frame of the four pages with numbers (update v10, file 04): the period row, the panels with their
// "Updated …" line, and what stands there while numbers load, when they can't be read, or when there are none.
import { useAccounts } from '../accounts/AccountContext.js';
import { monthPeriod, newest, otherMonth, periodName, stampLabel } from '../lib/labels.js';
import { dayLabel } from '../lib/period.js';
import { monthLabel } from '../lib/time.js';
import { PeriodBar } from './PeriodBar.jsx';
import { Footer } from './Shell.jsx';

export function LoadError({ message, onRetry }) {
  return (
    <div className="dash-error" role="alert">
      <p>{message}</p>
      <button type="button" className="btn btn-primary" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}

function PanelsSkeleton() {
  return (
    <section className="b360-panel sk-panel" role="status" aria-label="Loading the numbers">
      <span className="sk sk-h2" />
      <div className="sk-cards">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <span key={i} className="sk sk-card" />
        ))}
      </div>
    </section>
  );
}

/** `request` is what useDashData gives; `children(data)` draws the panels. `stale` fades them while newer numbers load. */
export function DashPage({ className, request, stale = request.stale, children }) {
  const { status, data, error, reload } = request;
  const waiting = stale && status !== 'error';
  return (
    <div className={`dash-page ${className}`} data-stale={waiting ? '' : undefined} aria-busy={waiting || status === 'loading'}>
      <PeriodBar answer={data?.period} />
      {status === 'loading' && <PanelsSkeleton />}
      {status === 'error' && (
        <section className="b360-panel">
          <LoadError message={error} onRetry={reload} />
        </section>
      )}
      {status === 'ready' && children(data)}
      <Footer />
    </div>
  );
}

/** When these numbers came in, and up to which day they go. Never who uploaded them, or from which file. */
export function Updated({ parts, updated }) {
  const { account } = useAccounts();
  const { at, dataTo } = newest(updated, parts);
  if (!at) return <p className="dash-updated">No data yet for {account ? 'this account' : 'these accounts'}</p>;
  return (
    <p className="dash-updated">
      Updated {stampLabel(at)} by the Beyondcy team{dataTo && <> · numbers up to {dayLabel(dataTo)}</>}
    </p>
  );
}

export function Panel({ id, title, sub, tools, className = '', parts, updated, children }) {
  return (
    <section className={`b360-panel ${className}`} aria-labelledby={id}>
      <div className="b360-panel-head">
        <div>
          <h2 id={id}>{title}</h2>
          <p>{sub}</p>
        </div>
        {tools}
      </div>
      {children}
      {parts && <Updated parts={parts} updated={updated} />}
    </section>
  );
}

/** Nothing for this period, and the way to a month that does have numbers. `data` = the answer of the page. */
export function Empty({ data, parts, text }) {
  const { today, setPeriod } = useAccounts();
  const month = otherMonth(newest(data.updated, parts).dataTo, data.period);
  return (
    <div className="dash-empty">
      <p>{text ?? `No data yet for ${periodName(data.period)}`}</p>
      {month && (
        <button type="button" className="dash-go" onClick={() => setPeriod(monthPeriod(month, today))}>
          Go to {monthLabel(month)}
        </button>
      )}
    </div>
  );
}
