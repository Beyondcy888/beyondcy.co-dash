// 2 · Content Calendar (update v5, file 02): straight from the team tracker, read-only. The mock's layout, fonts
// and sizes (design-reference/Calendar.dc.html) with the tracker's statuses, names, icons and colours.
// Since update v10 (file 04 §1) it follows the account on screen; with all accounts, the Brand filter lists
// the accounts this person may see, and no other names.
import { useCallback, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAccounts } from '../accounts/AccountContext.js';
import { BRAND_ORDER } from '../config/brandStyle.js';
import { Footer } from '../layout/Shell.jsx';
import { DownloadPdf } from '../layout/PeriodBar.jsx';
import { stampLabel } from '../lib/labels.js';
import { groupStats } from '../lib/progress.js';
import { currentMonthWIB, isValidMonth, monthEnd, monthStart } from '../lib/time.js';
import { TypeIcon } from '../ui/icons.jsx';
import { usePhone } from '../ui/usePhone.js';
import { FilterSelect, Legend, MonthNav, MonthPicker, monthTitle, STATUSES } from './Controls.jsx';
import { Agenda, byDay, MonthGrid } from './MonthGrid.jsx';
import { DetailsSheet, PostDetails } from './PostDetails.jsx';
import { TargetStrip } from './TargetStrip.jsx';
import { useCalendarData } from './useCalendarData.js';

const NO_FILTERS = { platform: '', format: '', status: '', brand: '' };

const BRAND_RANK = Object.fromEntries(BRAND_ORDER.map((id, i) => [id, i]));

/** The order inside a day: by brand (the owner's order), then title. */
function sortItems(items) {
  return [...items].sort(
    (a, b) =>
      a.publish_date.localeCompare(b.publish_date) ||
      (BRAND_RANK[a.brand_id] ?? 99) - (BRAND_RANK[b.brand_id] ?? 99) ||
      (a.title ?? '').localeCompare(b.title ?? ''),
  );
}

/** Today's first item, else the next upcoming one in the month, else the month's first. */
function defaultItem(items, today) {
  return items.find((i) => i.publish_date === today) ?? items.find((i) => i.publish_date > today) ?? items[0] ?? null;
}

