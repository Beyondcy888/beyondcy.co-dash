import { expect, it } from 'vitest';
import { safeHref } from './links.js';

it('only web addresses become a link', () => {
  expect(safeHref(' https://www.instagram.com/p/abc/ ')).toBe('https://www.instagram.com/p/abc/');
  expect(safeHref('www.tiktok.com/@x/video/1')).toBe('https://www.tiktok.com/@x/video/1');
  for (const bad of ['javascript:alert(1)', 'data:text/html,x', 'JaVaScRiPt:alert(1)//https://a.b', 'https://a b', 'instagram', '', null, undefined, 5, {}]) expect(safeHref(bad)).toBe(null);
});
