// Two interchangeable backends with the same interface:
// - supabase: the real, shared, real-time one
// - demo: everything in this browser only (to try the app, and for testing)
import { createClient } from '@supabase/supabase-js';

const CONFIG_KEY = 'hapjes-config';
const uuid = () => crypto.randomUUID();

// ── Config: build-time env vars, a join link, or pasted in the app ────────

export function readJoinLink() {
  const m = location.hash.match(/join=([^&]+)/);
  if (!m) return null;
  try {
    const j = JSON.parse(decodeURIComponent(escape(atob(m[1].replace(/-/g, '+').replace(/_/g, '/')))));
    history.replaceState(null, '', location.pathname);
    if (j.u && j.k) saveConfig({ url: j.u, key: j.k });
    return j;
  } catch { return null; }
}
export function makeJoinLink(cfg, code) {
  const s = btoa(unescape(encodeURIComponent(JSON.stringify({ u: cfg.url, k: cfg.key, c: code })))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `${location.origin}${location.pathname}#join=${s}`;
}
export function getConfig() {
  const env = import.meta.env || {};
  if (env.VITE_SUPABASE_URL && env.VITE_SUPABASE_KEY) return { url: env.VITE_SUPABASE_URL, key: env.VITE_SUPABASE_KEY, fromEnv: true };
  try { return JSON.parse(localStorage.getItem(CONFIG_KEY)) || null; } catch { return null; }
}
export function saveConfig(cfg) { localStorage.setItem(CONFIG_KEY, JSON.stringify(cfg)); }
export function clearConfig() { localStorage.removeItem(CONFIG_KEY); }

// ── Supabase ──────────────────────────────────────────────────────────────

async function fetchAll(q) {
  const out = []; const page = 1000;
  for (let from = 0; ; from += page) {
    const { data, error } = await q().range(from, from + page - 1);
    if (error) throw error;
    out.push(...data);
    if (data.length < page) return out;
  }
}

export function supabaseBackend(cfg) {
  const sb = createClient(cfg.url.trim(), cfg.key.trim(), { auth: { persistSession: true, autoRefreshToken: true } });
  const urlCache = new Map();
  const ok = ({ data, error }) => { if (error) throw error; return data; };
  return {
    kind: 'supabase',
    async session() { return ok(await sb.auth.getSession()).session; },
    onAuth(cb) { return sb.auth.onAuthStateChange((_e, s) => cb(s)).data.subscription.unsubscribe; },
    async signIn(email, password) { return ok(await sb.auth.signInWithPassword({ email, password })); },
    async signUp(email, password) { return ok(await sb.auth.signUp({ email, password, options: { emailRedirectTo: location.origin + location.pathname } })); },
    async resetPassword(email) { return ok(await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname })); },
    async updatePassword(password) { return ok(await sb.auth.updateUser({ password })); },
    async signOut() { await sb.auth.signOut(); },
    async myHouseholdId(userId) {
      const rows = ok(await sb.from('members').select('household_id').eq('user_id', userId).limit(1));
      return rows[0]?.household_id || null;
    },
    async createHousehold({ babyName, birthDate, startDate, displayName }) {
      return ok(await sb.rpc('create_household', { p_baby_name: babyName, p_birth_date: birthDate, p_start_date: startDate || null, p_display_name: displayName }));
    },
    async joinHousehold(code, displayName) { return ok(await sb.rpc('join_household', { p_code: code, p_display_name: displayName })); },
    async loadAll(hid) {
      const [household] = ok(await sb.from('households').select('*').eq('id', hid));
      const [members, foods, logs, reflux] = await Promise.all([
        fetchAll(() => sb.from('members').select('*').eq('household_id', hid).order('created_at')),
        fetchAll(() => sb.from('foods').select('*').eq('household_id', hid).order('sort_order')),
        fetchAll(() => sb.from('logs').select('*').eq('household_id', hid).order('fed_at')),
        fetchAll(() => sb.from('reflux').select('*').eq('household_id', hid).order('at'))
      ]);
      return { household, members, foods, logs, reflux };
    },
    async upsert(table, rows) { ok(await sb.from(table).upsert(rows)); },
    async update(table, id, patch) { ok(await sb.from(table).update(patch).eq('id', id)); },
    async remove(table, id) { ok(await sb.from(table).delete().eq('id', id)); },
    async updateMember(hid, uid, patch) { ok(await sb.from('members').update(patch).eq('household_id', hid).eq('user_id', uid)); },
    subscribe(hid, onChange, onStatus) {
      const ch = sb.channel('household-' + hid);
      for (const table of ['foods', 'logs', 'reflux', 'members', 'households']) {
        const filter = table === 'households' ? `id=eq.${hid}` : `household_id=eq.${hid}`;
        ch.on('postgres_changes', { event: '*', schema: 'public', table, filter }, p => onChange(table, p.eventType, p.new, p.old));
        // Delete events can't be filtered server-side; they carry only the id.
        ch.on('postgres_changes', { event: 'DELETE', schema: 'public', table }, p => onChange(table, 'DELETE', null, p.old));
      }
      ch.subscribe(status => onStatus?.(status));
      return () => sb.removeChannel(ch);
    },
    async uploadPhoto(hid, blob) {
      const path = `${hid}/${uuid()}.jpg`;
      ok(await sb.storage.from('photos').upload(path, blob, { contentType: 'image/jpeg' }));
      return path;
    },
    async photoUrl(path) {
      const c = urlCache.get(path);
      if (c && c.exp > Date.now()) return c.url;
      const { signedUrl } = ok(await sb.storage.from('photos').createSignedUrl(path, 3600));
      urlCache.set(path, { url: signedUrl, exp: Date.now() + 3000_000 });
      return signedUrl;
    },
    async removePhoto(path) { await sb.storage.from('photos').remove([path]); }
  };
}