export function CalendarPage() {
  const { accounts, account, today } = useAccounts();
  const [params, setParams] = useSearchParams();
  const thisMonth = currentMonthWIB();
  const asked = params.get('month');
  const month = asked && isValidMonth(asked) ? asked : thisMonth;
  const phone = usePhone();
  const data = useCalendarData(month);
  const [filters, setFilters] = useState(NO_FILTERS);
  const [selectedId, setSelectedId] = useState(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  const setMonth = useCallback(
    (m) => {
      setSelectedId(null);
      setSheetOpen(false);
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (m === thisMonth) next.delete('month');
          else next.set('month', m);
          return next;
        },
        { replace: true },
      );
    },
    [setParams, thisMonth],
  );

  // only the account on screen, or all of this person's
  const onScreen = useMemo(() => new Set(account ? [account] : accounts.map((a) => a.id)), [account, accounts]);
  const items = useMemo(() => sortItems(data.items.filter((i) => onScreen.has(i.brand_id))), [data.items, onScreen]);
  const targets = useMemo(() => data.targets.filter((t) => onScreen.has(t.brand_id)), [data.targets, onScreen]);
  const shownMonth = data.month ?? month;

  // the strip counts everything of these accounts in the month (the same as the tracker's Admin Dashboard);
  // the filters only narrow the calendar
  const stats = useMemo(() => groupStats({ items, targetRows: targets, month: shownMonth, today }), [items, targets, shownMonth, today]);
  const brand = account ? '' : filters.brand; // chosen with all accounts on screen

  const filtered = useMemo(
    () =>
      items.filter(
        (i) =>
          (!filters.platform || filters.platform === 'instagram') &&
          (!filters.format || i.type === filters.format) &&
          (!filters.status || i.status === filters.status) &&
          (!brand || i.brand_id === brand),
      ),
    [items, filters, brand],
  );
  const days = useMemo(() => byDay(filtered), [filtered]);
  const selected = filtered.find((i) => i.id === selectedId) ?? (phone ? null : defaultItem(filtered, today));

  const pick = useCallback(
    (item) => {
      setSelectedId(item.id);
      if (phone) setSheetOpen(true);
    },
    [phone],
  );
  const set = (key) => (value) => setFilters((f) => ({ ...f, [key]: value }));

  const emptyText = filtered.length ? null : items.length ? 'Nothing matches these filters.' : 'No content planned for this month yet.';
  const sheetItem = phone && sheetOpen ? filtered.find((i) => i.id === selectedId) : null;

  return (
    <>
      <div className="b360-period">
        <p className="b360-period-text">
          Showing <strong>{monthTitle(month)}</strong> · synced live from the Beyondcy team tracker
        </p>
        <div className="b360-period-tools">
          <MonthPicker month={month} onChange={setMonth} thisMonth={thisMonth} />
          <DownloadPdf from={monthStart(month)} to={monthEnd(month)} />
        </div>
      </div>

      <section className="b360-panel cal-panel" aria-labelledby="cal">
        <div className="b360-panel-head">
          <div>
            <h2 id="cal">Content Calendar</h2>
            <p>Everything planned and posted this month. Click a post to see its details.</p>
          </div>
          <MonthNav month={month} onChange={setMonth} />
        </div>

        {data.status === 'error' && (
          <div className="cal-error" role="alert">
            <p>{data.error}</p>
            <button type="button" className="btn btn-primary" onClick={data.reload}>
              Try again
            </button>
          </div>
        )}

        {data.status === 'loading' && <CalendarSkeleton />}

        {data.status === 'ready' && (
          <div className={`cal-body${data.stale ? ' is-stale' : ''}`} aria-busy={data.stale}>
            <TargetStrip stats={stats} month={shownMonth} today={today} />

            <div className="cal-tools">
              <div className="cal-filters">
                <FilterSelect
                  name="Platform"
                  value={filters.platform}
                  onChange={set('platform')}
                  options={[
                    { value: '', label: 'All platforms' },
                    { value: 'instagram', label: 'Instagram' },
                  ]}
                />
                <FilterSelect
                  name="Format"
                  value={filters.format}
                  onChange={set('format')}
                  options={[
                    { value: '', label: 'All formats' },
                    { value: 'reels', label: 'Reels', icon: <TypeIcon type="reels" size={10} /> },
                    { value: 'feed', label: 'Feed', icon: <TypeIcon type="feed" size={10} /> },
                  ]}
                />
                <FilterSelect
                  name="Status"
                  value={filters.status}
                  onChange={set('status')}
                  options={[
                    { value: '', label: 'All statuses' },
                    ...STATUSES.map((s) => ({ value: s.id, label: s.name, icon: <span className={`cal-swatch is-${s.id}`} aria-hidden="true" /> })),
                  ]}
                />
                {!account && (
                  <FilterSelect
                    name="Brand"
                    value={filters.brand}
                    onChange={set('brand')}
                    options={[{ value: '', label: 'All brands' }, ...accounts.map((a) => ({ value: a.id, label: a.name }))]}
                  />
                )}
              </div>
              <Legend />
            </div>

            <div className="cal-main">
              <Agenda today={today} days={days} selectedId={selected?.id} onPick={pick} empty={emptyText} />
              <MonthGrid month={shownMonth} today={today} days={days} selectedId={selected?.id} onPick={pick} empty={emptyText} />
              <PostDetails item={selected} people={data.people} />
            </div>
          </div>
        )}
        <p className="dash-updated">
          Live from the Beyondcy team tracker{data.syncedAt && <> · read {stampLabel(data.syncedAt)}</>}
        </p>
      </section>

      <Footer />

      {sheetItem && <DetailsSheet item={sheetItem} people={data.people} onClose={() => setSheetOpen(false)} />}
    </>
  );
}

function CalendarSkeleton() {
  return (
    <div className="cal-sk" role="status" aria-label="Loading the calendar">
      <span className="sk cal-sk-strip" />
      <span className="sk cal-sk-tools" />
      <div className="cal-sk-main">
        <span className="sk cal-sk-grid" />
        <span className="sk cal-sk-side" />
      </div>
    </div>
  );
}
