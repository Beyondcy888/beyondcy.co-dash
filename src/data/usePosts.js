// The posts of the Content Database (update v10, file 04 §5): 20 at a time, sorted and searched by the database.
import { useCallback, useEffect, useRef, useState } from 'react';
import { useApi } from './ApiContext.js';
import { errorText } from './errors.js';
import { useDashData } from './useDashData.js';

export const PAGE = 20;
const same = (a, b) => (a.link && a.link === b.link) || (!a.link && !b.link && a.brand_id === b.brand_id && a.date === b.date && a.title === b.title && a.time === b.time);

/** params: { account, from, to, platform, format, query, sort, desc } → useDashData's answer + { rows, total, more } */
export function usePosts(params) {
  const api = useApi();
  const first = useDashData('posts', { ...params, limit: PAGE, offset: 0 });
  const [next, setNext] = useState({ of: null, rows: [], busy: false, error: null });
  const ticket = useRef(0);

  // the further pages belong to one first page; other filters, another account, or a different total start again
  const of = first.data ? JSON.stringify([first.asked, first.data.total]) : null;
  useEffect(() => {
    ticket.current += 1;
  }, [of]);
  const mine = next.of === of ? next : { rows: [], busy: false, error: null };
  const head = first.data?.rows ?? [];
  const rows = [...head, ...mine.rows.filter((r) => !head.some((h) => same(h, r)))];

  const load = useCallback(async () => {
    const id = ++ticket.current;
    const start = (n) => (n.of === of ? n : { of, rows: [] });
    setNext((n) => ({ ...start(n), busy: true, error: null }));
    const { data, error } = await api.posts({ ...first.asked, offset: rows.length });
    if (id !== ticket.current) return;
    setNext((n) => ({ ...start(n), rows: error ? start(n).rows : [...start(n).rows, ...data.rows], busy: false, error: error ? errorText(error) : null }));
  }, [api, of, rows.length, first.asked]);

  const total = first.data?.total ?? 0;
  return { ...first, rows, total, more: { left: total - rows.length, busy: mine.busy, error: mine.error, load } };
}
