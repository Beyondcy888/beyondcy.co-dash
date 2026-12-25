import { describe, expect, it } from 'vitest';
import {
  columns, count, hasValues, monthPeriod, monthSpan, newest, numParts, otherMonth, periodName, perPostOnly, presetHint, shortRange, showSigned, stampDay, stampLabel,
} from './labels.js';

const today = '2026-12-26';
describe('labels', () => {
  it('names a period', () => {
    expect(periodName({ from: '2026-11-01', to: '2026-11-30' })).toBe('November 2026');
    expect(periodName({ from: '2026-11-01', to: '2026-11-29' })).toBe('1 – 29 Nov 2026');
    expect(periodName({ from: '2026-09-01', to: '2026-11-30' })).toBe('1 Sep – 30 Nov 2026');
    expect(periodName({ from: '2028-02-01', to: '2028-02-29' })).toBe('February 2028');
  });
  it('goes to a month', () => {
    expect(monthPeriod('2026-12', today).id).toBe('this');
    expect(monthPeriod('2026-11', today)).toEqual({ id: 'last', from: '2026-11-01', to: '2026-11-30' });
    expect(monthPeriod('2026-10', today)).toEqual({ id: 'custom', from: '2026-10-01', to: '2026-10-31' });
  });
  it('offers a month with numbers only when the period has none of it', () => {
    const nov = { from: '2026-11-01', to: '2026-11-30' };
    expect(otherMonth('2026-10-31', nov)).toBe('2026-10');
    expect(otherMonth('2026-12-20', nov)).toBe('2026-12');
    expect(otherMonth('2026-11-20', nov)).toBe(null);
    expect(otherMonth(null, nov)).toBe(null);
  });
  it('spans months', () => {
    expect(monthSpan('2026-10-01', '2026-10-01')).toBe('October 2026');
    expect(monthSpan('2026-09-01', '2026-10-01')).toBe('September – October 2026');
    expect(monthSpan('2025-12-01', '2026-01-01')).toBe('December 2025 – January 2026');
  });
  it('tells the time in Jakarta', () => {
    expect(stampLabel('2026-12-22T07:05:00.123+00:00')).toBe('22 Dec 2026, 14:05 WIB');
    expect(stampLabel('2026-12-31T17:00:00Z')).toBe('1 Jan 2027, 00:00 WIB');
    expect(stampLabel('2026-09-02T02:00:00Z')).toBe('2 Sep 2026, 09:00 WIB');
    expect(stampDay('2026-12-22T07:05:00Z', today)).toBe('22 Dec');
    expect(stampDay('2025-12-22T07:05:00Z', today)).toBe('22 Dec 2025');
  });
  it('finds the newest upload and day of some parts', () => {
    const updated = {
      daily: { at: '2026-12-22T07:05:00.5+00:00', data_to: '2026-12-20' },
      posts: { at: '2026-12-22T07:05:00+00:00', data_to: '2026-12-21' },
      ads: { at: null, data_to: null },
      summary: { at: '2026-12-24T00:00:00+00:00', data_to: null },
    };
    expect(newest(updated, ['daily', 'posts', 'ads'])).toEqual({ at: '2026-12-22T07:05:00.5+00:00', dataTo: '2026-12-21' });
    expect(newest(updated, ['summary'])).toEqual({ at: '2026-12-24T00:00:00+00:00', dataTo: null });
    expect(newest(updated, ['ads'])).toEqual({ at: null, dataTo: null });
    expect(newest(undefined, ['ads'])).toEqual({ at: null, dataTo: null });
  });
  it('works out the hints of the period list', () => {
    expect(['this', 'last', 'q', 'ytd'].map((id) => presetHint(id, today))).toEqual(['1 – 26 Dec', 'Nov 2026', 'Sep – Nov', 'Jan – Dec']);
    expect(['this', 'last', 'q', 'ytd'].map((id) => presetHint(id, '2027-01-01'))).toEqual(['1 Jan', 'Dec 2026', 'Oct – Dec', 'Jan 2027']);
    expect(shortRange('2026-12-28', '2027-01-03')).toBe('28 Dec – 3 Jan');
    expect(shortRange('2026-11-29', '2026-12-05')).toBe('29 Nov – 5 Dec');
  });
  it('prepares the columns of a chart', () => {
    const week = (from, to, n, future = false) => ({ unit: 'week', from, to, future, n });
    const cols = columns([week('2026-12-01', '2026-12-07', 50), week('2026-12-08', '2026-12-14', -4), week('2026-12-15', '2026-12-21', null), week('2026-12-22', '2026-12-31', 200, true)], (c) => c.n);
    expect(cols.map((c) => [c.label, c.value, c.share, c.peak, c.future])).toEqual([
      ['1 – 7 Dec', 50, 1, true, false], ['8 – 14 Dec', -4, 0, false, false], ['15 – 21 Dec', null, 0, false, false], ['22 – 31 Dec', null, 0, false, true],
    ]);
    expect(hasValues(cols)).toBe(true);
    const month = (from, n) => ({ unit: 'month', from, to: from, future: false, n });
    expect(columns([month('2025-12-01', 0), month('2026-01-01', 0)], (c) => c.n).map((c) => [c.label, c.value, c.share, c.peak])).toEqual([['Dec 25', 0, 0, false], ['Jan 26', 0, 0, false]]);
    expect(columns([month('2026-01-01', 1), month('2026-02-01', 2)], (c) => c.n).map((c) => c.label)).toEqual(['Jan', 'Feb']);
    expect(hasValues(columns([month('2026-01-01')], (c) => c.n))).toBe(false);
  });
  it('knows how many views a chart can\'t draw', () => {
    const chart = [{ views: 100 }, { views: null }, { views: 40 }];
    expect([perPostOnly(chart, 190), perPostOnly(chart, 140), perPostOnly(chart, null), perPostOnly([{ views: null }], 500), perPostOnly(null, 500)]).toEqual([50, 0, 0, 0, 0]);
  });
  it('writes numbers', () => {
    expect([numParts(89200), numParts(1840000), numParts(2.5e9), numParts(0), numParts(null)]).toEqual([
      { value: '89.200', unit: '' }, { value: '1,84', unit: 'Mio' }, { value: '2,5', unit: 'Bn' }, { value: '0', unit: '' }, { value: '–', unit: '' },
    ]);
    expect([showSigned(274), showSigned(-1200), showSigned(0), showSigned(null)]).toEqual(['+274', '\u22121.200', '0', '–']);
    expect([count(1, 'post'), count(1200, 'post'), count(0, 'post'), count(2, 'audience')]).toEqual(['1 post', '1.200 posts', '0 posts', '2 audiences']);
  });
});
