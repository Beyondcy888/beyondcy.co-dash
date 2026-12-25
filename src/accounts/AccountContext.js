import { createContext, useContext } from 'react';

/**
 * Whose numbers, and of when (update v10, file 04 §1 and §2). The address is the truth: ?account=beefix&p=last
 * {
 *   accounts: [{ id, name, handle, last_at }],   // everything this person may see, in the owner's order
 *   account,                                      // the id on screen; null = all accounts
 *   current,                                      // that account's line of `accounts`, or null
 *   isAdmin, firstDay, lastAt,                    // from dash_accounts()
 *   today, period: { id, from, to },
 *   setAccount(id | null), setPeriod(period),
 *   link(path) → { pathname, search },            // the same account and period on another page
 *   adsResult, setAdsResult(type),                // the "Ads result" somebody chose, for as long as the tab is open
 *   cache, noAccess(),                            // for useDashData
 * }
 */
export const AccountContext = createContext(null);

export function useAccounts() {
  const ctx = useContext(AccountContext);
  if (!ctx) throw new Error('useAccounts must be used inside an AccountProvider');
  return ctx;
}
