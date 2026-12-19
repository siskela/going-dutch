// App state + sync. Writes show up instantly (optimistic), go into an outbox,
// and are sent to the backend; if the phone is offline they wait and retry.
import { useSyncExternalStore } from 'react';
import { supabaseBackend, demoBackend, getConfig } from './backend.js';
import { STARTER_LIBRARY } from '../data/library.js';
import { DEFAULT_SETTINGS } from './logic.js';

const CACHE_KEY = 'hapjes-cache-v1';
const OUTBOX_KEY = 'hapjes-outbox-v1';
const MODE_KEY = 'hapjes-mode';

let state = {
  phase: 'boot',          // boot | config | auth | onboard | ready
  session: null, household: null, members: [], foods: [], logs: [], reflux: [],
  outbox: [], live: false, online: navigator.onLine, toast: null, error: null
};
const subs = new Set();
const set = patch => { state = { ...state, ...(typeof patch === 'function' ? patch(state) : patch) }; subs.forEach(f => f()); };
export const getState = () => state;
export const useStore = () => useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f); }, getState);

export let backend = null;
let unsubRealtime = null, unsubAuth = null;

export function toast(msg, kind = 'ok') {
  const id = Date.now();
  set({ toast: { msg, kind, id } });
  setTimeout(() => { if (state.toast?.id === id) set({ toast: null }); }, kind === 'error' ? 6000 : 2600);
}

// ── Local cache (instant start, readable offline) ───────────────────────

function saveCache() {
  if (!state.household) return;
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ uid: state.session?.user?.id, household: state.household, members: state.members, foods: state.foods, logs: state.logs, reflux: state.reflux }));
    localStorage.setItem(OUTBOX_KEY, JSON.stringify(state.outbox));
  } catch { /* storage full: data is still on the server */ }
}
function readCache(uid) {
  try { const c = JSON.parse(localStorage.getItem(CACHE_KEY)); return c && c.uid === uid ? c : null; } catch { return null; }
}

// ── Boot ─────────────────────────────────────────────────────────────────

export async function boot() {
  const mode = localStorage.getItem(MODE_KEY);
  const cfg = getConfig();
  if (mode === 'demo') backend = demoBackend();
  else if (cfg) backend = supabaseBackend(cfg);
  else return set({ phase: 'config' });

  try { set({ outbox: JSON.parse(localStorage.getItem(OUTBOX_KEY)) || [] }); } catch {}
  unsubAuth?.();
  unsubAuth = backend.onAuth(s => {
    const was = state.session?.user?.id;
    if (s?.user?.id !== was) { set({ session: s }); afterAuth(); }
    else set({ session: s });
  });
  const session = await backend.session().catch(() => null);
  set({ session });
  await afterAuth();
}

export function startDemo() { localStorage.setItem(MODE_KEY, 'demo'); boot(); }
export function leaveDemo() { backend?.reset?.(); localStorage.removeItem(MODE_KEY); localStorage.removeItem(CACHE_KEY); localStorage.removeItem(OUTBOX_KEY); location.reload(); }
export const isDemo = () => backend?.kind === 'demo';

async function afterAuth() {
  unsubRealtime?.(); unsubRealtime = null;
  const user = state.session?.user;
  if (!user) return set({ phase: 'auth', household: null });
  const cached = readCache(user.id);
  if (cached?.household) set({ ...cached, phase: 'ready' });
  try {
    const hid = await backend.myHouseholdId(user.id);
    if (!hid) return set({ phase: 'onboard', household: null });
    await connect(hid);
  } catch (e) {
    if (!cached) set({ phase: 'auth', error: e.message });
  }
}

async function connect(hid) {
  await refresh(hid);
  set({ phase: 'ready' });
  unsubRealtime?.();
  unsubRealtime = backend.subscribe(hid, onRemote, status => {
    set({ live: status === 'SUBSCRIBED' });
    if (status === 'SUBSCRIBED') refresh(hid); // catch anything missed while disconnected
  });
  flush();
}

export async function refresh(hid = state.household?.id) {
  if (!hid) return;
  const data = await backend.loadAll(hid);
  // Keep local edits that haven't reached the server yet.
  const pending = state.outbox;
  const merge = (table, rows) => {
    let out = rows;
    for (const op of pending.filter(o => o.table === table)) {
      if (op.op === 'upsert') for (const r of [].concat(op.rows)) { out = out.filter(x => x.id !== r.id); out.push(r); }
      if (op.op === 'update') out = out.map(x => (x.id === op.id ? { ...x, ...op.patch } : x));
      if (op.op === 'remove') out = out.filter(x => x.id !== op.id);
    }
    return out;
  };
  set({ household: data.household, members: data.members, foods: merge('foods', data.foods), logs: merge('logs', data.logs), reflux: merge('reflux', data.reflux) });
  saveCache();
}

