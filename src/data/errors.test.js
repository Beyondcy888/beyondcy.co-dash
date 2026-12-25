import { expect, it } from 'vitest';
import { errorText, isNoAccess } from './errors.js';

it('says what went wrong in plain words', () => {
  expect(errorText({ code: 'P0001', message: 'Choose a period of at most three years.' })).toBe('Choose a period of at most three years.');
  expect(errorText({ message: 'TypeError: Failed to fetch' })).toMatch(/^No connection/);
  expect(errorText({ code: 'PGRST202', message: 'Could not find the function public.dash_ads in the schema cache' })).toMatch(/^The numbers can’t be read/);
  expect(errorText({ code: '57014', message: 'canceling statement due to statement timeout' })).toMatch(/^The numbers/);
  expect(errorText(null)).toMatch(/^The numbers/);
});
it('knows a refused account', () => {
  expect(isNoAccess({ code: 'P0001', message: "You don't have access to this account." })).toBe(true);
  expect(isNoAccess({ code: 'P0001', message: 'Choose a period.' })).toBe(false);
  expect(isNoAccess(null)).toBe(false);
});
