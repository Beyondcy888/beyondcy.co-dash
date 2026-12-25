import { describe, expect, it } from 'vitest';
import { costAgainst, firstResult, rates, ratio, resultOptions, resultText, resultWords, targetFor } from './results.js';

describe('results of ads', () => {
  const results = { leads: { results: 62, spend: 310000 }, messages: { results: 9, spend: 900000 } };
  it('starts on the type of the target, else on the biggest spend', () => {
    expect(firstResult({ result_type: 'leads' }, results)).toBe('leads');
    expect(firstResult({ views: 5 }, results)).toBe('messages');
    expect(firstResult(null, {})).toBe('leads');
    expect(firstResult(undefined, undefined)).toBe('leads');
  });
  it('lists four kinds, and the others only when there are some', () => {
    expect(resultOptions(results)).toEqual(['leads', 'messages', 'purchases', 'followers']);
    expect(resultOptions({ other: { results: 0 } })).toHaveLength(5);
  });
  it('has a word for one and for many', () => {
    expect(resultWords('followers')).toEqual({ label: 'New followers', many: 'new followers', one: 'follower' });
    expect(resultWords('nonsense').many).toBe('results');
    expect([resultText(1, 'leads', String), resultText(62, 'leads', String), resultText(0, 'purchases', String)]).toEqual(['1 lead', '62 leads', '0 purchases']);
  });
  it('divides only what is there', () => {
    expect([ratio(1, 2), ratio(1, 0), ratio(0, 5), ratio(null, 5), ratio(5, undefined)]).toEqual([0.5, null, null, null, null]);
    expect(rates({ spend: 430000, impressions: 38000, clicks: 695 })).toEqual({ ctr: (695 / 38000) * 100, cpc: 430000 / 695, cpm: (430000 / 38000) * 1000 });
    expect(rates({ spend: null, impressions: 5, clicks: 0 })).toEqual({ ctr: null, cpc: null, cpm: null });
    expect(rates(undefined)).toEqual({ ctr: null, cpc: null, cpm: null });
  });
  it('compares a cost with its target', () => {
    expect(costAgainst(2250, 2500)).toEqual({ width: 90, off: 10, side: 'under' });
    expect(costAgainst(2700, 2500)).toEqual({ width: 100, off: 8, side: 'over' });
    expect(costAgainst(2501, 2500)).toMatchObject({ off: 0, side: 'on' });
    expect([costAgainst(null, 2500), costAgainst(2500, undefined), costAgainst(1, 0)]).toEqual([null, null, null]);
  });
  it('uses a target only for its own type', () => {
    expect(targetFor({ result_type: 'leads', results: 80, cost_per_result: 6000 }, 'leads')).toEqual({ results: 80, cost: 6000 });
    expect(targetFor({ result_type: 'leads', results: 80 }, 'leads')).toEqual({ results: 80, cost: null });
    expect(targetFor({ result_type: 'leads', results: 80 }, 'messages')).toEqual({ results: null, cost: null });
    expect(targetFor(null, 'leads')).toEqual({ results: null, cost: null });
  });
});
