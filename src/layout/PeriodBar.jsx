// "Showing 1 – 30 Nov 2026 · compared with 1 – 31 Oct 2026", the date-period picker and "Download PDF"
// (update v5, file 01 §4). Since update v10 (file 04 §2) it works: the period lives in the address, the hints are
// worked out from today, and nothing changes before "Apply".
import { useCallback, useEffect, useRef, useState } from 'react';
import { useHref } from 'react-router-dom';
import { useAccounts } from '../accounts/AccountContext.js';
import { ALL } from '../accounts/choose.js';
import { presetHint, shortRange } from '../lib/labels.js';
import { PRESETS, presetRange, rangeLabel, shownLabel } from '../lib/period.js';
import { addDays, CAL_WEEKDAYS, dayDiff, daysInMonth, formatLongDate, monthLabel, shiftMonth, sundayIndex } from '../lib/time.js';
import { IconCalendar, IconChevronDown, IconChevronLeft, IconChevronRight, IconDownload } from '../ui/icons.jsx';
import { useDismiss } from '../ui/useDismiss.js';

const LONGEST = 1130; // days: the database answers for at most three years

/** Opens the report of the account on screen in a new tab (update v10, file 05), directly in the click so no browser blocks it. */
export function DownloadPdf({ from, to }) {
  const { account } = useAccounts();
  const href = useHref({ pathname: '/report', search: `?${new URLSearchParams({ account: account ?? ALL, from, to })}` });
  const open = () => {
    if (!window.open(href, '_blank')) window.location.assign(href);
  };
  return (
    <button type="button" className="b360-pill is-pdf" onClick={open}>
      <IconDownload />
      Download PDF
    </button>
  );
}

/** Any month, with arrows: from the first day with numbers up to today. Two clicks choose a range. */
function RangeCalendar({ from, to, first, today, onPick }) {
  const last = today.slice(0, 7);
  const [month, setMonth] = useState(() => [first.slice(0, 7), (to ?? from).slice(0, 7), last].sort()[1]); // the middle one: inside the limits
  const days = Array.from({ length: daysInMonth(month) }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`);
  return (
    <div className="b360-range">
      <div className="b360-range-head">
        <button type="button" className="cal-round" aria-label="Previous month" disabled={month <= first.slice(0, 7)} onClick={() => setMonth(shiftMonth(month, -1))}>
          <IconChevronLeft size={14} />
        </button>
        <strong aria-live="polite">{monthLabel(month)}</strong>
        <button type="button" className="cal-round" aria-label="Next month" disabled={month >= last} onClick={() => setMonth(shiftMonth(month, 1))}>
          <IconChevronRight size={14} />
        </button>
      </div>
      <div className="b360-range-grid">
        {CAL_WEEKDAYS.map((name) => (
          <span key={name} aria-label={name}>
            {name.charAt(0)}
          </span>
        ))}
        {days.map((day, i) => (
          <button
            key={day}
            type="button"
            style={i === 0 ? { gridColumnStart: sundayIndex(day) + 1 } : undefined}
            className={day === from || day === to ? 'is-edge' : to && day > from && day < to ? 'is-in' : ''}
            aria-pressed={day === from || day === to}
            aria-label={formatLongDate(day)}
            disabled={day < first || day > today}
            onClick={() => onPick(day)}
          >
            {i + 1}
          </button>
        ))}
      </div>
      <p className="b360-range-text">{to ? rangeLabel(from, to) : `${rangeLabel(from, from)} – pick the last day`}</p>
    </div>
  );
}

function PeriodPicker({ onDone }) {
  const { today, firstDay, period, setPeriod } = useAccounts();
  // what is chosen so far; the page follows only after "Apply"
  const [draft, setDraft] = useState({ id: period.id, from: period.from, to: period.to > today && period.from <= today ? today : period.to });
  const ref = useRef(null);
  useEffect(() => {
    ref.current?.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
  }, []);
  // with the calendar the picker is taller than many screens have room for: bring all of it into view
  const custom = draft.id === 'custom';
  useEffect(() => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (custom) ref.current?.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
  }, [custom]);

  const choose = (id) => setDraft((d) => (id === 'custom' ? { ...d, id, to: d.to > today ? today : d.to } : presetRange(id, today)));
  const pick = (day) =>
    setDraft(({ id, from, to }) => {
      if (to) return { id, from: day, to: null };
      return day < from ? { id, from: day, to: from } : { id, from, to: day };
    });
  const tooLong = Boolean(draft.to) && dayDiff(draft.to, draft.from) > LONGEST;
  const apply = () => {
    setPeriod(draft.id === 'custom' ? draft : presetRange(draft.id, today));
    onDone();
  };

  return (
    <div ref={ref} className="b360-pop is-dates" role="dialog" aria-label="Choose the period">
      {PRESETS.map((p) => (
        <button key={p.id} type="button" className="b360-preset" aria-pressed={p.id === draft.id} onClick={() => choose(p.id)}>
          <span>{p.label}</span>
          <span className="b360-preset-hint">{p.id !== 'custom' ? presetHint(p.id, today) : draft.id === 'custom' && draft.to ? shortRange(draft.from, draft.to) : 'Pick dates'}</span>
        </button>
      ))}
      {custom && <RangeCalendar from={draft.from} to={draft.to} first={firstDay ?? addDays(today, -365)} today={today} onPick={pick} />}
      {tooLong && (
        <p className="b360-range-error" role="alert">
          Choose at most three years.
        </p>
      )}
      <button type="button" className="b360-apply" onClick={apply} disabled={!draft.to || tooLong}>
        Apply
      </button>
    </div>
  );
}

/** `answer` = the period in the answer of the database: it knows what the numbers are compared with. */
export function PeriodBar({ answer }) {
  const { today, period } = useAccounts();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const btnRef = useRef(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close, btnRef);
  const label = shownLabel(period, today);
  const compared = answer?.from === period.from && answer?.to === period.to ? rangeLabel(answer.prev_from, answer.prev_to) : null;

  return (
    <div className="b360-period">
      <p className="b360-period-text">
        Showing <strong>{label}</strong>
        {compared && <> · compared with {compared}</>}
      </p>
      <div className="b360-period-tools" ref={ref}>
        <button ref={btnRef} type="button" className="b360-pill" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="dialog">
          <IconCalendar />
          {label}
          <IconChevronDown />
        </button>
        <DownloadPdf from={period.from} to={period.to} />
        {open && (
          <PeriodPicker
            onDone={() => {
              close();
              btnRef.current?.focus({ preventScroll: true });
            }}
          />
        )}
      </div>
    </div>
  );
}
