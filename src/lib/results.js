// Paid ads in words and rates (update v10, file 04 §5): the kinds of result, which one a page starts on,
// what a click or a result costs, and how that compares with the target. Pure functions.

/** The words of the "Ads result" choice: Leads · 62 leads · Cost per lead */
export const RESULTS = {
  leads: { label: 'Leads', many: 'leads', one: 'lead' },
  messages: { label: 'Messages', many: 'messages', one: 'message' },
  purchases: { label: 'Purchases', many: 'purchases', one: 'purchase' },
  followers: { label: 'New followers', many: 'new followers', one: 'follower' },
  other: { label: 'Other results', many: 'results', one: 'result' },
};
export const resultWords = (type) => RESULTS[type] ?? RESULTS.other;
/** '1 lead', '62 leads'; `show` writes the number */
export const resultText = (n, type, show) => `${show(n)} ${n === 1 ? resultWords(type).one : resultWords(type).many}`;

/** The title of a square: 'Results: leads', 'Other results' */
export const resultsTitle = (type) => (resultWords(type) === RESULTS.other ? RESULTS.other.label : `Results: ${resultWords(type).many}`);

/** The first four are always there; "Other results" only when the answer has any. */
export const resultOptions = (results) => Object.keys(RESULTS).filter((type) => type !== 'other' || results?.other);

/** Where the choice starts: the type of the target, else the one with the most spend. */
export function firstResult(target, results) {
  if (target?.result_type) return target.result_type;
  const bySpend = Object.entries(results ?? {}).sort((a, b) => (b[1].spend ?? 0) - (a[1].spend ?? 0));
  return bySpend[0]?.[0] ?? 'leads';
}

/** a ÷ b × k; null when a part is missing or 0 */
export const ratio = (a, b, k = 1) => (a > 0 && b > 0 ? (a / b) * k : null);
/** CTR in %, the cost of a click and of 1000 impressions */
export const rates = (t) => ({ ctr: ratio(t?.clicks, t?.impressions, 100), cpc: ratio(t?.spend, t?.clicks), cpm: ratio(t?.spend, t?.impressions, 1000) });

/**
 * A cost against its target: { width, share: 90, off: 10, side: 'under' | 'over' | 'on' }, or null without both.
 * Under the target is good: "10% under" on the Overview, "10% better" on Paid Ads.
 */
export function costAgainst(cost, target) {
  if (cost == null || !(target > 0)) return null;
  const share = (cost / target) * 100;
  const off = Math.round(Math.abs(share - 100));
  return { width: Math.min(100, Math.max(0, share)), off, side: off === 0 ? 'on' : share < 100 ? 'under' : 'over' };
}

/** The target of the results and of their cost, only when it is about the chosen type. */
export const targetFor = (target, type) => (target?.result_type === type ? { results: target.results ?? null, cost: target.cost_per_result ?? null } : { results: null, cost: null });
