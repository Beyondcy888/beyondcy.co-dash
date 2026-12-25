// Names on the calendar's chips. Which accounts exist for somebody comes only from dash_accounts() (update v10,
// file 04 §1): no list of brand names here.

// the tracker's brandShort() (lib/fields.js)
const SHORT = { kedai_makmoer_88: 'Makmoer' };

export function brandShortName(id, name) {
  return SHORT[id] ?? name ?? id;
}
