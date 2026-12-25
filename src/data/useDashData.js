// One request of the dashboard (update v10, file 04 §3).
//   - a ticket per request: an answer that comes late is ignored;
//   - a small memory per request, so going back to a page or an account shows its numbers at once;
//   - read again when the tab gets the focus, at most once per minute;
//   - while another account or period loads, `data` stays the old answer and `stale` is true (the page fades it);
//     old and new numbers never stand side by side.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useAccounts } from '../accounts/AccountContext.js';
import { useApi } from './ApiContext.js';
import { errorText, isNoAccess } from './errors.js';
import { tidy } from './tidy.js';
import { FRESH, useReread } from './useReread.js';

const KEEP = 40;

function remember(cache, key, data) {
  cache.delete(key);
  cache.set(key, { data, at: Date.now() });
  if (cache.size > KEEP) cache.delete(cache.keys().next().value); // the oldest one
}

/**
 * useDashData('overview', { account, from, to }) → {
 *   status: 'loading' (nothing to show yet) | 'ready' | 'error',
 *   data, asked,          // the answer on screen, and the params it belongs to
 *   stale,                // it belongs to the account or period before
 *   error, reload(),
 * }
 */
export function useDashData(name, params) {
  const api = useApi();
  const { cache, noAccess } = useAccounts();
  const key = JSON.stringify([name, params]);
  const [shown, setShown] = useState({ key: null, data: null });
  const [failed, setFailed] = useState({ key: null, text: null });
  const ticket = useRef(0);
  const readAt = useRef(0);

  const load = useCallback(async () => {
    const mine = ++ticket.current;
    readAt.current = Date.now();
    const [what, asked] = JSON.parse(key);
    const { data: answer, error } = await api[what](asked);
    const data = error ? null : tidy(what, answer);
    if (!error) remember(cache, key, data);
    if (mine !== ticket.current) return;
    if (!error) {
      setShown({ key, data });
      setFailed({ key: null, text: null });
      return;
    }
    if (isNoAccess(error)) await noAccess(); // usually another account comes on screen now, and this request is over
    if (mine === ticket.current) setFailed({ key, text: errorText(error) });
  }, [api, cache, key, noAccess]);

  // before the browser paints, so an answer that is remembered doesn't flicker
  useLayoutEffect(() => {
    const hit = cache.get(key);
    if (hit) setShown({ key, data: hit.data });
    if (!hit || Date.now() - hit.at >= FRESH) load();
    else readAt.current = hit.at;
    return () => {
      ticket.current += 1;
    };
  }, [cache, key, load]);
  useReread(load, () => readAt.current);

  const fresh = shown.key === key;
  const error = !fresh && failed.key === key ? failed.text : null;
  const reload = useCallback(() => {
    setFailed({ key: null, text: null });
    load();
  }, [load]);
  return {
    status: error ? 'error' : shown.key ? 'ready' : 'loading',
    data: shown.data,
    asked: shown.key ? JSON.parse(shown.key)[1] : null,
    stale: Boolean(shown.key) && !fresh,
    error,
    reload,
  };
}

/** Several answers on one page: `value` is null until they belong together; until then the last ones that did stay. */
export function useHeld(value) {
  const held = useRef(value);
  useEffect(() => {
    if (value) held.current = value;
  });
  return value ?? held.current;
}