function onRemote(table, type, row, old) {
  if (table === 'households') { if (row) set({ household: row }); return saveCache(); }
  if (table === 'members') return refresh();
  set(s => {
    let rows = s[table];
    if (type === 'DELETE') rows = rows.filter(r => r.id !== old?.id);
    else if (row) rows = [...rows.filter(r => r.id !== row.id), row];
    return { [table]: rows };
  });
  saveCache();
}

// ── Writes ───────────────────────────────────────────────────────────────

function applyLocal(op) {
  set(s => {
    if (op.table === 'households') return { household: { ...s.household, ...op.patch } };
    let rows = s[op.table];
    if (op.op === 'upsert') { const ids = new Set([].concat(op.rows).map(r => r.id)); rows = [...rows.filter(r => !ids.has(r.id)), ...[].concat(op.rows)]; }
    if (op.op === 'update') rows = rows.map(r => (r.id === op.id ? { ...r, ...op.patch } : r));
    if (op.op === 'remove') rows = rows.filter(r => r.id !== op.id);
    return { [op.table]: rows };
  });
}

function enqueue(op) {
  applyLocal(op);
  set(s => ({ outbox: [...s.outbox, { ...op, qid: crypto.randomUUID() }] }));
  saveCache();
  flush();
}

const isNetworkError = e => !navigator.onLine || /fetch|network|timeout|Load failed/i.test(e?.message || '');
let flushing = false;
export async function flush() {
  if (flushing || !backend || !state.household) return;
  flushing = true;
  try {
    while (state.outbox.length) {
      const op = state.outbox[0];
      try {
        if (op.op === 'upsert') await backend.upsert(op.table, op.rows);
        else if (op.op === 'update') await backend.update(op.table, op.id, op.patch);
        else if (op.op === 'remove') await backend.remove(op.table, op.id);
      } catch (e) {
        if (isNetworkError(e)) break;
        toast(`Couldn't save: ${e.message}`, 'error');
      }
      set(s => ({ outbox: s.outbox.filter(o => o.qid !== op.qid) }));
      saveCache();
    }
  } finally { flushing = false; }
}

const hid = () => state.household.id;
const me = () => state.session?.user?.id;

export function saveLog(log) {
  const row = { id: log.id || crypto.randomUUID(), household_id: hid(), created_by: log.created_by || me(), ...log };
  enqueue({ table: 'logs', op: 'upsert', rows: row });
  return row;
}
export function deleteLog(log) {
  enqueue({ table: 'logs', op: 'remove', id: log.id });
  if (log.photo_path) backend.removePhoto(log.photo_path).catch(() => {});
}
export function saveReflux(r) {
  enqueue({ table: 'reflux', op: 'upsert', rows: { id: r.id || crypto.randomUUID(), household_id: hid(), created_by: r.created_by || me(), ...r } });
}
export const deleteReflux = r => enqueue({ table: 'reflux', op: 'remove', id: r.id });
export function saveFood(food) {
  const row = { id: food.id || crypto.randomUUID(), household_id: hid(), ...food };
  enqueue({ table: 'foods', op: 'upsert', rows: row });
  return row;
}
export const updateFood = (id, patch) => enqueue({ table: 'foods', op: 'update', id, patch });
export function reorderFoods(rows) { enqueue({ table: 'foods', op: 'upsert', rows }); }

export async function updateHousehold(patch) {
  applyLocal({ table: 'households', patch });
  try { await backend.update('households', hid(), patch); saveCache(); }
  catch (e) { toast(`Couldn't save settings: ${e.message}`, 'error'); }
}
export const settings = () => ({ ...DEFAULT_SETTINGS, ...(state.household?.settings || {}) });
export const updateSettings = patch => updateHousehold({ settings: { ...settings(), ...patch } });
export async function updateMyName(display_name) {
  await backend.updateMember(hid(), me(), { display_name });
  set(s => ({ members: s.members.map(m => (m.user_id === me() ? { ...m, display_name } : m)) }));
}

export async function uploadPhoto(blob) { return backend.uploadPhoto(hid(), blob); }

// ── Household setup ──────────────────────────────────────────────────────

export async function createHousehold(args) {
  const h = await backend.createHousehold(args);
  await backend.upsert('foods', STARTER_LIBRARY.map(f => ({ id: crypto.randomUUID(), household_id: h.id, ...f })));
  await connect(h.id);
}
export async function joinHousehold(code, name) {
  const h = await backend.joinHousehold(code, name);
  await connect(h);
}
export async function signOut() {
  unsubRealtime?.(); unsubRealtime = null;
  localStorage.removeItem(CACHE_KEY);
  await backend.signOut();
  set({ session: null, household: null, foods: [], logs: [], reflux: [], members: [], phase: 'auth' });
}

// Phones kill websockets in the background: re-sync when the app comes back.
addEventListener('online', () => { set({ online: true }); flush(); refresh().catch(() => {}); });
addEventListener('offline', () => set({ online: false }));
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && state.phase === 'ready') { flush(); refresh().catch(() => {}); }
});
setInterval(() => { if (state.outbox.length) flush(); }, 15000);
