// DEV ONLY: `npm run mock` → the real dashboard UI on sample data, no Supabase.
// Pick who you are with ?as=… (remembered for the tab):
//   stake  = a Stakeholder with every account (Nadia)      one  = with only Beefix      two = Behomy + Behomy Group
//   none   = a Stakeholder whose email isn't linked yet    admin = Admin Beyondcy (maintenance-exempt)
//   admin2 = another Admin                                 dika = staff (the live site sends them to the tracker)
//   out    = signed out (the live site sends them to the login page in the portfolio)
// ?maint=1 turns Dashboard maintenance on for 2 hours (?maint=0 off). ?bar=0 hides the bar.
// ?tscale=0.3 scales the targets (e.g. to see uploads over the target); ?tscale=1 back to normal.
// ?slow=1500 makes the numbers wait (?slow=0 off).
// In the console (update v10):
//   __mock.offline(true)      the next calls fail as without internet; offline(false) again
//   __mock.fail('posts')      only this call fails (accounts, overview, content, posts, audience, ads, trend); fail(null)
//   __mock.revoke('beefix')   an admin takes an account away from you; revoke(null) gives everything back
//   __mock.publish('beefix')  new numbers come in (shown when the tab gets the focus again)
import { useMemo, useState } from 'react';
import { AppFrame, AppRoutes } from '../../App.jsx';
import { BRANDS, createMockData, MOCK_DATA_MARKER, PEOPLE } from './mockData.js';
import { createNumbers } from './v10.js';

const EVERY = BRANDS.map(([id]) => id);
const PERSONAS = {
  stake: { id: 'u-stake', display_name: 'Nadia', role_id: 'stakeholder', is_active: true, role: { is_admin: false }, email: 'nadia@stakeholder.co', sees: EVERY },
  one: { id: 'u-one', display_name: 'Rama', role_id: 'stakeholder', is_active: true, role: { is_admin: false }, email: 'rama@beefix.co', sees: ['beefix'] },
  two: { id: 'u-two', display_name: 'Sari', role_id: 'stakeholder', is_active: true, role: { is_admin: false }, email: 'sari@behomy.co', sees: ['behomy', 'behomy_group'] },
  none: { id: 'u-none', display_name: 'Tomi', role_id: 'stakeholder', is_active: true, role: { is_admin: false }, email: 'tomi@unknown.co', sees: [] },
  admin: { id: 'u-admin', display_name: 'Admin Beyondcy', role_id: 'admin', is_active: true, role: { is_admin: true }, email: 'admin@contoh.co', sees: EVERY },
  admin2: { id: 'u-admin2', display_name: 'Admin Ops', role_id: 'admin', is_active: true, role: { is_admin: true }, email: 'ops@contoh.co', sees: EVERY },
  dika: { id: 'u-dika', display_name: 'Dika', role_id: 'beefix', is_active: true, role: { is_admin: false }, email: 'dika@contoh.co', sees: [] },
  out: null,
};