// ── Demo (this browser only) ─────────────────────────────────────────────

const DEMO_KEY = 'hapjes-demo';
export function demoBackend() {
  const load = () => { try { return JSON.parse(localStorage.getItem(DEMO_KEY)) || null; } catch { return null; } };
  let db = load() || { user: { id: 'demo-user', email: 'demo@example.com' }, households: [], members: [], foods: [], logs: [], reflux: [], photos: {} };
  const save = () => { try { localStorage.setItem(DEMO_KEY, JSON.stringify(db)); } catch {} };
  const session = () => (db.signedIn ? { user: db.user } : null);
  let authCb = () => {};
  return {
    kind: 'demo',
    async session() { return session(); },
    onAuth(cb) { authCb = cb; return () => {}; },
    async signIn() { db.signedIn = true; save(); authCb(session()); },
    async signUp() { db.signedIn = true; save(); authCb(session()); return { session: session() }; },
    async resetPassword() {}, async updatePassword() {},
    async signOut() { db.signedIn = false; save(); authCb(null); },
    async myHouseholdId(uid) { return db.members.find(m => m.user_id === uid)?.household_id || null; },
    async createHousehold({ babyName, birthDate, startDate, displayName }) {
      const h = { id: uuid(), baby_name: babyName, birth_date: birthDate, start_date: startDate || null, invite_code: 'DEMO0000', settings: {}, created_at: new Date().toISOString() };
      db.households.push(h); db.members.push({ household_id: h.id, user_id: db.user.id, display_name: displayName, created_at: h.created_at }); save();
      return h;
    },
    async joinHousehold() { throw new Error('Joining needs the real (Supabase) setup.'); },
    async loadAll(hid) {
      const f = t => db[t].filter(r => r.household_id === hid);
      return { household: db.households.find(h => h.id === hid), members: f('members'), foods: f('foods'), logs: f('logs'), reflux: f('reflux') };
    },
    async upsert(table, rows) {
      for (const r of [].concat(rows)) { const i = db[table].findIndex(x => x.id === r.id); i >= 0 ? (db[table][i] = { ...db[table][i], ...r }) : db[table].push(r); }
      save();
    },
    async update(table, id, patch) { db[table] = db[table].map(r => (r.id === id ? { ...r, ...patch } : r)); save(); },
    async updateMember(hid, uid, patch) { db.members = db.members.map(m => (m.household_id === hid && m.user_id === uid ? { ...m, ...patch } : m)); save(); },
    async remove(table, id) { db[table] = db[table].filter(r => r.id !== id); save(); },
    subscribe(_hid, _cb, onStatus) { onStatus?.('SUBSCRIBED'); return () => {}; },
    async uploadPhoto(hid, blob) {
      const path = `${hid}/${uuid()}.jpg`;
      db.photos[path] = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(blob); });
      save(); return path;
    },
    async photoUrl(path) { return db.photos[path] || ''; },
    async removePhoto(path) { delete db.photos[path]; save(); },
    reset() { localStorage.removeItem(DEMO_KEY); }
  };
}
