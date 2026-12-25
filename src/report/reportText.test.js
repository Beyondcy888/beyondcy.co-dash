import { expect, it } from 'vitest';
import { cssString, evenRows, labelLines, reportTitle, shortNum, sideBySide } from './reportText.js';

it('names the file', () => {
  expect(reportTitle('Beefix', { from: '2026-11-01', to: '2026-11-30' })).toBe('Beyondcy Report - Beefix - November 2026');
  expect(reportTitle('Beefix', { from: '2026-11-05', to: '2026-11-12' })).toBe('Beyondcy Report - Beefix - 5-12 Nov 2026');
  expect(reportTitle('All accounts', { from: '2026-09-01', to: '2026-11-30' })).toBe('Beyondcy Report - All accounts - 1 Sep-30 Nov 2026');
});
it('a name can’t end the string in the style sheet', () => {
  expect(cssString('Kedai Makmoer 88 · 5 – 12 Nov 2026')).toBe('"Kedai Makmoer 88 · 5 – 12 Nov 2026"');
  expect(cssString('a"; } body { display: none } </style>')).not.toMatch(/["{}<>;].+["{}<>;]./);
  expect(cssString('"')).toBe('"\\22 "');
});
it('short numbers', () => {
  expect([null, 0, 9075, 35584, 159064, 999499, 999600, 1170000].map(shortNum)).toEqual(['–', '0', '9.075', '35,6K', '159K', '999K', '1 Mio', '1,2 Mio']);
});
it('labels and rows that fit', () => {
  expect(labelLines('28 Dec – 3 Jan', 8)).toEqual(['28 Dec –', '3 Jan']);
  expect(labelLines('28 Dec – 3 Jan', 20)).toEqual(['28 Dec – 3 Jan']);
  expect(evenRows([...Array(14).keys()], 13).map((r) => r.length)).toEqual([7, 7]);
  expect(evenRows([1, 2, 3], 13)).toEqual([[1, 2, 3]]);
});
it('puts audiences beside each other', () => {
  const all = [{ label: 'Depok', percent: 8 }, { label: 'Bogor', percent: 6 }];
  const tiktok = [{ label: 'Bogor', percent: 9 }, { label: 'Solo', percent: 2 }];
  expect(sideBySide([all, tiktok])).toEqual([
    { label: 'Depok', percents: [8, null] },
    { label: 'Bogor', percents: [6, 9] },
    { label: 'Solo', percents: [null, 2] },
  ]);
});