function read(key, fallback) {
  try {
    return sessionStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}
function write(key, value) {
  try {
    sessionStorage.setItem(key, value);
  } catch {
    /* ignore */
  }
}

function initial() {
  const params = new URLSearchParams(window.location.search);
  if (params.get('as') in PERSONAS) write('dash-mock-as', params.get('as'));
  for (const key of ['maint', 'bar', 'tscale', 'slow']) if (params.has(key)) write(`dash-mock-${key}`, params.get(key));
  return read('dash-mock-as', 'stake');
}

const data = createMockData();
const delay = (v, ms = 120) => new Promise((r) => setTimeout(() => r(v), ms));

let who = null; // the persona on screen
const broken = { offline: false, call: null, revoked: null };
const numbers = createNumbers({
  calendar: data.content,
  targets: data.targets,
  person: () => ({ signedIn: Boolean(who), isAdmin: Boolean(who?.role.is_admin), allowed: Boolean(who) && (who.role.is_admin || who.role_id === 'stakeholder'), brands: (who?.sees ?? []).filter((id) => id !== broken.revoked) }),
});
window.__mock = {
  offline: (on = true) => (broken.offline = Boolean(on)),
  fail: (call = null) => (broken.call = call),
  revoke: (id = null) => (broken.revoked = id),
  publish: numbers.publish,
  answer: numbers.answer,
};
/** One of the calls of update v10, a little later */
const call = (name) => async (params) => {
  await delay(null, 160 + Number(read('dash-mock-slow', '0')));
  if (broken.offline) return { data: null, error: { message: 'TypeError: Failed to fetch' } };
  if (broken.call === name) return { data: null, error: { code: '57014', message: 'canceling statement due to statement timeout' } };
  return numbers.answer(name, params);
};

function createMockApi(persona, setPersona) {
  const person = PERSONAS[persona];
  who = person;
  const session = person ? { user: { id: person.id, email: person.email } } : null;
  const maintOn = read('dash-mock-maint', '0') === '1';
  const endsAt = new Date(Date.now() + 2 * 3600 * 1000).toISOString();
  /** The views show a stakeholder only their own accounts */
  const mine = (rows) => rows.filter((r) => (person?.sees ?? []).includes(r.brand_id) && r.brand_id !== broken.revoked);
  return {
    marker: MOCK_DATA_MARKER,
    getSession: () => Promise.resolve({ data: { session } }),
    onAuthChange: () => () => {},
    async signOut() {
      write('dash-mock-as', 'out');
      setPersona('out');
      return { error: null };
    },
    getProfile: (id) => {
      if (!person || person.id !== id) return delay({ data: null, error: null });
      const { email, sees, ...profile } = person;
      return delay({ data: { ...profile, avatar_path: null, avatar_updated_at: null }, error: null });
    },
    listContent: (start, end) => delay({ data: mine(data.content(start, end)), error: null }),
    listTargets: (month) => {
      const k = Number(read('dash-mock-tscale', '1')) || 1;
      const rows = mine(data.targets(month)).map((r) => {
        const reels = Math.round(r.target_reels * k);
        const feed = Math.round(r.target_feed * k);
        return { ...r, target_reels: reels, target_feed: feed, target_total: reels + feed };
      });
      return delay({ data: rows, error: null });
    },
    listPeople: () => delay({ data: PEOPLE, error: null }),
    avatarUrls: () => Promise.resolve({ data: {}, error: null }),
    ...Object.fromEntries(['accounts', 'overview', 'trend', 'content', 'posts', 'audience', 'ads'].map((name) => [name, call(name)])),
    getMaintenance: () => delay({ data: { site: 'dashboard', is_on: maintOn, starts_at: null, ends_at: maintOn ? endsAt : null }, error: null }),
    subscribeMaintenance: () => () => {},
    isMaintenanceExempt: () => delay({ data: persona === 'admin', error: null }),
  };
}

export function MockApp() {
  const [persona, setPersona] = useState(initial);
  const api = useMemo(() => createMockApi(persona, setPersona), [persona]);
  const showBar = read('dash-mock-bar', '1') !== '0' && window.location.pathname !== `${import.meta.env.BASE_URL}report`;
  return (
    <>
      <AppFrame key={persona} api={api}>
        <AppRoutes />
      </AppFrame>
      {showBar && (
        <div style={{ position: 'fixed', left: 12, bottom: 12, zIndex: 99, display: 'flex', gap: 8, alignItems: 'center', padding: '6px 10px', borderRadius: 999, background: '#2a1d2c', color: '#fff', font: '500 12px system-ui', border: '1px solid #c2459a' }}>
          <span>Mock data</span>
          <select
            value={persona}
            onChange={(e) => {
              write('dash-mock-as', e.target.value);
              setPersona(e.target.value);
            }}
          >
            {Object.keys(PERSONAS).map((k) => (
              <option key={k} value={k}>
                {k === 'out' ? 'signed out' : k}
              </option>
            ))}
          </select>
        </div>
      )}
    </>
  );
}
