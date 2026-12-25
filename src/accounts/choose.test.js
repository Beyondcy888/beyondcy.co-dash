import { describe, expect, it } from 'vitest';
import { chooseAccount, choosePeriod, mailToConnect } from './choose.js';

describe('the account on screen', () => {
  const ids = ['behomy', 'beefix'];
  it('the address wins, then the last choice, then all', () => {
    expect(chooseAccount({ asked: 'beefix', stored: 'behomy', ids })).toBe('beefix');
    expect(chooseAccount({ asked: 'all', stored: 'behomy', ids })).toBe(null);
    expect(chooseAccount({ asked: null, stored: 'behomy', ids })).toBe('behomy');
    expect(chooseAccount({ asked: null, stored: null, ids })).toBe(null);
  });
  it('skips what this person does not have', () => {
    expect(chooseAccount({ asked: 'arki', stored: 'behomy', ids })).toBe('behomy');
    expect(chooseAccount({ asked: 'arki', stored: 'everue', ids })).toBe(null);
    expect(chooseAccount({ asked: '', stored: 'constructor', ids })).toBe(null);
  });
  it('one account is always that one', () => {
    for (const asked of ['all', 'behomy', null, 'beefix']) expect(chooseAccount({ asked, stored: 'all', ids: ['beefix'] })).toBe('beefix');
  });
  it('no accounts at all', () => expect(chooseAccount({ asked: 'beefix', stored: 'all', ids: [] })).toBe(null));
});

it('the period of the address', () => {
  const at = (text, planned) => choosePeriod({ params: new URLSearchParams(text), today: '2026-12-26', planned });
  expect(at('p=this').id).toBe('this');
  expect(at('from=2026-11-05&to=2026-11-12')).toEqual({ id: 'custom', from: '2026-11-05', to: '2026-11-12' });
  expect(at('from=2026-02-01&to=2026-02-31').id).toBe('last'); // there is no 31 February
  expect(at('from=2027-01-01&to=2027-01-31').id).toBe('last');
  expect(at('from=2027-01-01&to=2027-01-31', true)).toEqual({ id: 'custom', from: '2027-01-01', to: '2027-01-31' });
  expect(at('from=2027-01-31&to=2027-01-01', true).id).toBe('last');
  expect(at('', true)).toEqual({ id: 'last', from: '2026-11-01', to: '2026-11-30' });
});

it('what Beyondcy has to connect', () => {
  expect(mailToConnect('Someone@Beefix.co')).toBe('beefix.co');
  expect(mailToConnect('someone@gmail.com')).toBe('someone@gmail.com');
  expect(mailToConnect(null)).toBe('your email address');
});
