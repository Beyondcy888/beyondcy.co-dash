// A pill dropdown from the mock ("Ads result  Leads ⌄"): opens a list, picks a value.
import { useCallback, useId, useRef, useState } from 'react';
import { useAccounts } from '../accounts/AccountContext.js';
import { firstResult, resultOptions, resultWords } from '../lib/results.js';
import { IconCheck, IconChevronDown } from './icons.jsx';
import { useDismiss } from './useDismiss.js';

/** options: [{ value, label }] */
export function Dropdown({ label, options, value, onChange, width = 220, className = '' }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const btnRef = useRef(null);
  const id = useId();
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close, btnRef);
  return (
    <div className={`b360-dd ${className}`} ref={ref}>
      <button
        ref={btnRef}
        type="button"
        className="b360-dd-btn"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
      >
        {label && <span className="dd-label">{label}</span>}
        {options.find((o) => o.value === value)?.label}
        <IconChevronDown size={12} strokeWidth={2.4} />
      </button>
      {open && (
        <div id={id} className="b360-pop is-list" role="listbox" aria-label={label} style={{ width }}>
          {options.map((o) => (
            <button
              key={o.value}
              type="button"
              role="option"
              aria-selected={o.value === value}
              className="b360-option"
              onClick={() => {
                onChange(o.value);
                close();
                btnRef.current?.focus();
              }}
            >
              {o.label}
              {o.value === value && <IconCheck />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * The kind of result the ads numbers are about, shared by Overview and Paid Ads (update v10, file 04 §5): what
 * somebody chose in this tab, else the type of the target, else the one with the most spend.
 */
export function useAdsResult(target, results) {
  const { adsResult } = useAccounts();
  const options = resultOptions(results);
  return { options, type: options.includes(adsResult) ? adsResult : firstResult(target, results) };
}

export function AdsResultDropdown({ type, options }) {
  const { setAdsResult } = useAccounts();
  return <Dropdown label="Ads result" options={options.map((value) => ({ value, label: resultWords(value).label }))} value={type} onChange={setAdsResult} />;
}
