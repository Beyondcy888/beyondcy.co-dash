// The accounts this person may see, the one on screen and the period (update v10, file 04 §1, §2 and §7).
// Sits inside AccessGate and around every route, the report included. dash_accounts() says what exists for this
// person; the database refuses anything else, whatever the address asks for.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.js';
import { orderBrands } from '../config/brandStyle.js';
import { useApi } from '../data/ApiContext.js';
import { errorText } from '../data/errors.js';
import { useReread } from '../data/useReread.js';
import { Notice } from '../layout/Notice.jsx';
import { PageSkeleton } from '../layout/PageSkeleton.jsx';
import { periodToUrl } from '../lib/period.js';
import { useToday } from '../lib/useToday.js';
import { AccountContext } from './AccountContext.js';
import { ALL, chooseAccount, choosePeriod, mailToConnect } from './choose.js';

const ACCOUNT_KEY = 'byc.dash.account'; // the last choice of this browser
const RESULT_KEY = 'byc.dash.adsResult'; // of this tab

function read(storage, key) {
  try {
    return window[storage].getItem(key);
  } catch {
    return null; // private windows: nothing is remembered
  }
}
function write(storage, key, value) {
  try {
    window[storage].setItem(key, value);
  } catch {
    /* same */
  }
}

function LogOut() {
  const { signOut } = useAuth();
  return (
    <button type="button" className="btn btn-primary" onClick={signOut}>
      Log out
    </button>
  );
}

/** Another person signing in (from another tab) starts from nothing: no accounts, no numbers of the one before. */
export function AccountProvider({ children }) {
  const { user } = useAuth();
  return (
    <Accounts key={user.id} email={user.email}>
      {children}
    </Accounts>
  );
}

function Accounts({ email, children }) {
  const api = useApi();
  const navigate = useNavigate();
  const { pathname, search, hash } = useLocation();
  const today = useToday();
  const [state, setState] = useState({ data: null, error: null });
  const [stored, setStored] = useState(() => read('localStorage', ACCOUNT_KEY));
  const [adsResult, setResult] = useState(() => read('sessionStorage', RESULT_KEY));
  const [cache] = useState(() => new Map());
  const ticket = useRef(0);
  const readAt = useRef(0);

  // ------------------------------------------------------------ what exists for this person
  const load = useCallback(async () => {
    const mine = ++ticket.current;
    readAt.current = Date.now();
    const { data, error } = await api.accounts();
    if (mine !== ticket.current) return;
    // a failed second reading keeps what is on screen
    setState((s) => (error ? { ...s, error: errorText(error) } : { data, error: null }));
  }, [api]);
  useEffect(() => {
    load();
    return () => {
      ticket.current += 1;
    };
  }, [load]);
  useReread(load, () => readAt.current);

  const accounts = useMemo(() => orderBrands(state.data?.accounts ?? []), [state.data]);

  // ------------------------------------------------------------ the address
  const params = useMemo(() => new URLSearchParams(search), [search]);
  const account = useMemo(() => chooseAccount({ asked: params.get('account'), stored, ids: accounts.map((a) => a.id) }), [params, stored, accounts]);
  const found = choosePeriod({ params, today, planned: pathname === '/report' });
  const period = useMemo(() => ({ id: found.id, from: found.from, to: found.to }), [found.id, found.from, found.to]);
  /** The part of the address every page shares */
  const where = useMemo(() => ({ account: account ?? ALL, ...periodToUrl(period) }), [account, period]);

  const go = useCallback(
    (next, options) => {
      const q = new URLSearchParams(search);
      for (const key of ['account', 'p', 'from', 'to']) q.delete(key);
      const text = String(new URLSearchParams([...Object.entries(next), ...q]));
      if (text !== search.replace(/^\?/, '')) navigate({ pathname, search: `?${text}`, hash }, options);
    },
    [navigate, pathname, search, hash],
  );
  // an address without an account, or with one this person doesn't have, gets the one on screen
  const ready = accounts.length > 0;
  useEffect(() => {
    if (ready) go(where, { replace: true });
  }, [ready, where, go]);

  const setAccount = useCallback(
    (id) => {
      const value = id ?? ALL;
      write('localStorage', ACCOUNT_KEY, value);
      setStored(value);
      go({ account: value, ...periodToUrl(period) });
    },
    [go, period],
  );
  const setPeriod = useCallback((next) => go({ account: account ?? ALL, ...periodToUrl(next) }), [go, account]);
  const link = useCallback((path) => ({ pathname: path, search: `?${new URLSearchParams(where)}` }), [where]);
  const setAdsResult = useCallback((type) => {
    write('sessionStorage', RESULT_KEY, type);
    setResult(type);
  }, []);
  /** The database refused an account: the rules were changed meanwhile. Read again what this person has. */
  const noAccess = useCallback(() => {
    cache.clear();
    return load();
  }, [cache, load]);

  const value = useMemo(
    () => ({
      accounts,
      account,
      current: accounts.find((a) => a.id === account) ?? null,
      isAdmin: state.data?.is_admin === true,
      firstDay: state.data?.first_day ?? null,
      lastAt: state.data?.last_at ?? null,
      today,
      period,
      setAccount,
      setPeriod,
      link,
      adsResult,
      setAdsResult,
      cache,
      noAccess,
    }),
    [accounts, account, state.data, today, period, setAccount, setPeriod, link, adsResult, setAdsResult, cache, noAccess],
  );

  if (!state.data) {
    if (!state.error) return <PageSkeleton />;
    return (
      <Notice title="We couldn't load your accounts" tone="danger">
        <p>{state.error}</p>
        <div className="notice-actions">
          <button type="button" className="btn btn-primary" onClick={load}>
            Try again
          </button>
          <LogOut />
        </div>
      </Notice>
    );
  }
  if (!ready) {
    return (
      <Notice title="Your account isn't linked to a brand yet.">
        <p>Ask your Beyondcy contact to connect {mailToConnect(email)}.</p>
        <div className="notice-actions">
          <LogOut />
        </div>
      </Notice>
    );
  }
  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}
