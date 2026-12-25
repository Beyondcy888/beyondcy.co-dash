import { describe, expect, it } from 'vitest';
import { change, moneyParts, periodFromUrl, periodToUrl, presetRange, rangeLabel, showMoney, shownLabel, showNum, showPct, towards } from './period.js';

const today = '2026-12-26';
const q = (s) => new URLSearchParams(s);
describe('period', () => {
  it('presets are whole months', () => {
    expect(presetRange('this', today)).toEqual({ id: 'this', from: '2026-12-01', to: '2026-12-31' });
    expect(presetRange('last', today)).toEqual({ id: 'last', from: '2026-11-01', to: '2026-11-30' });
    expect(presetRange('q', today)).toEqual({ id: 'q', from: '2026-09-01', to: '2026-11-30' });
    expect(presetRange('q', '2027-02-03')).toEqual({ id: 'q', from: '2026-11-01', to: '2027-01-31' });
    expect(presetRange('ytd', today)).toEqual({ id: 'ytd', from: '2026-01-01', to: '2026-12-31' });
    expect(presetRange('last', '2027-01-05')).toEqual({ id: 'last', from: '2026-12-01', to: '2026-12-31' });
  });
  it('comes back from the address', () => {
    for (const id of ['this', 'last', 'q', 'ytd']) expect(periodFromUrl(new URLSearchParams(periodToUrl(presetRange(id, today))), today)).toEqual(presetRange(id, today));
    expect(periodFromUrl(q('from=2026-11-05&to=2026-11-12'), today)).toEqual({ id: 'custom', from: '2026-11-05', to: '2026-11-12' });
    for (const bad of ['', 'p=x', 'p=custom', 'from=2026-11-12&to=2026-11-05', 'from=abc&to=2026-11-05', 'from=2026-11-01&to=2099-01-01']) expect(periodFromUrl(q(bad), today).id).toBe('last');
  });
  it('labels', () => {
    expect(rangeLabel('2026-10-01', '2026-10-31')).toBe('1 \u2013 31 Oct 2026');
    expect(rangeLabel('2026-08-01', '2026-10-31')).toBe('1 Aug \u2013 31 Oct 2026');
    expect(rangeLabel('2025-12-28', '2026-01-03')).toBe('28 Dec 2025 \u2013 3 Jan 2026');
    expect(shownLabel(presetRange('this', today), today)).toBe('1 \u2013 26 Dec 2026');
    expect(shownLabel(presetRange('last', today), today)).toBe('1 \u2013 30 Nov 2026');
  });
  it('numbers', () => {
    expect([showNum(89200), showNum(0), showNum(null)]).toEqual(['89.200', '0', '\u2013']);
    expect([showPct(7.62), showPct(100), showPct(null)]).toEqual(['7,62%', '100%', '\u2013']);
    expect(moneyParts(30200000)).toEqual({ value: 'Rp30,2', unit: 'Mio' });
    expect([showMoney(2250), showMoney(1250000000), showMoney(null)]).toEqual(['Rp2.250', 'Rp1,25 Bn', '\u2013']);
  });
  it('changes', () => {
    expect(change(126.7, 100)).toEqual({ text: '\u2191 26,7%', tone: 'good' });
    expect(change(2250, 2400, 'down')).toEqual({ text: '\u2193 6,3%', tone: 'good' });
    expect(change(80, 100)).toEqual({ text: '\u2193 20%', tone: 'bad' });
    expect(change(112, 100, 'none').tone).toBe('neutral');
    expect([change(5, 0), change(null, 5), change(5, null)]).toEqual([null, null, null]);
    expect(change(100, 100)).toEqual({ text: '0%', tone: 'neutral' });
    expect(change(-10, -20)).toEqual({ text: '\u2191 50%', tone: 'good' });
    expect(towards(44, 40)).toEqual({ width: 100, text: '110%' });
    expect(towards(5, null)).toBe(null);
  });
});
