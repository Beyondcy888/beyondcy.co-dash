import { expect, it } from 'vitest';
import { tidy } from './tidy.js';

const none = { views: null, reach: null, new_followers: 0, profile_visits: null, link_clicks: null, followers: 24681 };
const period = { from: '2026-11-01', to: '2026-11-30', prev_from: '2026-10-01', prev_to: '2026-10-31' };

it('an empty month has no new followers to show, not 0', () => {
  const answer = tidy('overview', { now: none, prev: { ...none, new_followers: 120, profile_visits: 9 }, chart: [{ new_followers: null }], by_account: [{ id: 'a', now: none }] });
  expect([answer.now.new_followers, answer.now.followers]).toEqual([null, 24681]);
  expect(answer.prev.new_followers).toBe(120);
  expect(answer.by_account[0].now.new_followers).toBe(null);
  expect(tidy('trend', [{ month: '2026-11-01', now: none }])[0].now.new_followers).toBe(null);
  expect('growth' in answer.now).toBe(false);
});

it('a real 0 stays 0', () => {
  expect(tidy('overview', { now: none, prev: none, chart: [{ new_followers: 0 }], by_account: null }).now.new_followers).toBe(0);
  const visited = { ...none, profile_visits: 3 };
  expect(tidy('trend', [{ now: visited }])[0].now.new_followers).toBe(0);
  const total = (followersOn) => ({ now: { total: { ...none, growth: 0, followers_on: followersOn } }, prev: {}, period });
  expect(tidy('content', total('2026-11-30')).now.total).toMatchObject({ new_followers: 0, growth: 0 }); // the total was read in this month, and it didn't move
  expect(tidy('content', total('2026-10-31')).now.total).toMatchObject({ new_followers: null, growth: null });
  const audience = (now, chart) => tidy('audience', { now: { followers: 9, growth: 0, ...now }, prev: {}, chart, period }).now.new_followers;
  expect(audience({ new_followers: 0, followers_on: '2026-10-31' }, [{ new_followers: null }])).toBe(null);
  expect(audience({ new_followers: 0, followers_on: '2026-10-31' }, [{ new_followers: 0 }])).toBe(0);
  expect(audience({ new_followers: 4, followers_on: '2026-10-31' }, [{ new_followers: null }])).toBe(4);
});

it('leaves everything else alone', () => {
  const posts = { total: 0, rows: [] };
  expect(tidy('posts', posts)).toBe(posts);
  expect(tidy('overview', null)).toBe(null);
  expect(tidy('trend', null)).toBe(null);
});
