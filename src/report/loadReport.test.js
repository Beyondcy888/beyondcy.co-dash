import { expect, it } from 'vitest';
import { allPosts, wholeCalendar } from './loadReport.js';

const answer = (data) => Promise.resolve({ data, error: null });

it('reads every post, 500 at a time', async () => {
  const all = Array.from({ length: 1203 }, (_, n) => ({ n }));
  const asked = [];
  const posts = ({ limit, offset }) => {
    asked.push([limit, offset]);
    return answer({ total: all.length, rows: all.slice(offset, offset + limit) });
  };
  expect((await allPosts({ posts }, {})).map((r) => r.n)).toEqual(all.map((r) => r.n));
  expect(asked).toEqual([[500, 0], [500, 500], [500, 1000]]);
  expect(await allPosts({ posts: () => answer({ total: 0, rows: [] }) }, {})).toEqual([]);
  // posts taken back in the middle: it ends
  expect((await allPosts({ posts: ({ offset }) => answer({ total: 900, rows: offset ? [] : all.slice(0, 500) }) }, {})).length).toBe(500);
});

it('reads the calendar of the period month by month', async () => {
  const months = [];
  const api = {
    listContent: (start, end) => {
      months.push(`${start}..${end}`);
      return answer([
        { brand_id: 'beefix', publish_date: `${start.slice(0, 7)}-20` },
        { brand_id: 'beefix', publish_date: `${start.slice(0, 7)}-03` },
        { brand_id: 'arki', publish_date: `${start.slice(0, 7)}-10` },
      ]);
    },
    listTargets: (month) => answer([{ brand_id: 'beefix', month }, { brand_id: 'arki', month }]),
  };
  const one = await wholeCalendar(api, { account: 'beefix', from: '2026-11-05', to: '2027-01-15' });
  expect(months).toEqual(['2026-11-01..2026-12-01', '2026-12-01..2027-01-01', '2027-01-01..2027-02-01']);
  expect(one.items.map((i) => i.publish_date)).toEqual(['2026-11-20', '2026-12-03', '2026-12-20', '2027-01-03']);
  expect(one.targets.map((t) => t.month)).toEqual(['2026-11-01', '2026-12-01', '2027-01-01']);
  expect((await wholeCalendar(api, { account: null, from: '2026-11-01', to: '2026-11-30' })).items).toHaveLength(3);
});

it('a refused call stops the part, with the reason', async () => {
  const posts = () => Promise.resolve({ data: null, error: { code: 'P0001', message: "You don't have access to this account." } });
  await expect(allPosts({ posts }, {})).rejects.toMatchObject({ code: 'P0001' });
});
