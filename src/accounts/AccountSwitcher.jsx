// The account on screen, in a row of its own on every page (update v10, file 04 §1): a button with the logo,
// the name and the handle, and the list of the accounts this person may see. With one account there is nothing
// to choose: just its name. Keyboard: arrow keys, Home and End, Enter, Escape. A bottom sheet on phones.
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { count, stampDay } from '../lib/labels.js';
import { IconCheck, IconChevronDown, IconSearch } from '../ui/icons.jsx';
import { Sheet } from '../ui/Sheet.jsx';
import { useDismiss } from '../ui/useDismiss.js';
import { usePhone } from '../ui/usePhone.js';
import { useAccounts } from './AccountContext.js';
import { AccountLogo, AccountStack } from './AccountLogo.jsx';
import { ALL } from './choose.js';

const SEARCH_FROM = 9; // more than 8 accounts: a search field on top

const handleOf = (account) => (account.handle ? `@${account.handle.replace(/^@/, '')}` : null);

function Who({ account }) {
  return (
    <>
      <AccountLogo id={account.id} name={account.name} />
      <span className="acc-name">{account.name}</span>
      {handleOf(account) && <span className="acc-handle">{handleOf(account)}</span>}
    </>
  );
}

function AccountList({ id, onPick, focusSearch }) {
  const { accounts, account, lastAt, today } = useAccounts();
  const [query, setQuery] = useState('');
  const listRef = useRef(null);
  const searchRef = useRef(null);
  const searchable = accounts.length >= SEARCH_FROM;
  const options = useMemo(() => {
    const q = query.trim().toLowerCase();
    const hits = accounts.filter((a) => !q || `${a.name} ${a.handle ?? ''}`.toLowerCase().includes(q));
    return q ? hits : [{ id: ALL, name: 'All accounts', last_at: lastAt }, ...hits];
  }, [accounts, lastAt, query]);
  const [active, setActive] = useState(account ?? ALL);
  const at = Math.max(0, options.findIndex((o) => o.id === active)); // a search can take the active one away

  useEffect(() => {
    (focusSearch && searchRef.current ? searchRef : listRef).current?.focus({ preventScroll: true });
  }, [focusSearch]);
  useEffect(() => {
    listRef.current?.querySelector('[data-active]')?.scrollIntoView({ block: 'nearest' });
  }, [at]);

  const onKeyDown = (e) => {
    const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: options.length - 1 }[e.key];
    if (e.key === 'Enter' && options[at]) {
      e.preventDefault();
      onPick(options[at].id);
    } else if (to !== undefined && !(e.target === searchRef.current && (e.key === 'Home' || e.key === 'End'))) {
      e.preventDefault();
      const next = options[(to + options.length) % options.length];
      if (next) setActive(next.id);
    }
  };

  return (
    <div className="acc-pick" onKeyDown={onKeyDown}>
      {searchable && (
        <label className="acc-search">
          <IconSearch />
          <span className="sr-only">Search an account</span>
          <input
            ref={searchRef}
            type="search"
            placeholder="Search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            role="combobox"
            aria-expanded="true"
            aria-controls={id}
            aria-activedescendant={options[at] ? `${id}-${options[at].id}` : undefined}
          />
        </label>
      )}
      <div ref={listRef} id={id} className="acc-list" role="listbox" aria-label="Accounts" tabIndex={0} aria-activedescendant={options[at] ? `${id}-${options[at].id}` : undefined}>
        {options.map((o, i) => (
          <div
            key={o.id}
            id={`${id}-${o.id}`}
            role="option"
            aria-selected={o.id === (account ?? ALL)}
            data-active={i === at ? '' : undefined}
            className="acc-option"
            onPointerMove={() => setActive(o.id)}
            onClick={() => onPick(o.id)}
          >
            {o.id === ALL ? <AccountStack accounts={accounts} size={26} /> : <AccountLogo id={o.id} name={o.name} />}
            <span className="acc-option-text">
              <span className="acc-name">{o.name}</span>
              <span className="acc-handle">{o.id === ALL ? count(accounts.length, 'account') : handleOf(o)}</span>
            </span>
            <span className="acc-when">{o.last_at ? `Updated ${stampDay(o.last_at, today)}` : 'No data yet'}</span>
            <span className="acc-check">{o.id === (account ?? ALL) && <IconCheck />}</span>
          </div>
        ))}
        {!options.length && <p className="acc-none">No account with this name.</p>}
      </div>
    </div>
  );
}

export function AccountSwitcher() {
  const { accounts, current, setAccount } = useAccounts();
  const [open, setOpen] = useState(false);
  const phone = usePhone();
  const ref = useRef(null);
  const btnRef = useRef(null);
  const id = useId();
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open && !phone, close, btnRef);

  if (accounts.length === 1) {
    return (
      <section className="acc-row" aria-label="Account">
        <p className="acc-one">
          <Who account={accounts[0]} />
        </p>
      </section>
    );
  }

  const pick = (value) => {
    close();
    btnRef.current?.focus({ preventScroll: true });
    setAccount(value === ALL ? null : value);
  };
  const list = <AccountList id={id} onPick={pick} focusSearch={!phone} />;

  return (
    <section className="acc-row" aria-label="Account" ref={ref}>
      <button ref={btnRef} type="button" className="acc-btn" onClick={() => setOpen((o) => !o)} aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? id : undefined}>
        {current ? (
          <Who account={current} />
        ) : (
          <>
            <AccountStack accounts={accounts} />
            <span className="acc-name">All accounts</span>
          </>
        )}
        <IconChevronDown />
      </button>
      {open && phone && (
        <Sheet label="Choose an account" onClose={close}>
          {list}
        </Sheet>
      )}
      {open && !phone && <div className="b360-pop acc-pop">{list}</div>}
    </section>
  );
}
